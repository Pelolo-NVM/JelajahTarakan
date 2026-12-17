import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  MyReservationsClient,
  type TravelerReservation,
} from "@/components/MyReservationsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservasi Saya",
};

export default async function MyReservationsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/my-reservations");
  }

  const rows = await prisma.reservation.findMany({
    where: { userId: user.userId },
    include: {
      schedule: {
        include: {
          destination: {
            select: { id: true, name: true, slug: true, location: true },
          },
        },
      },
      review: {
        select: { id: true, rating: true, comment: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized: TravelerReservation[] = rows.map((r) => ({
    id: r.id,
    bookingCode: r.bookingCode,
    visitorCount: r.visitorCount,
    totalPrice: r.totalPrice,
    status: r.status,
    cancelReason: r.cancelReason,
    createdAt: r.createdAt.toISOString(),
    schedule: {
      id: r.schedule.id,
      visitDate: r.schedule.visitDate.toISOString(),
      timeSlot: r.schedule.timeSlot,
      destination: r.schedule.destination,
    },
    review: r.review,
  }));

  return <MyReservationsClient initialReservations={serialized} />;
}
