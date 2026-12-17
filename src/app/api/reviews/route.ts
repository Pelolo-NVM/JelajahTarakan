import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { createReviewAtomic } from "@/lib/reservation-rules";
import { handleApiError } from "@/lib/api-error";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["USER", "MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const reservationId =
      typeof body.reservationId === "string" ? body.reservationId.trim() : "";
    const rating = Number(body.rating);
    const comment = typeof body.comment === "string" ? body.comment : "";

    if (!reservationId) {
      return NextResponse.json(
        { error: "ID reservasi wajib disertakan." },
        { status: 400 }
      );
    }

    const review = await createReviewAtomic(prisma, {
      reservationId,
      userId: auth.user.userId,
      rating,
      comment,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
