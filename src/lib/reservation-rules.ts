import type { PrismaClient, ReservationStatus, Role } from "@prisma/client";
import { randomBytes } from "crypto";

export class DomainError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "DomainError";
    this.statusCode = statusCode;
  }
}

export const VALID_STATUS_TRANSITIONS: Record<
  ReservationStatus,
  ReservationStatus[]
> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function isValidStatusTransition(
  from: ReservationStatus,
  to: ReservationStatus
): boolean {
  return VALID_STATUS_TRANSITIONS[from].includes(to);
}

export function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `JT-${year}-${suffix}`;
}

export async function createReservationAtomic(
  db: PrismaClient,
  input: {
    userId: string;
    scheduleId: string;
    visitorCount: number;
  }
) {
  const { userId, scheduleId, visitorCount } = input;

  if (!Number.isInteger(visitorCount) || visitorCount <= 0) {
    throw new DomainError(
      400,
      "Jumlah pengunjung harus berupa bilangan bulat lebih dari 0."
    );
  }

  return db.$transaction(async (tx) => {
    const schedule = await tx.schedule.findUnique({
      where: { id: scheduleId },
      include: {
        destination: {
          select: { id: true, name: true, ticketPrice: true },
        },
      },
    });

    if (!schedule) {
      throw new DomainError(404, "Jadwal kunjungan tidak ditemukan.");
    }

    if (!schedule.isActive) {
      throw new DomainError(
        400,
        "Jadwal kunjungan ini sudah dinonaktifkan oleh pengelola."
      );
    }

    // Atomic conditional decrement prevents race-condition overbooking
    const decremented = await tx.schedule.updateMany({
      where: {
        id: scheduleId,
        isActive: true,
        availableQuota: { gte: visitorCount },
      },
      data: {
        availableQuota: { decrement: visitorCount },
      },
    });

    if (decremented.count === 0) {
      const latest = await tx.schedule.findUnique({
        where: { id: scheduleId },
        select: { availableQuota: true },
      });
      const remaining = latest?.availableQuota ?? 0;
      throw new DomainError(
        400,
        `Kuota tidak mencukupi. Sisa kuota jadwal ini hanya ${remaining} tiket, sedangkan Anda meminta ${visitorCount} tiket.`
      );
    }

    const totalPrice = schedule.destination.ticketPrice * visitorCount;

    const reservation = await tx.reservation.create({
      data: {
        bookingCode: generateBookingCode(),
        userId,
        scheduleId,
        visitorCount,
        totalPrice,
        status: "PENDING",
      },
      include: {
        schedule: {
          include: {
            destination: true,
          },
        },
      },
    });

    return reservation;
  });
}

export async function transitionReservationStatusAtomic(
  db: PrismaClient,
  input: {
    reservationId: string;
    actorId: string;
    actorRole: Role;
    nextStatus: ReservationStatus;
    cancelReason?: string | null;
  }
) {
  const { reservationId, actorId, actorRole, nextStatus, cancelReason } = input;

  return db.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: {
        schedule: {
          include: {
            destination: true,
          },
        },
      },
    });

    if (!reservation) {
      throw new DomainError(404, "Reservasi tidak ditemukan.");
    }

    // RBAC checks
    if (actorRole === "USER") {
      if (reservation.userId !== actorId) {
        throw new DomainError(
          403,
          "Anda tidak memiliki akses untuk mengubah reservasi milik pengguna lain."
        );
      }
      if (nextStatus !== "CANCELLED") {
        throw new DomainError(
          403,
          "Wisatawan hanya diizinkan melakukan pembatalan reservasi."
        );
      }
    } else if (actorRole === "MANAGER") {
      if (reservation.schedule.destination.managerId !== actorId) {
        throw new DomainError(
          403,
          "Pengelola hanya dapat mengelola reservasi pada destinasi yang menjadi tanggung jawabnya."
        );
      }
    } else if (actorRole !== "ADMIN") {
      throw new DomainError(403, "Peran pengguna tidak diizinkan.");
    }

    if (!isValidStatusTransition(reservation.status, nextStatus)) {
      throw new DomainError(
        400,
        `Transisi status tidak valid: reservasi berstatus ${reservation.status} tidak dapat diubah menjadi ${nextStatus}.`
      );
    }

    if (nextStatus === "CANCELLED") {
      await tx.schedule.update({
        where: { id: reservation.scheduleId },
        data: {
          availableQuota: { increment: reservation.visitorCount },
        },
      });
    }

    const updated = await tx.reservation.update({
      where: { id: reservationId },
      data: {
        status: nextStatus,
        cancelReason:
          nextStatus === "CANCELLED"
            ? cancelReason?.trim() || "Dibatalkan oleh pengguna"
            : reservation.cancelReason,
      },
      include: {
        schedule: {
          include: {
            destination: true,
          },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
        review: true,
      },
    });

    return updated;
  });
}

export async function createReviewAtomic(
  db: PrismaClient,
  input: {
    reservationId: string;
    userId: string;
    rating: number;
    comment: string;
  }
) {
  const { reservationId, userId, rating, comment } = input;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new DomainError(400, "Rating harus berupa angka 1 sampai 5.");
  }

  const trimmedComment = comment.trim();
  if (trimmedComment.length < 5) {
    throw new DomainError(
      400,
      "Komentar ulasan minimal 5 karakter agar informatif bagi wisatawan lain."
    );
  }

  return db.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: {
        schedule: true,
        review: true,
      },
    });

    if (!reservation) {
      throw new DomainError(404, "Reservasi tidak ditemukan.");
    }

    if (reservation.userId !== userId) {
      throw new DomainError(
        403,
        "Anda hanya dapat menulis ulasan untuk reservasi milik Anda sendiri."
      );
    }

    if (reservation.status !== "COMPLETED") {
      throw new DomainError(
        400,
        `Ulasan hanya dapat dikirim untuk kunjungan berstatus COMPLETED (status saat ini: ${reservation.status}).`
      );
    }

    if (reservation.review) {
      throw new DomainError(
        409,
        "Reservasi ini sudah memiliki ulasan. Maksimal 1 ulasan per reservasi."
      );
    }

    return tx.review.create({
      data: {
        reservationId,
        userId,
        destinationId: reservation.schedule.destinationId,
        rating,
        comment: trimmedComment,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });
  });
}
