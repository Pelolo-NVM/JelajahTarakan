import { NextRequest, NextResponse } from "next/server";
import type { ReservationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { transitionReservationStatusAtomic } from "@/lib/reservation-rules";
import { handleApiError } from "@/lib/api-error";

const ALLOWED_TARGET_STATUSES: ReservationStatus[] = [
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["USER", "MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const body = await request.json();
    const nextStatus =
      typeof body.status === "string" ? body.status.toUpperCase() : "";
    const cancelReason =
      typeof body.cancelReason === "string" ? body.cancelReason : null;

    if (!ALLOWED_TARGET_STATUSES.includes(nextStatus as ReservationStatus)) {
      return NextResponse.json(
        { error: "Status tujuan tidak valid." },
        { status: 400 }
      );
    }

    const reservation = await transitionReservationStatusAtomic(prisma, {
      reservationId: id,
      actorId: auth.user.userId,
      actorRole: auth.user.role,
      nextStatus: nextStatus as ReservationStatus,
      cancelReason,
    });

    return NextResponse.json({ reservation });
  } catch (error) {
    return handleApiError(error);
  }
}
