import { NextRequest, NextResponse } from "next/server";
import type { ReservationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { createReservationAtomic } from "@/lib/reservation-rules";
import { handleApiError } from "@/lib/api-error";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["USER", "MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const statusParam = request.nextUrl.searchParams.get("status");
    const destinationIdParam =
      request.nextUrl.searchParams.get("destinationId");
    const scopeParam = request.nextUrl.searchParams.get("scope");

    const validStatuses: ReservationStatus[] = [
      "PENDING",
      "CONFIRMED",
      "COMPLETED",
      "CANCELLED",
    ];
    const statusFilter =
      statusParam && validStatuses.includes(statusParam as ReservationStatus)
        ? (statusParam as ReservationStatus)
        : undefined;

    let where: Record<string, unknown> = {};

    if (auth.user.role === "USER" || scopeParam === "mine") {
      where = { userId: auth.user.userId };
    } else if (auth.user.role === "MANAGER") {
      where = {
        schedule: {
          destination: { managerId: auth.user.userId },
          ...(destinationIdParam ? { destinationId: destinationIdParam } : {}),
        },
      };
    } else if (auth.user.role === "ADMIN") {
      where = destinationIdParam
        ? { schedule: { destinationId: destinationIdParam } }
        : {};
    }

    if (statusFilter) {
      where.status = statusFilter;
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        schedule: {
          include: {
            destination: {
              select: {
                id: true,
                name: true,
                slug: true,
                location: true,
                ticketPrice: true,
                imageUrl: true,
              },
            },
          },
        },
        review: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ reservations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["USER", "MANAGER", "ADMIN"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const scheduleId =
      typeof body.scheduleId === "string" ? body.scheduleId.trim() : "";
    const visitorCount = Number(body.visitorCount);

    if (!scheduleId) {
      return NextResponse.json(
        { error: "Jadwal kunjungan wajib dipilih." },
        { status: 400 }
      );
    }

    const reservation = await createReservationAtomic(prisma, {
      userId: auth.user.userId,
      scheduleId,
      visitorCount,
    });

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
