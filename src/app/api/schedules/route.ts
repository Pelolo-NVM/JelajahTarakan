import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

export async function GET(request: NextRequest) {
  try {
    const destinationId = request.nextUrl.searchParams.get("destinationId");
    const auth = await requireApiAuth(["MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const where =
      auth.user.role === "MANAGER"
        ? {
            destination: { managerId: auth.user.userId },
            ...(destinationId ? { destinationId } : {}),
          }
        : destinationId
        ? { destinationId }
        : undefined;

    const schedules = await prisma.schedule.findMany({
      where,
      include: {
        destination: { select: { id: true, name: true, slug: true } },
      },
      orderBy: [{ visitDate: "asc" }, { timeSlot: "asc" }],
    });

    return NextResponse.json({ schedules });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const destinationId =
      typeof body.destinationId === "string" ? body.destinationId.trim() : "";
    const visitDateStr =
      typeof body.visitDate === "string" ? body.visitDate.trim() : "";
    const timeSlot =
      typeof body.timeSlot === "string" ? body.timeSlot.trim() : "";
    const maxQuota = Number(body.maxQuota);

    if (!destinationId || !visitDateStr || !timeSlot) {
      return NextResponse.json(
        { error: "Destinasi, tanggal kunjungan, dan slot waktu wajib diisi." },
        { status: 400 }
      );
    }

    const parsedDate = new Date(`${visitDateStr}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal tidak valid (gunakan YYYY-MM-DD)." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(maxQuota) || maxQuota <= 0) {
      return NextResponse.json(
        { error: "Kuota maksimal harus berupa angka bulat lebih dari 0." },
        { status: 400 }
      );
    }

    const destination = await prisma.destination.findUnique({
      where: { id: destinationId },
    });
    if (!destination) {
      return NextResponse.json(
        { error: "Destinasi tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      auth.user.role === "MANAGER" &&
      destination.managerId !== auth.user.userId
    ) {
      return NextResponse.json(
        { error: "Anda hanya dapat menambah jadwal pada destinasi yang Anda kelola." },
        { status: 403 }
      );
    }

    const schedule = await prisma.schedule.create({
      data: {
        destinationId,
        visitDate: parsedDate,
        timeSlot,
        maxQuota,
        availableQuota: maxQuota,
        isActive: true,
      },
      include: {
        destination: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json({ schedule }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
