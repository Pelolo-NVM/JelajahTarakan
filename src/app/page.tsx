import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import {
  DestinationCatalogClient,
  type CatalogDestination,
} from "@/components/DestinationCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "JelajahTarakan | Katalog Wisata Lokal Kota Tarakan",
};

export default async function HomePage() {
  const destinations = await prisma.destination.findMany({
    include: {
      schedules: {
        where: { isActive: true },
        select: { availableQuota: true },
      },
      reviews: {
        select: { rating: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const formatted: CatalogDestination[] = destinations.map((dest) => {
    const reviewCount = dest.reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (
              dest.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
            ).toFixed(1)
          )
        : null;

    return {
      id: dest.id,
      name: dest.name,
      slug: dest.slug,
      location: dest.location,
      description: dest.description,
      ticketPrice: dest.ticketPrice,
      imageUrl: dest.imageUrl,
      activeScheduleCount: dest.schedules.length,
      totalAvailableQuota: dest.schedules.reduce(
        (sum, s) => sum + s.availableQuota,
        0
      ),
      reviewCount,
      averageRating,
    };
  });

  return <DestinationCatalogClient destinations={formatted} />;
}
