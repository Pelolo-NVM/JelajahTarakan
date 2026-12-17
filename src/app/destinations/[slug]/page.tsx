import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatDateId, formatRupiah } from "@/lib/format";
import { ReservationForm } from "@/components/ReservationForm";
import { MapPinIcon, StarIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dest = await prisma.destination.findUnique({
    where: { slug },
    select: { name: true },
  });
  return {
    title: dest ? dest.name : "Destinasi Tidak Ditemukan",
  };
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [destination, sessionUser] = await Promise.all([
    prisma.destination.findUnique({
      where: { slug },
      include: {
        manager: { select: { name: true } },
        schedules: {
          where: { isActive: true },
          orderBy: [{ visitDate: "asc" }, { timeSlot: "asc" }],
        },
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    getSessionUser(),
  ]);

  if (!destination) {
    notFound();
  }

  const reviewCount = destination.reviews.length;
  const avgRating =
    reviewCount > 0
      ? (
          destination.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
        ).toFixed(1)
      : null;

  const facilitiesList = destination.facilities
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const scheduleItems = destination.schedules.map((s) => ({
    id: s.id,
    visitDate: s.visitDate.toISOString(),
    timeSlot: s.timeSlot,
    maxQuota: s.maxQuota,
    availableQuota: s.availableQuota,
    isActive: s.isActive,
  }));

  return (
    <div className="space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#9A938C]">
        <Link href="/" className="hover:text-[#FAF7F5]">
          Katalog Destinasi
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-[#FAF7F5]">{destination.name}</span>
      </nav>

      {/* Atmospheric Banner with Frosted Glass Meta Strip */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#12100E]">
        <img
          src={destination.imageUrl}
          alt={destination.name}
          width={1280}
          height={720}
          fetchPriority="high"
          className="aspect-video w-full object-cover md:aspect-[21/9]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/45 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#FAF7F5] sm:text-4xl">
                {destination.name}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-[#D6D0CA]">
                <MapPinIcon className="h-4 w-4 shrink-0 text-[#FF9E2C]" />
                <span>{destination.location}</span>
              </p>
            </div>

            <div className="glass-hud inline-flex flex-wrap items-center gap-4 self-start rounded-2xl px-4 py-2.5 text-xs lg:self-auto">
              <div>
                <p className="text-[11px] text-[#9A938C]">Tarif</p>
                <p className="font-mono-code text-sm font-bold text-[#FAF7F5]">
                  {formatRupiah(destination.ticketPrice)}
                </p>
              </div>
              <span aria-hidden="true" className="h-6 w-px bg-white/15" />
              <div>
                <p className="text-[11px] text-[#9A938C]">Penilaian</p>
                <p className="inline-flex items-center gap-1 font-mono-code text-sm font-semibold text-[#FAF7F5]">
                  <StarIcon
                    className="h-3.5 w-3.5 text-[#F59E0B]"
                    filled={avgRating !== null}
                  />
                  {avgRating ? `${avgRating}/5 (${reviewCount})` : "Baru"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Glass Booking Console */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <section className="space-y-3 border-b border-white/10 pb-8">
            <h2 className="text-lg font-semibold text-[#FAF7F5]">
              Tentang Destinasi
            </h2>
            <p className="text-base leading-relaxed text-[#B5AFA9]">
              {destination.description}
            </p>
          </section>

          {facilitiesList.length > 0 ? (
            <section className="space-y-4 border-b border-white/10 pb-8">
              <h2 className="text-lg font-semibold text-[#FAF7F5]">
                Fasilitas di Lokasi
              </h2>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {facilitiesList.map((facility) => (
                  <li
                    key={facility}
                    className="flex items-center gap-2.5 text-sm text-[#B5AFA9]"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF9E2C]"
                    />
                    <span>{facility}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-[#FAF7F5]">
                Ulasan Pengunjung ({reviewCount})
              </h2>
            </div>

            {destination.reviews.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                <p className="text-sm font-medium text-[#FAF7F5]">
                  Belum ada ulasan tertulis
                </p>
                <p className="mt-1 text-xs text-[#9A938C]">
                  Ulasan dibuka khusus untuk wisatawan yang telah menyelesaikan
                  kunjungan (status Selesai).
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/10">
                {destination.reviews.map((review) => {
                  const initial = review.user.name.slice(0, 1).toUpperCase();
                  return (
                    <li key={review.id} className="py-5 first:pt-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-xs font-bold text-[#FAF7F5]"
                          >
                            {initial}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#FAF7F5]">
                              {review.user.name}
                            </p>
                            <p className="text-xs text-[#9A938C]">
                              {formatDateId(review.createdAt)}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono-code text-xs font-semibold text-[#F59E0B]">
                          <StarIcon className="h-3.5 w-3.5" filled />
                          {review.rating}/5
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#B5AFA9]">
                        {review.comment}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <ReservationForm
              destinationId={destination.id}
              destinationName={destination.name}
              destinationSlug={destination.slug}
              ticketPrice={destination.ticketPrice}
              schedules={scheduleItems}
              isAuthenticated={Boolean(sessionUser)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
