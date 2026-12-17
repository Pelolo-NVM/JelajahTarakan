import type { PrismaClient } from "@prisma/client";

export interface ReportFilterInput {
  managerId?: string;
  destinationId?: string;
  from?: string | null;
  to?: string | null;
}

export async function buildDestinationReports(
  db: PrismaClient,
  filters: ReportFilterInput = {}
) {
  const destinationWhere: Record<string, unknown> = {};
  if (filters.managerId) {
    destinationWhere.managerId = filters.managerId;
  }
  if (filters.destinationId) {
    destinationWhere.id = filters.destinationId;
  }

  const visitDateFilter: { gte?: Date; lte?: Date } = {};
  if (filters.from) {
    const fromDate = new Date(`${filters.from}T00:00:00.000Z`);
    if (!Number.isNaN(fromDate.getTime())) visitDateFilter.gte = fromDate;
  }
  if (filters.to) {
    const toDate = new Date(`${filters.to}T23:59:59.999Z`);
    if (!Number.isNaN(toDate.getTime())) visitDateFilter.lte = toDate;
  }

  const destinations = await db.destination.findMany({
    where: destinationWhere,
    include: {
      schedules: {
        where:
          Object.keys(visitDateFilter).length > 0
            ? { visitDate: visitDateFilter }
            : undefined,
        include: {
          reservations: true,
        },
      },
      reviews: {
        select: { rating: true },
      },
    },
    orderBy: { name: "asc" },
  });

  let totalReservations = 0;
  let totalVisitors = 0;
  let cancelledReservations = 0;
  let completedReservations = 0;
  let totalRevenue = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  const byDestination = destinations.map((dest) => {
    const allRes = dest.schedules.flatMap((s) => s.reservations);
    const resCount = allRes.length;
    const cancelCount = allRes.filter((r) => r.status === "CANCELLED").length;
    const compCount = allRes.filter((r) => r.status === "COMPLETED").length;
    const active = allRes.filter((r) => r.status !== "CANCELLED");
    const visitors = active.reduce((sum, r) => sum + r.visitorCount, 0);
    const revenue = active.reduce((sum, r) => sum + r.totalPrice, 0);
    const revCount = dest.reviews.length;
    const avgRating =
      revCount > 0
        ? Number(
            (dest.reviews.reduce((s, r) => s + r.rating, 0) / revCount).toFixed(2)
          )
        : null;

    totalReservations += resCount;
    totalVisitors += visitors;
    cancelledReservations += cancelCount;
    completedReservations += compCount;
    totalRevenue += revenue;
    ratingSum += dest.reviews.reduce((s, r) => s + r.rating, 0);
    ratingCount += revCount;

    return {
      destinationId: dest.id,
      name: dest.name,
      slug: dest.slug,
      totalReservations: resCount,
      totalVisitors: visitors,
      cancelledReservations: cancelCount,
      completedReservations: compCount,
      cancellationRate:
        resCount > 0 ? Number(((cancelCount / resCount) * 100).toFixed(1)) : 0,
      averageRating: avgRating,
      reviewCount: revCount,
      totalRevenue: revenue,
    };
  });

  const summary = {
    totalReservations,
    totalVisitors,
    cancelledReservations,
    completedReservations,
    cancellationRate:
      totalReservations > 0
        ? Number(((cancelledReservations / totalReservations) * 100).toFixed(1))
        : 0,
    averageRating:
      ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
    totalReviewCount: ratingCount,
    totalRevenue,
  };

  return { summary, byDestination };
}
