import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const destination = await prisma.destination.findUnique({
      where: { slug },
      include: {
        manager: { select: { id: true, name: true } },
        schedules: {
          where: { isActive: true },
          orderBy: [{ visitDate: "asc" }, { timeSlot: "asc" }],
        },
        reviews: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!destination) {
      return NextResponse.json(
        { error: "Destinasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const reviewCount = destination.reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (
              destination.reviews.reduce((sum, r) => sum + r.rating, 0) /
              reviewCount
            ).toFixed(1)
          )
        : null;

    return NextResponse.json({
      destination: {
        ...destination,
        reviewCount,
        averageRating,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await requireApiAuth(["ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { slug } = await context.params;
    const existing = await prisma.destination.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Destinasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (typeof body.location === "string" && body.location.trim()) {
      updateData.location = body.location.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      updateData.description = body.description.trim();
    }
    if (typeof body.facilities === "string") {
      updateData.facilities = body.facilities.trim();
    }
    if (typeof body.imageUrl === "string" && body.imageUrl.trim()) {
      updateData.imageUrl = body.imageUrl.trim();
    }
    if (body.ticketPrice !== undefined) {
      const price = Number(body.ticketPrice);
      if (!Number.isInteger(price) || price < 0) {
        return NextResponse.json(
          { error: "Harga tiket harus berupa bilangan bulat 0 atau lebih." },
          { status: 400 }
        );
      }
      updateData.ticketPrice = price;
    }
    if (typeof body.managerId === "string" && body.managerId.trim()) {
      const manager = await prisma.user.findFirst({
        where: { id: body.managerId.trim(), role: { in: ["MANAGER", "ADMIN"] } },
      });
      if (!manager) {
        return NextResponse.json(
          { error: "Pengelola tidak valid." },
          { status: 400 }
        );
      }
      updateData.managerId = manager.id;
    }

    const updated = await prisma.destination.update({
      where: { id: existing.id },
      data: updateData,
      include: {
        manager: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ destination: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await requireApiAuth(["ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { slug } = await context.params;
    const existing = await prisma.destination.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Destinasi tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.destination.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
