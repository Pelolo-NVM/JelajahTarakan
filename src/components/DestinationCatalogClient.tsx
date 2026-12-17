"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { MapPinIcon, SearchIcon, StarIcon } from "./Icons";

export interface CatalogDestination {
  id: string;
  name: string;
  slug: string;
  location: string;
  description: string;
  ticketPrice: number;
  imageUrl: string;
  activeScheduleCount: number;
  totalAvailableQuota: number;
  reviewCount: number;
  averageRating: number | null;
}

export function DestinationCatalogClient({
  destinations,
  initialQuery = "",
}: {
  destinations: CatalogDestination[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [priceFilter, setPriceFilter] = useState<
    "ALL" | "UNDER_15K" | "15K_PLUS"
  >("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchesQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q);
      const matchesPrice =
        priceFilter === "ALL" ||
        (priceFilter === "UNDER_15K" && d.ticketPrice < 15000) ||
        (priceFilter === "15K_PLUS" && d.ticketPrice >= 15000);
      return matchesQuery && matchesPrice;
    });
  }, [destinations, query, priceFilter]);

  const isFiltered = query.trim() !== "" || priceFilter !== "ALL";
  const flagship = !isFiltered && filtered.length > 0 ? filtered[0] : null;
  const secondaryList = flagship ? filtered.slice(1) : filtered;

  return (
    <div className="relative space-y-12 pt-2">
      {/* Subtle single atmospheric warm bloom behind the masthead */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-72 w-[min(92vw,760px)] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,107,0,0.42) 0%, rgba(245,158,11,0.12) 55%, transparent 75%)",
        }}
      />

      {/* Compact Editorial Masthead + Frosted Search & Filter Bar */}
      <section className="space-y-7 pt-4">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl leading-[1.12] font-bold tracking-[-0.025em] text-[#FAF7F5] sm:text-5xl">
            Wisata lokal Kota Tarakan, terjadwal tanpa antre.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#B5AFA9] sm:text-base">
            Pantau sisa kuota setiap sesi kunjungan secara langsung, pilih
            jadwal resmi, dan simpan kode booking Anda dalam satu platform.
          </p>
        </div>

        <div className="glass-panel flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center sm:justify-between">
          <search className="flex-1">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="relative flex items-center"
            >
              <label htmlFor="catalog-search" className="visually-hidden">
                Cari destinasi wisata Tarakan
              </label>
              <SearchIcon className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9A938C]" />
              <input
                id="catalog-search"
                name="q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari destinasi, lokasi, atau aktivitas..."
                spellCheck={false}
                enterKeyHint="search"
                className="min-h-[44px] w-full rounded-xl bg-transparent py-2 pr-4 pl-10 text-sm text-[#FAF7F5] placeholder:text-[#9A938C] focus:bg-white/[0.03] focus:outline-none"
              />
            </form>
          </search>

          <div
            role="group"
            aria-label="Filter harga tiket"
            className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2.5"
          >
            {(
              [
                { id: "ALL", label: "Semua Tarif" },
                { id: "UNDER_15K", label: "Di bawah Rp15rb" },
                { id: "15K_PLUS", label: "Rp15rb ke atas" },
              ] as const
            ).map((opt) => {
              const active = priceFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPriceFilter(opt.id)}
                  className={`min-h-[44px] rounded-xl px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-white/12 text-[#FAF7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                      : "text-[#9A938C] hover:bg-white/[0.05] hover:text-[#FAF7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Empty Search Result */}
      {filtered.length === 0 ? (
        <section className="glass-panel rounded-2xl p-10 text-center">
          <h2 className="text-lg font-semibold text-[#FAF7F5]">
            Tidak ada destinasi yang sesuai
          </h2>
          <p className="mt-1.5 text-sm text-[#B5AFA9]">
            Pencarian &ldquo;{query}&rdquo; atau filter tarif tidak cocok
            dengan daftar destinasi Tarakan saat ini.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPriceFilter("ALL");
            }}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/[0.06] px-5 text-sm font-medium text-[#FAF7F5] hover:bg-white/10"
          >
            Atur Ulang Filter
          </button>
        </section>
      ) : (
        <div className="space-y-10">
          {/* Flagship Editorial Split Showcase (01) */}
          {flagship ? (
            <section aria-label="Destinasi unggulan">
              <article className="glass-panel grid grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12">
                <div className="relative aspect-video overflow-hidden bg-[#161310] lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
                  <img
                    src={flagship.imageUrl}
                    alt={flagship.name}
                    width={1280}
                    height={720}
                    fetchPriority="high"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/80 via-transparent to-transparent"
                  />
                  <div className="glass-hud absolute bottom-4 left-4 flex flex-wrap items-center gap-3 rounded-xl px-3.5 py-2 text-xs">
                    <span className="font-mono-code font-semibold text-[#FAF7F5]">
                      Kuota tersedia: {flagship.totalAvailableQuota}
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      |
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-code text-[#FAF7F5]">
                      <StarIcon
                        className="h-3.5 w-3.5 text-[#F59E0B]"
                        filled={flagship.averageRating !== null}
                      />
                      {flagship.averageRating !== null
                        ? `${flagship.averageRating} (${flagship.reviewCount})`
                        : "Belum ada ulasan"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#9A938C]">
                      <span className="font-mono-code">01</span>
                      <span>Destinasi Pilihan</span>
                    </div>

                    <h2 className="text-2xl font-bold leading-snug tracking-tight text-[#FAF7F5] sm:text-3xl">
                      {flagship.name}
                    </h2>

                    <p className="flex items-center gap-1.5 text-xs text-[#B5AFA9]">
                      <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-[#FF9E2C]" />
                      <span>{flagship.location}</span>
                    </p>

                    <p className="pt-1 text-sm leading-relaxed text-[#B5AFA9]">
                      {flagship.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                    <div>
                      <p className="text-[11px] font-medium text-[#9A938C]">
                        Tarif Masuk
                      </p>
                      <p className="font-mono-code text-xl font-bold text-[#FAF7F5]">
                        {formatRupiah(flagship.ticketPrice)}
                        <span className="text-xs font-normal text-[#9A938C]">
                          {" "}
                          / org
                        </span>
                      </p>
                    </div>

                    <Link
                      href={`/destinations/${flagship.slug}`}
                      className="btn-primary-cta inline-flex min-h-[46px] items-center justify-center rounded-xl px-5 text-sm"
                    >
                      Lihat Jadwal &amp; Pesan
                    </Link>
                  </div>
                </div>
              </article>
            </section>
          ) : null}

          {/* Editorial Directory Rows for Remaining / Filtered Destinations */}
          {secondaryList.length > 0 ? (
            <section
              aria-label="Daftar destinasi lainnya"
              className="space-y-4"
            >
              <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-semibold text-[#FAF7F5]">
                  {isFiltered
                    ? `Hasil Pencarian (${filtered.length})`
                    : "Destinasi Lainnya di Tarakan"}
                </h2>
                <span className="font-mono-code text-xs text-[#9A938C]">
                  {destinations.length} lokasi aktif
                </span>
              </div>

              <div className="divide-y divide-white/10">
                {secondaryList.map((dest, idx) => {
                  const displayIndex = flagship ? idx + 2 : idx + 1;
                  const numLabel = String(displayIndex).padStart(2, "0");

                  return (
                    <article
                      key={dest.id}
                      className="group grid grid-cols-1 items-center gap-6 py-6 md:grid-cols-12"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-[#141210] md:col-span-5 lg:col-span-4">
                        <img
                          src={dest.imageUrl}
                          alt={dest.name}
                          width={800}
                          height={500}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="glass-hud absolute top-3 left-3 rounded-lg px-2.5 py-1 font-mono-code text-[11px] font-medium text-[#FAF7F5]">
                          Kuota: {dest.totalAvailableQuota}
                        </span>
                      </div>

                      <div className="flex flex-col justify-between gap-4 md:col-span-7 lg:col-span-8">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-code text-xs text-[#9A938C]">
                              {numLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono-code text-xs text-[#B5AFA9]">
                              <StarIcon
                                className="h-3.5 w-3.5 text-[#F59E0B]"
                                filled={dest.averageRating !== null}
                              />
                              {dest.averageRating !== null
                                ? `${dest.averageRating} (${dest.reviewCount} ulasan)`
                                : "Belum ada ulasan"}
                            </span>
                          </div>

                          <h3 className="text-xl font-semibold text-[#FAF7F5]">
                            <Link
                              href={`/destinations/${dest.slug}`}
                              className="hover:text-[#FF9E2C]"
                            >
                              {dest.name}
                            </Link>
                          </h3>

                          <p className="flex items-center gap-1.5 text-xs text-[#9A938C]">
                            <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-[#FF9E2C]" />
                            <span>{dest.location}</span>
                          </p>

                          <p className="line-clamp-2 max-w-2xl text-sm text-[#B5AFA9]">
                            {dest.description}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono-code text-base font-bold text-[#FAF7F5]">
                              {formatRupiah(dest.ticketPrice)}
                            </span>
                            <span className="text-xs text-[#9A938C]">
                              / orang · {dest.activeScheduleCount} sesi tersedia
                            </span>
                          </div>

                          <Link
                            href={`/destinations/${dest.slug}`}
                            className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-medium text-[#FAF7F5] transition-colors hover:border-[#FF9E2C]/60 hover:bg-white/[0.08]"
                          >
                            Lihat Jadwal &amp; Pesan
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
