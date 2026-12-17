import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { buildDestinationReports } from "@/lib/reports";
import { ForbiddenView } from "@/components/ForbiddenView";
import { ManagerDashboardClient } from "@/components/ManagerDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dasbor Pengelola Wisata",
};

export default async function ManagerDashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard/manager");
  }

  if (user.role !== "MANAGER" && user.role !== "ADMIN") {
    return (
      <ForbiddenView
        requiredRole="Pengelola Wisata (MANAGER)"
        currentRole={ROLE_LABELS[user.role]}
      />
    );
  }

  const destWhere =
    user.role === "MANAGER" ? { managerId: user.userId } : undefined;

  const [destinations, rawReservations, initialReport] = await Promise.all([
    prisma.destination.findMany({
      where: destWhere,
      include: {
        schedules: {
          orderBy: [{ visitDate: "asc" }, { timeSlot: "asc" }],
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.reservation.findMany({
      where:
        user.role === "MANAGER"
          ? { schedule: { destination: { managerId: user.userId } } }
          : undefined,
      include: {
        user: { select: { id: true, name: true, email: true } },
        schedule: {
          include: {
            destination: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    buildDestinationReports(prisma, {
      managerId: user.role === "MANAGER" ? user.userId : undefined,
    }),
  ]);

  const schedules = destinations.flatMap((d) =>
    d.schedules.map((s) => ({
      id: s.id,
      destinationId: s.destinationId,
      visitDate: s.visitDate.toISOString(),
      timeSlot: s.timeSlot,
      maxQuota: s.maxQuota,
      availableQuota: s.availableQuota,
      isActive: s.isActive,
      destination: { id: d.id, name: d.name },
    }))
  );

  const reservations = rawReservations.map((r) => ({
    id: r.id,
    bookingCode: r.bookingCode,
    visitorCount: r.visitorCount,
    totalPrice: r.totalPrice,
    status: r.status,
    cancelReason: r.cancelReason,
    createdAt: r.createdAt.toISOString(),
    user: r.user,
    schedule: {
      id: r.schedule.id,
      visitDate: r.schedule.visitDate.toISOString(),
      timeSlot: r.schedule.timeSlot,
      destination: r.schedule.destination,
    },
  }));

  return (
    <ManagerDashboardClient
      destinations={destinations.map((d) => ({
        id: d.id,
        name: d.name,
        slug: d.slug,
        ticketPrice: d.ticketPrice,
      }))}
      initialSchedules={schedules}
      initialReservations={reservations}
      initialReport={initialReport}
    />
  );
}
