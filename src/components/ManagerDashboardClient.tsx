"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ReservationStatus } from "@prisma/client";
import { formatDateId, formatDateIso, formatRupiah } from "@/lib/format";
import { StatusPill } from "./StatusPill";
import { AlertIcon } from "./Icons";

export interface ManagerDestination {
  id: string;
  name: string;
  slug: string;
  ticketPrice: number;
}

export interface ManagerSchedule {
  id: string;
  destinationId: string;
  visitDate: string;
  timeSlot: string;
  maxQuota: number;
  availableQuota: number;
  isActive: boolean;
  destination: { id: string; name: string };
}

export interface ManagerReservation {
  id: string;
  bookingCode: string;
  visitorCount: number;
  totalPrice: number;
  status: ReservationStatus;
  cancelReason: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string };
  schedule: {
    id: string;
    visitDate: string;
    timeSlot: string;
    destination: { id: string; name: string };
  };
}

export interface ReportSummary {
  totalReservations: number;
  totalVisitors: number;
  cancelledReservations: number;
  completedReservations: number;
  cancellationRate: number;
  averageRating: number | null;
  totalReviewCount: number;
  totalRevenue: number;
}

export interface DestinationReportRow {
  destinationId: string;
  name: string;
  slug: string;
  totalReservations: number;
  totalVisitors: number;
  cancelledReservations: number;
  completedReservations: number;
  cancellationRate: number;
  averageRating: number | null;
  reviewCount: number;
  totalRevenue: number;
}

export function ManagerDashboardClient({
  destinations,
  initialSchedules,
  initialReservations,
  initialReport,
}: {
  destinations: ManagerDestination[];
  initialSchedules: ManagerSchedule[];
  initialReservations: ManagerReservation[];
  initialReport: {
    summary: ReportSummary;
    byDestination: DestinationReportRow[];
  };
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "reservations" | "schedules" | "reports"
  >("reservations");
  const [reservations, setReservations] =
    useState<ManagerReservation[]>(initialReservations);
  const [schedules, setSchedules] = useState<ManagerSchedule[]>(initialSchedules);
  const [report, setReport] = useState(initialReport);
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReservationStatus>(
    "ALL"
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const cancelDialogRef = useRef<HTMLDialogElement>(null);
  const [cancelTarget, setCancelTarget] = useState<ManagerReservation | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");

  const [newDestId, setNewDestId] = useState(destinations[0]?.id ?? "");
  const [newDate, setNewDate] = useState("");
  const [newSlot, setNewSlot] = useState("08:00 - 12:00");
  const [newQuota, setNewQuota] = useState("25");
  const [creatingSchedule, setCreatingSchedule] = useState(false);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    if (cancelTarget) cancelDialogRef.current?.showModal();
  }, [cancelTarget]);

  const filteredReservations = useMemo(() => {
    if (statusFilter === "ALL") return reservations;
    return reservations.filter((r) => r.status === statusFilter);
  }, [reservations, statusFilter]);

  async function refreshReport(from = fromDate, to = toDate) {
    setLoadingReport(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/reports?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setReport({ summary: data.summary, byDestination: data.byDestination });
      }
    } finally {
      setLoadingReport(false);
    }
  }

  async function updateReservationStatus(
    id: string,
    nextStatus: ReservationStatus,
    reason?: string
  ) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/reservations/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, cancelReason: reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal memperbarui status reservasi.",
        });
        return;
      }

      setReservations((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: data.reservation.status,
                cancelReason: data.reservation.cancelReason,
              }
            : r
        )
      );

      if (nextStatus === "CANCELLED") {
        const target = reservations.find((r) => r.id === id);
        if (target) {
          setSchedules((prev) =>
            prev.map((s) =>
              s.id === target.schedule.id
                ? {
                    ...s,
                    availableQuota: s.availableQuota + target.visitorCount,
                  }
                : s
            )
          );
        }
      }

      setFeedback({
        type: "success",
        text: `Status reservasi ${data.reservation.bookingCode} diperbarui menjadi ${nextStatus}.`,
      });
      await refreshReport();
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi gangguan jaringan saat memperbarui status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!newDestId || !newDate || !newSlot.trim()) {
      setFeedback({
        type: "error",
        text: "Destinasi, tanggal, dan jam sesi wajib diisi.",
      });
      return;
    }

    setCreatingSchedule(true);
    try {
      const res = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationId: newDestId,
          visitDate: newDate,
          timeSlot: newSlot.trim(),
          maxQuota: Number(newQuota),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal menambah jadwal.",
        });
        return;
      }

      setSchedules((prev) => [
        {
          id: data.schedule.id,
          destinationId: data.schedule.destinationId,
          visitDate: data.schedule.visitDate,
          timeSlot: data.schedule.timeSlot,
          maxQuota: data.schedule.maxQuota,
          availableQuota: data.schedule.availableQuota,
          isActive: data.schedule.isActive,
          destination: {
            id: data.schedule.destination.id,
            name: data.schedule.destination.name,
          },
        },
        ...prev,
      ]);
      setNewDate("");
      setFeedback({
        type: "success",
        text: "Jadwal kunjungan baru berhasil ditambahkan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung ke server saat membuat jadwal.",
      });
    } finally {
      setCreatingSchedule(false);
    }
  }

  async function toggleScheduleActive(schedule: ManagerSchedule) {
    setBusyId(schedule.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/schedules/${schedule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !schedule.isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal mengubah jadwal.",
        });
        return;
      }
      setSchedules((prev) =>
        prev.map((s) =>
          s.id === schedule.id ? { ...s, isActive: data.schedule.isActive } : s
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function adjustScheduleQuota(schedule: ManagerSchedule, delta: number) {
    const nextMax = schedule.maxQuota + delta;
    if (nextMax <= 0) return;
    setBusyId(schedule.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/schedules/${schedule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maxQuota: nextMax }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal mengubah kuota.",
        });
        return;
      }
      setSchedules((prev) =>
        prev.map((s) =>
          s.id === schedule.id
            ? {
                ...s,
                maxQuota: data.schedule.maxQuota,
                availableQuota: data.schedule.availableQuota,
              }
            : s
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8 pt-2">
      <div className="border-b border-white/10 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#FAF7F5]">
          Dasbor Pengelola Wisata
        </h1>
        <p className="mt-1 text-sm text-[#B5AFA9]">
          Kelola verifikasi kedatangan reservasi, atur kuota jadwal, dan pantau
          rekap kunjungan destinasi Anda.
        </p>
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
        role="tablist"
        aria-label="Menu dasbor pengelola"
        className="glass-panel inline-flex flex-wrap gap-1 rounded-2xl p-1.5"
      >
        {(
          [
            {
              id: "reservations",
              label: `Verifikasi Reservasi (${reservations.length})`,
            },
            { id: "schedules", label: `Jadwal & Kuota (${schedules.length})` },
            { id: "reports", label: "Rekap & Laporan" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition-colors sm:text-sm ${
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

      {activeTab === "reservations" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#FAF7F5]">
              Antrean &amp; Daftar Reservasi Masuk
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                ["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[44px] rounded-xl px-3 text-xs font-medium transition-colors ${
                    statusFilter === st
                      ? "border border-[#FF9E2C]/60 bg-white/10 text-[#FAF7F5]"
                      : "border border-white/10 bg-white/[0.02] text-[#9A938C] hover:text-[#FAF7F5]"
                  }`}
                >
                  {st === "ALL" ? "Semua" : st}
                </button>
              ))}
            </div>
          </div>

          {filteredReservations.length === 0 ? (
            <div className="glass-panel rounded-3xl p-8 text-center">
              <p className="text-base font-semibold text-[#FAF7F5]">
                Belum ada data reservasi untuk filter ini
              </p>
              <p className="mt-1 text-sm text-[#B5AFA9]">
                Reservasi baru dari wisatawan pada destinasi Anda akan muncul di
                sini.
              </p>
            </div>
          ) : (
            <div className="glass-panel table-wrapper rounded-3xl p-4 sm:p-6">
              <table className="responsive-table w-full border-collapse text-left text-sm">
                <caption className="visually-hidden">
                  Daftar reservasi masuk pada destinasi yang dikelola
                </caption>
                <thead>
                  <tr className="border-b border-white/10 text-xs font-semibold text-[#9A938C]">
                    <th scope="col" className="py-3 pr-4">
                      Kode
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      Wisatawan
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      Destinasi &amp; Jadwal
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      Tiket
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      Status
                    </th>
                    <th scope="col" className="py-3">
                      Tindakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredReservations.map((resv) => (
                    <tr key={resv.id} className="hover:bg-white/[0.02]">
                      <th
                        scope="row"
                        data-label="Kode"
                        className="py-3.5 pr-4 font-mono-code text-xs font-semibold text-[#FF9E2C]"
                      >
                        {resv.bookingCode}
                      </th>
                      <td data-label="Wisatawan" className="py-3.5 pr-4">
                        <div className="text-[#FAF7F5]">{resv.user.name}</div>
                        <div className="text-xs text-[#9A938C]">
                          {resv.user.email}
                        </div>
                      </td>
                      <td
                        data-label="Destinasi & Jadwal"
                        className="py-3.5 pr-4"
                      >
                        <div className="text-[#FAF7F5]">
                          {resv.schedule.destination.name}
                        </div>
                        <div className="font-mono-code text-xs text-[#B5AFA9]">
                          {formatDateId(resv.schedule.visitDate)} (
                          {resv.schedule.timeSlot})
                        </div>
                      </td>
                      <td
                        data-label="Tiket"
                        className="py-3.5 pr-4 font-mono-code text-xs text-[#FAF7F5]"
                      >
                        {resv.visitorCount} org ({formatRupiah(resv.totalPrice)})
                      </td>
                      <td data-label="Status" className="py-3.5 pr-4">
                        <StatusPill status={resv.status} />
                      </td>
                      <td data-label="Tindakan" className="py-3.5">
                        <div className="flex flex-wrap gap-2">
                          {resv.status === "PENDING" ? (
                            <button
                              type="button"
                              disabled={busyId === resv.id}
                              onClick={() =>
                                updateReservationStatus(resv.id, "CONFIRMED")
                              }
                              className="min-h-[44px] rounded-xl border border-[#38BDF8]/40 bg-[#101B22]/80 px-3 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20"
                            >
                              Konfirmasi
                            </button>
                          ) : null}

                          {resv.status === "CONFIRMED" ? (
                            <button
                              type="button"
                              disabled={busyId === resv.id}
                              onClick={() =>
                                updateReservationStatus(resv.id, "COMPLETED")
                              }
                              className="min-h-[44px] rounded-xl border border-[#34D399]/40 bg-[#101E19]/80 px-3 text-xs font-semibold text-[#34D399] hover:bg-[#34D399]/20"
                            >
                              Tandai Selesai
                            </button>
                          ) : null}

                          {resv.status === "PENDING" ||
                          resv.status === "CONFIRMED" ? (
                            <button
                              type="button"
                              disabled={busyId === resv.id}
                              onClick={() => setCancelTarget(resv)}
                              className="min-h-[44px] rounded-xl border border-[#FB7185]/40 bg-[#221316]/80 px-3 text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/20"
                            >
                              Batalkan
                            </button>
                          ) : (
                            <span className="text-xs text-[#9A938C]">Final</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {activeTab === "schedules" ? (
        <section className="space-y-6">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-base font-semibold text-[#FAF7F5]">
              Tambah Slot Jadwal &amp; Kuota Baru
            </h2>
            {destinations.length === 0 ? (
              <p className="mt-2 text-sm text-[#B5AFA9]">
                Belum ada destinasi yang ditugaskan kepada akun pengelola ini.
              </p>
            ) : (
              <form
                onSubmit={handleCreateSchedule}
                className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div className="lg:col-span-2">
                  <label
                    htmlFor="sched-dest"
                    className="block text-xs font-medium text-[#B5AFA9]"
                  >
                    Destinasi
                  </label>
                  <select
                    id="sched-dest"
                    value={newDestId}
                    onChange={(e) => setNewDestId(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#141210] px-3 text-sm text-[#FAF7F5]"
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sched-date"
                    className="block text-xs font-medium text-[#B5AFA9]"
                  >
                    Tanggal Kunjungan
                  </label>
                  <input
                    id="sched-date"
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-[#FAF7F5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sched-slot"
                    className="block text-xs font-medium text-[#B5AFA9]"
                  >
                    Sesi Jam
                  </label>
                  <input
                    id="sched-slot"
                    type="text"
                    required
                    value={newSlot}
                    onChange={(e) => setNewSlot(e.target.value)}
                    placeholder="08:00 - 12:00"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-[#FAF7F5]"
                  />
                </div>

                <div className="flex flex-col justify-end gap-2 sm:flex-row sm:items-end lg:flex-col">
                  <div className="w-full">
                    <label
                      htmlFor="sched-quota"
                      className="block text-xs font-medium text-[#B5AFA9]"
                    >
                      Kuota Maksimal
                    </label>
                    <input
                      id="sched-quota"
                      type="number"
                      min={1}
                      required
                      value={newQuota}
                      onChange={(e) => setNewQuota(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 font-mono-code text-sm text-[#FAF7F5]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creatingSchedule}
                    className="btn-primary-cta min-h-[44px] w-full rounded-xl px-4 text-sm"
                  >
                    {creatingSchedule ? "Menyimpan..." : "Tambah Jadwal"}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="glass-panel table-wrapper rounded-3xl p-4 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-[#FAF7F5]">
              Daftar Jadwal &amp; Ketersediaan Kuota
            </h2>
            <table className="responsive-table w-full border-collapse text-left text-sm">
              <caption className="visually-hidden">
                Daftar slot jadwal dan sisa kuota destinasi
              </caption>
              <thead>
                <tr className="border-b border-white/10 text-xs font-semibold text-[#9A938C]">
                  <th scope="col" className="py-3 pr-4">
                    Destinasi
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Tanggal
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Sesi
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Kuota (Sisa/Maks)
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Status
                  </th>
                  <th scope="col" className="py-3">
                    Pengaturan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {schedules.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <th
                      scope="row"
                      data-label="Destinasi"
                      className="py-3.5 pr-4 font-medium text-[#FAF7F5]"
                    >
                      {s.destination.name}
                    </th>
                    <td
                      data-label="Tanggal"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#B5AFA9]"
                    >
                      {formatDateIso(s.visitDate)}
                    </td>
                    <td
                      data-label="Sesi"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#FAF7F5]"
                    >
                      {s.timeSlot}
                    </td>
                    <td
                      data-label="Kuota"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#FAF7F5]"
                    >
                      {s.availableQuota} / {s.maxQuota}
                    </td>
                    <td data-label="Status" className="py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
                          s.isActive
                            ? "bg-[#34D399]/15 text-[#34D399]"
                            : "bg-white/10 text-[#9A938C]"
                        }`}
                      >
                        {s.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td data-label="Pengaturan" className="py-3.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() => adjustScheduleQuota(s, 5)}
                          className="min-h-[44px] rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs font-semibold text-[#FAF7F5] hover:bg-white/10"
                        >
                          +5 Kuota
                        </button>
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() => toggleScheduleActive(s)}
                          className="min-h-[44px] rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs font-semibold text-[#B5AFA9] hover:text-[#FAF7F5]"
                        >
                          {s.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {activeTab === "reports" ? (
        <section className="space-y-6">
          <div className="glass-panel rounded-3xl p-5">
            <h2 className="text-base font-semibold text-[#FAF7F5]">
              Filter Periode Kunjungan
            </h2>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="rep-from" className="block text-xs text-[#B5AFA9]">
                  Dari Tanggal
                </label>
                <input
                  id="rep-from"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-[#FAF7F5]"
                />
              </div>
              <div>
                <label htmlFor="rep-to" className="block text-xs text-[#B5AFA9]">
                  Sampai Tanggal
                </label>
                <input
                  id="rep-to"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-[#FAF7F5]"
                />
              </div>
              <button
                type="button"
                disabled={loadingReport}
                onClick={() => refreshReport(fromDate, toDate)}
                className="btn-primary-cta min-h-[44px] rounded-xl px-4 text-sm"
              >
                {loadingReport ? "Memuat..." : "Terapkan Filter"}
              </button>
              {fromDate || toDate ? (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate("");
                    setToDate("");
                    refreshReport("", "");
                  }}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 text-sm text-[#FAF7F5]"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>

          <div className="glass-panel grid grid-cols-1 divide-y divide-white/10 rounded-3xl sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
            <div className="p-5">
              <p className="text-xs text-[#9A938C]">Total Reservasi</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#FAF7F5]">
                {report.summary.totalReservations}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#9A938C]">Pengunjung Aktif/Selesai</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#FAF7F5]">
                {report.summary.totalVisitors}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#9A938C]">Pembatalan</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#FB7185]">
                {report.summary.cancelledReservations} (
                {report.summary.cancellationRate}%)
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#9A938C]">Rata-rata Rating</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#F59E0B]">
                {report.summary.averageRating !== null
                  ? `${report.summary.averageRating} / 5`
                  : "Belum ada"}
              </p>
            </div>
          </div>

          <div className="glass-panel table-wrapper rounded-3xl p-4 sm:p-6">
            <h3 className="mb-4 text-base font-semibold text-[#FAF7F5]">
              Rekapitulasi per Destinasi
            </h3>
            <table className="responsive-table w-full border-collapse text-left text-sm">
              <caption className="visually-hidden">
                Rekap kunjungan, pembatalan, dan rating per destinasi
              </caption>
              <thead>
                <tr className="border-b border-white/10 text-xs font-semibold text-[#9A938C]">
                  <th scope="col" className="py-3 pr-4">
                    Destinasi
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Reservasi
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Pengunjung
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Batal
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Rating
                  </th>
                  <th scope="col" className="py-3">
                    Total Tarif
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {report.byDestination.map((row) => (
                  <tr key={row.destinationId} className="hover:bg-white/[0.02]">
                    <th
                      scope="row"
                      data-label="Destinasi"
                      className="py-3.5 pr-4 font-medium text-[#FAF7F5]"
                    >
                      {row.name}
                    </th>
                    <td
                      data-label="Reservasi"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#FAF7F5]"
                    >
                      {row.totalReservations}
                    </td>
                    <td
                      data-label="Pengunjung"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#FAF7F5]"
                    >
                      {row.totalVisitors}
                    </td>
                    <td
                      data-label="Batal"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#FB7185]"
                    >
                      {row.cancelledReservations} ({row.cancellationRate}%)
                    </td>
                    <td
                      data-label="Rating"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#F59E0B]"
                    >
                      {row.averageRating !== null
                        ? `${row.averageRating} (${row.reviewCount})`
                        : "Belum ada"}
                    </td>
                    <td
                      data-label="Total Tarif"
                      className="py-3.5 font-mono-code text-xs text-[#34D399]"
                    >
                      {formatRupiah(row.totalRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <dialog
        ref={cancelDialogRef}
        aria-labelledby="mgr-cancel-title"
        onCancel={(e) => {
          e.preventDefault();
          cancelDialogRef.current?.close();
          setCancelTarget(null);
        }}
        className="glass-modal w-full max-w-md rounded-3xl p-6 shadow-2xl"
      >
        <h1 id="mgr-cancel-title" className="text-lg font-bold text-[#FAF7F5]">
          Batalkan Reservasi {cancelTarget?.bookingCode}?
        </h1>
        <p className="mt-2 text-sm text-[#B5AFA9]">
          Kuota sebanyak {cancelTarget?.visitorCount} tiket akan otomatis
          dikembalikan ke jadwal terkait.
        </p>
        <div className="mt-4">
          <label
            htmlFor="mgr-cancel-reason"
            className="block text-xs font-medium text-[#B5AFA9]"
          >
            Alasan Pembatalan
          </label>
          <input
            id="mgr-cancel-reason"
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Contoh: Cuaca buruk / pembatalan pengelola"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-[#FAF7F5]"
          />
        </div>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => {
              cancelDialogRef.current?.close();
              setCancelTarget(null);
              setCancelReason("");
            }}
            className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-[#FAF7F5]"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!cancelTarget) return;
              const target = cancelTarget;
              const reason =
                cancelReason.trim() || "Dibatalkan oleh pengelola";
              cancelDialogRef.current?.close();
              setCancelTarget(null);
              setCancelReason("");
              await updateReservationStatus(target.id, "CANCELLED", reason);
            }}
            className="min-h-[44px] rounded-xl border border-[#FB7185]/50 bg-[#FB7185]/20 px-4 text-sm font-semibold text-[#FB7185]"
          >
            Konfirmasi Batal
          </button>
        </div>
      </dialog>
    </div>
  );
}
