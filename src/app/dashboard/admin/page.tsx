import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { buildDestinationReports } from "@/lib/reports";
import { ForbiddenView } from "@/components/ForbiddenView";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dasbor Administrator",
};

export default async function AdminDashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin");
  }

  if (user.role !== "ADMIN") {
    return (
      <ForbiddenView
        requiredRole="Administrator (ADMIN)"
        currentRole={ROLE_LABELS[user.role]}
      />
    );
  }

  const [destinations, users, initialReport] = await Promise.all([
    prisma.destination.findMany({
      include: {
        manager: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            reservations: true,
            managedDestinations: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    buildDestinationReports(prisma),
  ]);

  return (
    <AdminDashboardClient
      currentAdminId={user.userId}
      initialDestinations={destinations.map((d) => ({
        id: d.id,
        name: d.name,
        slug: d.slug,
        location: d.location,
        description: d.description,
        facilities: d.facilities,
        ticketPrice: d.ticketPrice,
        imageUrl: d.imageUrl,
        managerId: d.managerId,
        manager: d.manager,
      }))}
      initialUsers={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt.toISOString(),
        reservationCount: u._count.reservations,
        managedCount: u._count.managedDestinations,
      }))}
      initialReport={initialReport}
    />
  );
}
