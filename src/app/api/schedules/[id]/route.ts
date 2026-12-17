import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const existing = await prisma.schedule.findUnique({
      where: { id },
      include: { destination: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Jadwal tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      auth.user.role === "MANAGER" &&
      existing.destination.managerId !== auth.user.userId
    ) {
      return NextResponse.json(
        { error: "Anda hanya dapat mengubah jadwal pada destinasi yang Anda kelola." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const bookedCount = existing.maxQuota - existing.availableQuota;

    let nextMaxQuota = existing.maxQuota;
    let nextAvailableQuota = existing.availableQuota;

    if (body.maxQuota !== undefined) {
      const requestedMax = Number(body.maxQuota);
      if (!Number.isInteger(requestedMax) || requestedMax < bookedCount) {
        return NextResponse.json(
          {
            error: `Kuota maksimal tidak boleh lebih kecil dari jumlah tiket yang sudah dipesan (${bookedCount}).`,
          },
          { status: 400 }
        );
      }
      nextMaxQuota = requestedMax;
      nextAvailableQuota = requestedMax - bookedCount;
    }

    const nextIsActive =
      typeof body.isActive === "boolean" ? body.isActive : existing.isActive;
    const nextTimeSlot =
      typeof body.timeSlot === "string" && body.timeSlot.trim()
        ? body.timeSlot.trim()
        : existing.timeSlot;

    const updated = await prisma.schedule.update({
      where: { id },
      data: {
        maxQuota: nextMaxQuota,
        availableQuota: nextAvailableQuota,
        isActive: nextIsActive,
        timeSlot: nextTimeSlot,
      },
      include: {
        destination: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json({ schedule: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
