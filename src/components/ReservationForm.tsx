"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDateId, formatRupiah } from "@/lib/format";
import { AlertIcon, CalendarIcon } from "./Icons";

export interface ScheduleItem {
  id: string;
  visitDate: string;
  timeSlot: string;
  maxQuota: number;
  availableQuota: number;
  isActive: boolean;
}

interface ReservationFormProps {
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  ticketPrice: number;
  schedules: ScheduleItem[];
  isAuthenticated: boolean;
}

export function ReservationForm({
  destinationName,
  destinationSlug,
  ticketPrice,
  schedules: initialSchedules,
  isAuthenticated,
}: ReservationFormProps) {
  const router = useRouter();
  const [schedules, setSchedules] = useState<ScheduleItem[]>(initialSchedules);
  const firstAvailable = useMemo(
    () =>
      schedules.find((s) => s.availableQuota > 0)?.id ?? schedules[0]?.id ?? "",
    [schedules]
  );
  const [selectedScheduleId, setSelectedScheduleId] =
    useState<string>(firstAvailable);
  const [visitorCount, setVisitorCount] = useState<string>("1");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<{
    bookingCode: string;
    totalPrice: number;
    visitorCount: number;
  } | null>(null);

  const selectedSchedule =
    schedules.find((s) => s.id === selectedScheduleId) ?? null;
  const parsedCount = Number(visitorCount);
  const isValidPositiveInt = Number.isInteger(parsedCount) && parsedCount > 0;
  const estimatedTotal = isValidPositiveInt ? parsedCount * ticketPrice : 0;

  function adjustCount(delta: number) {
    const current = Number.isInteger(parsedCount) && parsedCount > 0 ? parsedCount : 1;
    const next = Math.max(1, current + delta);
    setVisitorCount(String(next));
    setErrorMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setBookingResult(null);

    if (!selectedSchedule) {
      setErrorMessage(
        "Silakan pilih salah satu jadwal kunjungan terlebih dahulu."
      );
      return;
    }

    if (!Number.isInteger(parsedCount) || parsedCount <= 0) {
      setErrorMessage(
        "Jumlah pengunjung harus berupa bilangan bulat lebih dari 0."
      );
      return;
    }

    if (parsedCount > selectedSchedule.availableQuota) {
      setErrorMessage(
        `Kuota tidak mencukupi. Sisa kuota jadwal ini hanya ${selectedSchedule.availableQuota} tiket, sedangkan Anda memasukkan ${parsedCount} tiket.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduleId: selectedSchedule.id,
          visitorCount: parsedCount,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Gagal membuat reservasi.");
        return;
      }

      setBookingResult({
        bookingCode: data.reservation.bookingCode,
        totalPrice: data.reservation.totalPrice,
        visitorCount: data.reservation.visitorCount,
      });

      setSchedules((prev) =>
        prev.map((s) =>
          s.id === selectedSchedule.id
            ? {
                ...s,
                availableQuota: Math.max(0, s.availableQuota - parsedCount),
              }
            : s
        )
      );
      router.refresh();
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat mengirim reservasi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="glass-panel rounded-3xl p-6">
      <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium text-[#9A938C]">Tarif Tiket</p>
          <p className="mt-0.5 font-mono-code text-2xl font-bold text-[#FAF7F5]">
            {formatRupiah(ticketPrice)}
            <span className="text-xs font-normal text-[#9A938C]"> / org</span>
          </p>
        </div>
        <span className="text-xs text-[#9A938C]">Konfirmasi Pengelola</span>
      </div>

      {schedules.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-sm font-semibold text-[#FAF7F5]">
            Belum ada jadwal tersedia
          </p>
          <p className="mt-1 text-xs text-[#B5AFA9]">
            Pengelola {destinationName} belum membuka slot kunjungan baru.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold tracking-wide text-[#9A938C] uppercase">
              1. Pilih Sesi Kunjungan
            </legend>
            <div className="space-y-2">
              {schedules.map((slot) => {
                const isSoldOut = slot.availableQuota <= 0;
                const isLowQuota =
                  slot.availableQuota > 0 && slot.availableQuota <= 3;
                const checked = selectedScheduleId === slot.id;

                return (
                  <label
                    key={slot.id}
                    htmlFor={`slot-${slot.id}`}
                    className={`flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                      checked
                        ? "border-[#FF9E2C]/65 bg-white/[0.07]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25"
                    } ${isSoldOut ? "opacity-55" : ""}`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        id={`slot-${slot.id}`}
                        type="radio"
                        name="scheduleId"
                        value={slot.id}
                        checked={checked}
                        disabled={isSoldOut}
                        onChange={() => {
                          setSelectedScheduleId(slot.id);
                          setErrorMessage(null);
                        }}
                        className="mt-1 h-4 w-4 accent-[#FF6B00]"
                      />
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-[#FAF7F5]">
                          <CalendarIcon className="h-3.5 w-3.5 text-[#FF9E2C]" />
                          {formatDateId(slot.visitDate)}
                        </p>
                        <p className="mt-0.5 font-mono-code text-xs text-[#B5AFA9]">
                          {slot.timeSlot}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-mono-code text-xs font-semibold text-[#FAF7F5]">
                        {slot.availableQuota}/{slot.maxQuota}
                      </p>
                      {isSoldOut ? (
                        <p className="text-[11px] font-medium text-[#FB7185]">
                          Penuh
                        </p>
                      ) : isLowQuota ? (
                        <p className="text-[11px] font-medium text-[#F59E0B]">
                          Terbatas
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#9A938C]">Tersedia</p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="visitorCount"
              className="block text-xs font-semibold tracking-wide text-[#9A938C] uppercase"
            >
              2. Jumlah Pengunjung
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi jumlah pengunjung"
                onClick={() => adjustCount(-1)}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-lg font-semibold text-[#FAF7F5] hover:bg-white/10"
              >
                -
              </button>
              <input
                id="visitorCount"
                name="visitorCount"
                type="number"
                inputMode="numeric"
                min={1}
                required
                value={visitorCount}
                onChange={(e) => {
                  setVisitorCount(e.target.value);
                  setErrorMessage(null);
                }}
                aria-describedby="visitor-count-hint"
                className="min-h-[48px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-center font-mono-code text-[#FAF7F5] focus:border-[#FF6B00] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tambah jumlah pengunjung"
                onClick={() => adjustCount(1)}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-lg font-semibold text-[#FAF7F5] hover:bg-white/10"
              >
                +
              </button>
            </div>
            <p id="visitor-count-hint" className="mt-1.5 text-xs text-[#9A938C]">
              {selectedSchedule
                ? `Sisa kuota pada sesi ini: ${selectedSchedule.availableQuota} tiket.`
                : "Pilih jadwal untuk melihat batas kuota."}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <span className="text-sm text-[#B5AFA9]">Estimasi Total</span>
            <span className="font-mono-code text-lg font-bold text-[#FAF7F5]">
              {formatRupiah(estimatedTotal)}
            </span>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#FB7185]/40 bg-[#221316]/90 p-3.5 text-sm text-[#FB7185]"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {bookingResult ? (
            <div
              role="status"
              aria-live="polite"
              className="space-y-3 rounded-2xl border border-[#34D399]/35 bg-[#101E19]/90 p-4"
            >
              <p className="text-sm font-semibold text-[#34D399]">
                Reservasi berhasil dibuat
              </p>
              <p className="text-xs text-[#FAF7F5]">
                Kode Booking:{" "}
                <span className="font-mono-code font-bold text-[#FF9E2C]">
                  {bookingResult.bookingCode}
                </span>
              </p>
              <p className="text-xs text-[#B5AFA9]">
                {bookingResult.visitorCount} tiket, total{" "}
                {formatRupiah(bookingResult.totalPrice)} (Menunggu Konfirmasi).
              </p>
              <Link
                href="/my-reservations"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#34D399]/40 bg-[#34D399]/10 px-4 text-sm font-semibold text-[#34D399] hover:bg-[#34D399]/20"
              >
                Lihat di Reservasi Saya
              </Link>
            </div>
          ) : null}

          {isAuthenticated ? (
            <button
              type="submit"
              disabled={
                submitting ||
                !selectedSchedule ||
                selectedSchedule.availableQuota <= 0
              }
              className="btn-primary-cta min-h-[48px] w-full rounded-xl px-5 text-sm"
            >
              {submitting ? "Memproses Reservasi..." : "Buat Reservasi Sekarang"}
            </button>
          ) : (
            <Link
              href={`/login?next=/destinations/${destinationSlug}`}
              className="btn-primary-cta flex min-h-[48px] w-full items-center justify-center rounded-xl px-5 text-sm"
            >
              Masuk untuk Membuat Reservasi
            </Link>
          )}
        </form>
      )}
    </aside>
  );
}
