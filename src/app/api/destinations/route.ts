import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

    const destinations = await prisma.destination.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q } },
              { location: { contains: q } },
              { description: { contains: q } },
            ],
          }
        : undefined,
      include: {
        manager: { select: { id: true, name: true, email: true } },
        schedules: {
          where: { isActive: true },
          orderBy: { visitDate: "asc" },
        },
        reviews: {
          select: { rating: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const enriched = destinations.map((dest) => {
      const totalAvailableQuota = dest.schedules.reduce(
        (sum, s) => sum + s.availableQuota,
        0
      );
      const reviewCount = dest.reviews.length;
      const averageRating =
        reviewCount > 0
          ? Number(
              (
                dest.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
              ).toFixed(1)
            )
          : null;

      return {
        id: dest.id,
        name: dest.name,
        slug: dest.slug,
        location: dest.location,
        description: dest.description,
        facilities: dest.facilities,
        ticketPrice: dest.ticketPrice,
        imageUrl: dest.imageUrl,
        managerId: dest.managerId,
        manager: dest.manager,
        activeScheduleCount: dest.schedules.length,
        totalAvailableQuota,
        reviewCount,
        averageRating,
      };
    });

    return NextResponse.json({ destinations: enriched });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const facilities =
      typeof body.facilities === "string" ? body.facilities.trim() : "";
    const ticketPrice = Number(body.ticketPrice);
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : "/images/destinations/kkmb-tarakan.jpg";
    const managerId =
      typeof body.managerId === "string" ? body.managerId.trim() : "";
    const rawSlug =
      typeof body.slug === "string" && body.slug.trim()
        ? slugify(body.slug)
        : slugify(name);

    if (!name || !location || !description || !rawSlug) {
      return NextResponse.json(
        { error: "Nama, lokasi, deskripsi, dan slug destinasi wajib diisi." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(ticketPrice) || ticketPrice < 0) {
      return NextResponse.json(
        { error: "Harga tiket harus berupa bilangan bulat 0 atau lebih." },
        { status: 400 }
      );
    }

    const manager = await prisma.user.findFirst({
      where: { id: managerId, role: { in: ["MANAGER", "ADMIN"] } },
    });
    if (!manager) {
      return NextResponse.json(
        { error: "Pengelola destinasi tidak ditemukan atau bukan peran MANAGER/ADMIN." },
        { status: 400 }
      );
    }

    const existingSlug = await prisma.destination.findUnique({
      where: { slug: rawSlug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Slug destinasi sudah digunakan. Gunakan nama atau slug lain." },
        { status: 409 }
      );
    }

    const destination = await prisma.destination.create({
      data: {
        name,
        slug: rawSlug,
        location,
        description,
        facilities,
        ticketPrice,
        imageUrl,
        managerId: manager.id,
      },
      include: {
        manager: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ destination }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
