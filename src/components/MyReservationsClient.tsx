"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReservationStatus } from "@prisma/client";
import { formatDateId, formatRupiah } from "@/lib/format";
import { StatusPill } from "./StatusPill";
import { AlertIcon, CalendarIcon, StarIcon } from "./Icons";

export interface TravelerReservation {
  id: string;
  bookingCode: string;
  visitorCount: number;
  totalPrice: number;
  status: ReservationStatus;
  cancelReason: string | null;
  createdAt: string;
  schedule: {
    id: string;
    visitDate: string;
    timeSlot: string;
    destination: {
      id: string;
      name: string;
      slug: string;
      location: string;
    };
  };
  review: {
    id: string;
    rating: number;
    comment: string;
  } | null;
}

const FILTER_TABS: Array<{ id: "ALL" | ReservationStatus; label: string }> = [
  { id: "ALL", label: "Semua" },
  { id: "PENDING", label: "Menunggu" },
  { id: "CONFIRMED", label: "Dikonfirmasi" },
  { id: "COMPLETED", label: "Selesai" },
  { id: "CANCELLED", label: "Dibatalkan" },
];

export function MyReservationsClient({
  initialReservations,
}: {
  initialReservations: TravelerReservation[];
}) {
  const router = useRouter();
  const [reservations, setReservations] =
    useState<TravelerReservation[]>(initialReservations);
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReservationStatus>(
    "ALL"
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const cancelDialogRef = useRef<HTMLDialogElement>(null);
  const [cancelTarget, setCancelTarget] = useState<TravelerReservation | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const reviewDialogRef = useRef<HTMLDialogElement>(null);
  const [reviewTarget, setReviewTarget] = useState<TravelerReservation | null>(
    null
  );
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (cancelTarget) {
      cancelDialogRef.current?.showModal();
    }
  }, [cancelTarget]);

  useEffect(() => {
    if (reviewTarget) {
      reviewDialogRef.current?.showModal();
    }
  }, [reviewTarget]);

  const filtered = useMemo(() => {
    if (statusFilter === "ALL") return reservations;
    return reservations.filter((r) => r.status === statusFilter);
  }, [reservations, statusFilter]);

  function closeCancelModal() {
    cancelDialogRef.current?.close();
    setCancelTarget(null);
    setCancelReason("");
  }

  function closeReviewModal() {
    reviewDialogRef.current?.close();
    setReviewTarget(null);
    setRating(5);
    setComment("");
    setReviewError(null);
  }

  async function handleConfirmCancel(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelling(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/reservations/${cancelTarget.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CANCELLED",
          cancelReason: cancelReason.trim() || "Dibatalkan oleh wisatawan",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal membatalkan reservasi.",
        });
        closeCancelModal();
        return;
      }

      setReservations((prev) =>
        prev.map((item) =>
          item.id === cancelTarget.id
            ? {
                ...item,
                status: "CANCELLED",
                cancelReason: data.reservation.cancelReason,
              }
            : item
        )
      );
      setFeedback({
        type: "success",
        text: `Reservasi ${cancelTarget.bookingCode} berhasil dibatalkan dan kuota jadwal telah dikembalikan.`,
      });
      closeCancelModal();
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi gangguan jaringan saat membatalkan reservasi.",
      });
    } finally {
      setCancelling(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewError(null);

    if (comment.trim().length < 5) {
      setReviewError("Komentar ulasan minimal 5 karakter.");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId: reviewTarget.id,
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Gagal mengirim ulasan.");
        return;
      }

      setReservations((prev) =>
        prev.map((item) =>
          item.id === reviewTarget.id
            ? {
                ...item,
                review: {
                  id: data.review.id,
                  rating: data.review.rating,
                  comment: data.review.comment,
                },
              }
            : item
        )
      );
      setFeedback({
        type: "success",
        text: `Terima kasih, ulasan untuk ${reviewTarget.schedule.destination.name} telah disimpan.`,
      });
      closeReviewModal();
      router.refresh();
    } catch {
      setReviewError("Gagal terhubung ke server.");
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="space-y-8 pt-2">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#FAF7F5]">
            Reservasi &amp; Riwayat Kunjungan
          </h1>
          <p className="mt-1 text-sm text-[#B5AFA9]">
            Pantau status konfirmasi, batalkan jadwal yang belum berjalan, atau
            tulis ulasan setelah kunjungan selesai.
          </p>
        </div>
        <Link
          href="/"
          className="btn-primary-cta inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 text-sm whitespace-nowrap"
        >
          Pesan Destinasi Lain
        </Link>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
            feedback.type === "error"
              ? "border-[#FB7185]/40 bg-[#221316]/90 text-[#FB7185]"
              : "border-[#34D399]/40 bg-[#101E19]/90 text-[#34D399]"
          }`}
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div
        role="group"
        aria-label="Filter status reservasi"
        className="glass-panel inline-flex flex-wrap gap-1 rounded-2xl p-1.5"
      >
        {FILTER_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[44px] rounded-xl px-3.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-white/12 text-[#FAF7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                  : "text-[#9A938C] hover:bg-white/[0.05] hover:text-[#FAF7F5]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <h2 className="text-lg font-semibold text-[#FAF7F5]">
            {reservations.length === 0
              ? "Anda belum memiliki reservasi"
              : "Tidak ada reservasi pada status ini"}
          </h2>
          <p className="mt-1.5 text-sm text-[#B5AFA9]">
            {reservations.length === 0
              ? "Pilih destinasi wisata Tarakan di katalog untuk membuat reservasi pertama Anda."
              : "Ubah filter status di atas untuk melihat daftar reservasi lainnya."}
          </p>
          <div className="mt-5">
            {reservations.length === 0 ? (
              <Link
                href="/"
                className="btn-primary-cta inline-flex min-h-[44px] items-center rounded-xl px-5 text-sm"
              >
                Jelajahi Katalog
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-medium text-[#FAF7F5]"
              >
                Tampilkan Semua Status
              </button>
            )}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-white/10 border-y border-white/10">
          {filtered.map((item) => {
            const canCancel =
              item.status === "PENDING" || item.status === "CONFIRMED";
            const canReview = item.status === "COMPLETED" && !item.review;

            return (
              <li key={item.id} className="py-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-code text-xs font-semibold text-[#FF9E2C]">
                        {item.bookingCode}
                      </span>
                      <StatusPill status={item.status} />
                    </div>
                    <h2 className="text-lg font-semibold text-[#FAF7F5]">
                      <Link
                        href={`/destinations/${item.schedule.destination.slug}`}
                        className="hover:text-[#FF9E2C]"
                      >
                        {item.schedule.destination.name}
                      </Link>
                    </h2>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-[#B5AFA9]">
                      <CalendarIcon className="h-4 w-4 text-[#FF9E2C]" />
                      <span>{formatDateId(item.schedule.visitDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-code">
                        {item.schedule.timeSlot}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <div className="sm:text-right">
                      <p className="font-mono-code text-base font-bold text-[#FAF7F5]">
                        {formatRupiah(item.totalPrice)}
                      </p>
                      <p className="font-mono-code text-xs text-[#9A938C]">
                        {item.visitorCount} tiket pengunjung
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canCancel ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(item)}
                          className="min-h-[44px] rounded-xl border border-[#FB7185]/40 bg-[#221316]/80 px-4 text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/20"
                        >
                          Batalkan Reservasi
                        </button>
                      ) : null}

                      {canReview ? (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(item)}
                          className="btn-primary-cta min-h-[44px] rounded-xl px-4 text-xs"
                        >
                          Tulis Ulasan
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {item.cancelReason && item.status === "CANCELLED" ? (
                  <p className="mt-3 text-xs text-[#9A938C]">
                    Alasan pembatalan: {item.cancelReason}
                  </p>
                ) : null}

                {item.review ? (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#F59E0B]">
                      <StarIcon className="h-3.5 w-3.5" filled />
                      <span>Ulasan Anda: {item.review.rating}/5</span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#B5AFA9]">
                      {item.review.comment}
                    </p>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {/* Cancel confirmation modal */}
      <dialog
        ref={cancelDialogRef}
        aria-labelledby="cancel-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          closeCancelModal();
        }}
        className="glass-modal w-full max-w-md rounded-3xl p-6 shadow-2xl"
      >
        <h1
          id="cancel-dialog-title"
          className="text-lg font-bold text-[#FAF7F5]"
        >
          Batalkan Reservasi {cancelTarget?.bookingCode}?
        </h1>
        <p className="mt-2 text-sm text-[#B5AFA9]">
          Tindakan ini akan mengubah status menjadi Dibatalkan dan mengembalikan{" "}
          <span className="font-mono-code font-semibold text-[#FAF7F5]">
            {cancelTarget?.visitorCount}
          </span>{" "}
          kuota tiket ke jadwal{" "}
          <span className="font-semibold text-[#FAF7F5]">
            {cancelTarget?.schedule.destination.name}
          </span>
          .
        </p>

        <form onSubmit={handleConfirmCancel} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="cancel-reason"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Alasan Pembatalan (opsional)
            </label>
            <input
              id="cancel-reason"
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Perubahan rencana perjalanan"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-[#FAF7F5] placeholder:text-[#9A938C] focus:border-[#FF6B00] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              onClick={closeCancelModal}
              className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-[#FAF7F5] hover:bg-white/10"
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={cancelling}
              className="min-h-[44px] rounded-xl border border-[#FB7185]/50 bg-[#FB7185]/20 px-4 text-sm font-semibold text-[#FB7185] hover:bg-[#FB7185]/30"
            >
              {cancelling ? "Membatalkan..." : "Ya, Batalkan"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Review submission modal */}
      <dialog
        ref={reviewDialogRef}
        aria-labelledby="review-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          closeReviewModal();
        }}
        className="glass-modal w-full max-w-md rounded-3xl p-6 shadow-2xl"
      >
        <h1
          id="review-dialog-title"
          className="text-lg font-bold text-[#FAF7F5]"
        >
          Tulis Ulasan Kunjungan
        </h1>
        <p className="mt-1 text-sm text-[#B5AFA9]">
          {reviewTarget?.schedule.destination.name} (
          <span className="font-mono-code">{reviewTarget?.bookingCode}</span>)
        </p>

        <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-xs font-medium text-[#B5AFA9]">
              Penilaian (1 sampai 5)
            </legend>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const selected = rating === value;
                return (
                  <label
                    key={value}
                    htmlFor={`rating-${value}`}
                    className={`flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center gap-1 rounded-xl border text-sm font-semibold transition-colors ${
                      selected
                        ? "border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B]"
                        : "border-white/15 bg-white/[0.03] text-[#B5AFA9]"
                    }`}
                  >
                    <input
                      id={`rating-${value}`}
                      type="radio"
                      name="rating"
                      value={value}
                      checked={selected}
                      onChange={() => setRating(value)}
                      className="visually-hidden"
                    />
                    <StarIcon className="h-3.5 w-3.5" filled={selected} />
                    <span>{value}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="review-comment"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Komentar Pengalaman Kunjungan
            </label>
            <textarea
              id="review-comment"
              rows={4}
              required
              minLength={5}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                setReviewError(null);
              }}
              placeholder="Ceritakan kondisi destinasi, pelayanan petugas, atau fasilitas yang Anda temui..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/[0.04] p-3 text-sm text-[#FAF7F5] placeholder:text-[#9A938C] focus:border-[#FF6B00] focus:outline-none"
            />
          </div>

          {reviewError ? (
            <p role="alert" className="text-sm text-[#FB7185]">
              {reviewError}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeReviewModal}
              className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-[#FAF7F5] hover:bg-white/10"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className="btn-primary-cta min-h-[44px] rounded-xl px-5 text-sm"
            >
              {submittingReview ? "Mengirim..." : "Kirim Ulasan"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
