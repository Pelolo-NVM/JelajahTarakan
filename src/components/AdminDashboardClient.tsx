"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";
import { formatRupiah, ROLE_LABELS } from "@/lib/format";
import { AlertIcon } from "./Icons";
import type {
  DestinationReportRow,
  ReportSummary,
} from "./ManagerDashboardClient";

export interface AdminDestination {
  id: string;
  name: string;
  slug: string;
  location: string;
  description: string;
  facilities: string;
  ticketPrice: number;
  imageUrl: string;
  managerId: string;
  manager: { id: string; name: string; email: string };
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  reservationCount: number;
  managedCount: number;
}

const IMAGE_PRESETS = [
  {
    label: "KKMB Mangrove & Bekantan",
    url: "/images/destinations/kkmb-tarakan.jpg",
  },
  {
    label: "Pantai Amal Tarakan",
    url: "/images/destinations/pantai-amal.jpg",
  },
  {
    label: "Museum Bunker Jepang",
    url: "/images/destinations/museum-bunker.jpg",
  },
];

export function AdminDashboardClient({
  currentAdminId,
  initialDestinations,
  initialUsers,
  initialReport,
}: {
  currentAdminId: string;
  initialDestinations: AdminDestination[];
  initialUsers: AdminUserRow[];
  initialReport: {
    summary: ReportSummary;
    byDestination: DestinationReportRow[];
  };
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "destinations" | "users" | "reports"
  >("destinations");
  const [destinations, setDestinations] =
    useState<AdminDestination[]>(initialDestinations);
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [report, setReport] = useState(initialReport);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const destDialogRef = useRef<HTMLDialogElement>(null);
  const [editingDest, setEditingDest] = useState<AdminDestination | null>(null);
  const [destModalOpen, setDestModalOpen] = useState(false);

  const managers = users.filter(
    (u) => u.role === "MANAGER" || u.role === "ADMIN"
  );

  const [formName, setFormName] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formFacilities, setFormFacilities] = useState("");
  const [formPrice, setFormPrice] = useState("15000");
  const [formImage, setFormImage] = useState(IMAGE_PRESETS[0].url);
  const [formManagerId, setFormManagerId] = useState(managers[0]?.id ?? "");
  const [savingDest, setSavingDest] = useState(false);

  const [filterDestId, setFilterDestId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    if (destModalOpen) {
      destDialogRef.current?.showModal();
    }
  }, [destModalOpen]);

  function openCreateDestination() {
    setEditingDest(null);
    setFormName("");
    setFormLocation("");
    setFormDescription("");
    setFormFacilities("");
    setFormPrice("15000");
    setFormImage(IMAGE_PRESETS[0].url);
    setFormManagerId(managers[0]?.id ?? currentAdminId);
    setDestModalOpen(true);
  }

  function openEditDestination(dest: AdminDestination) {
    setEditingDest(dest);
    setFormName(dest.name);
    setFormLocation(dest.location);
    setFormDescription(dest.description);
    setFormFacilities(dest.facilities);
    setFormPrice(String(dest.ticketPrice));
    setFormImage(dest.imageUrl);
    setFormManagerId(dest.managerId);
    setDestModalOpen(true);
  }

  function closeDestModal() {
    destDialogRef.current?.close();
    setDestModalOpen(false);
    setEditingDest(null);
  }

  async function handleSaveDestination(e: React.FormEvent) {
    e.preventDefault();
    setSavingDest(true);
    setFeedback(null);

    try {
      const payload = {
        name: formName.trim(),
        location: formLocation.trim(),
        description: formDescription.trim(),
        facilities: formFacilities.trim(),
        ticketPrice: Number(formPrice),
        imageUrl: formImage.trim(),
        managerId: formManagerId,
      };

      const url = editingDest
        ? `/api/destinations/${editingDest.slug}`
        : "/api/destinations";
      const method = editingDest ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal menyimpan destinasi.",
        });
        return;
      }

      if (editingDest) {
        setDestinations((prev) =>
          prev.map((d) => (d.id === editingDest.id ? data.destination : d))
        );
        setFeedback({
          type: "success",
          text: `Destinasi "${data.destination.name}" berhasil diperbarui.`,
        });
      } else {
        setDestinations((prev) => [...prev, data.destination]);
        setFeedback({
          type: "success",
          text: `Destinasi baru "${data.destination.name}" berhasil dibuat.`,
        });
      }

      closeDestModal();
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setSavingDest(false);
    }
  }

  async function handleDeleteDestination(dest: AdminDestination) {
    setFeedback(null);
    const res = await fetch(`/api/destinations/${dest.slug}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json();
      setFeedback({
        type: "error",
        text: data.error || "Gagal menghapus destinasi.",
      });
      return;
    }
    setDestinations((prev) => prev.filter((d) => d.id !== dest.id));
    setFeedback({
      type: "success",
      text: `Destinasi "${dest.name}" berhasil dihapus.`,
    });
    router.refresh();
  }

  async function handleRoleChange(userId: string, nextRole: Role) {
    setFeedback(null);
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({
        type: "error",
        text: data.error || "Gagal mengubah peran pengguna.",
      });
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: data.user.role } : u))
    );
    setFeedback({
      type: "success",
      text: `Peran akun ${data.user.email} diubah menjadi ${ROLE_LABELS[nextRole]}.`,
    });
    router.refresh();
  }

  async function refreshReport(
    destId = filterDestId,
    from = fromDate,
    to = toDate
  ) {
    setLoadingReport(true);
    try {
      const params = new URLSearchParams();
      if (destId) params.set("destinationId", destId);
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

  return (
    <div className="space-y-8 pt-2">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#FAF7F5]">
            Dasbor Administrator
          </h1>
          <p className="mt-1 text-sm text-[#B5AFA9]">
            Kelola master data destinasi wisata Tarakan, hak akses pengguna, dan
            rekapitulasi laporan lintas destinasi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateDestination}
          className="btn-primary-cta min-h-[44px] rounded-xl px-4 text-sm whitespace-nowrap"
        >
          Tambah Destinasi Baru
        </button>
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
        aria-label="Menu administrator"
        className="glass-panel inline-flex flex-wrap gap-1 rounded-2xl p-1.5"
      >
        {(
          [
            {
              id: "destinations",
              label: `Master Destinasi (${destinations.length})`,
            },
            { id: "users", label: `Pengguna & Peran (${users.length})` },
            { id: "reports", label: "Laporan Global" },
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

      {activeTab === "destinations" ? (
        <section className="glass-panel table-wrapper rounded-3xl p-4 sm:p-6">
          <h2 className="mb-4 text-base font-semibold text-[#FAF7F5]">
            Master Data Destinasi Wisata
          </h2>
          {destinations.length === 0 ? (
            <p className="text-sm text-[#B5AFA9]">
              Belum ada destinasi terdaftar. Klik &ldquo;Tambah Destinasi
              Baru&rdquo; untuk membuat destinasi pertama.
            </p>
          ) : (
            <table className="responsive-table w-full border-collapse text-left text-sm">
              <caption className="visually-hidden">
                Daftar master destinasi wisata Tarakan
              </caption>
              <thead>
                <tr className="border-b border-white/10 text-xs font-semibold text-[#9A938C]">
                  <th scope="col" className="py-3 pr-4">
                    Destinasi
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Lokasi
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Harga Tiket
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Pengelola
                  </th>
                  <th scope="col" className="py-3">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {destinations.map((dest) => (
                  <tr key={dest.id} className="hover:bg-white/[0.02]">
                    <th
                      scope="row"
                      data-label="Destinasi"
                      className="py-3.5 pr-4 font-semibold text-[#FAF7F5]"
                    >
                      {dest.name}
                    </th>
                    <td
                      data-label="Lokasi"
                      className="py-3.5 pr-4 text-xs text-[#B5AFA9]"
                    >
                      {dest.location}
                    </td>
                    <td
                      data-label="Harga Tiket"
                      className="py-3.5 pr-4 font-mono-code text-xs text-[#FAF7F5]"
                    >
                      {formatRupiah(dest.ticketPrice)}
                    </td>
                    <td
                      data-label="Pengelola"
                      className="py-3.5 pr-4 text-xs text-[#B5AFA9]"
                    >
                      {dest.manager.name}
                    </td>
                    <td data-label="Aksi" className="py-3.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditDestination(dest)}
                          className="min-h-[44px] rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs font-semibold text-[#FAF7F5] hover:bg-white/10"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDestination(dest)}
                          className="min-h-[44px] rounded-xl border border-[#FB7185]/40 bg-[#221316]/80 px-3 text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/20"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      {activeTab === "users" ? (
        <section className="glass-panel table-wrapper rounded-3xl p-4 sm:p-6">
          <h2 className="mb-4 text-base font-semibold text-[#FAF7F5]">
            Manajemen Akun &amp; Peran Pengguna
          </h2>
          <table className="responsive-table w-full border-collapse text-left text-sm">
            <caption className="visually-hidden">
              Daftar akun pengguna dan pengaturan peran RBAC
            </caption>
            <thead>
              <tr className="border-b border-white/10 text-xs font-semibold text-[#9A938C]">
                <th scope="col" className="py-3 pr-4">
                  Nama
                </th>
                <th scope="col" className="py-3 pr-4">
                  Email
                </th>
                <th scope="col" className="py-3 pr-4">
                  Aktivitas
                </th>
                <th scope="col" className="py-3">
                  Peran
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <th
                    scope="row"
                    data-label="Nama"
                    className="py-3.5 pr-4 font-semibold text-[#FAF7F5]"
                  >
                    {u.name}
                  </th>
                  <td
                    data-label="Email"
                    className="py-3.5 pr-4 font-mono-code text-xs text-[#B5AFA9]"
                  >
                    {u.email}
                  </td>
                  <td
                    data-label="Aktivitas"
                    className="py-3.5 pr-4 font-mono-code text-xs text-[#B5AFA9]"
                  >
                    {u.reservationCount} reservasi, {u.managedCount} destinasi
                  </td>
                  <td data-label="Peran" className="py-3.5">
                    <label htmlFor={`role-${u.id}`} className="visually-hidden">
                      Peran untuk {u.email}
                    </label>
                    <select
                      id={`role-${u.id}`}
                      value={u.role}
                      disabled={u.id === currentAdminId}
                      onChange={(e) =>
                        handleRoleChange(u.id, e.target.value as Role)
                      }
                      className="min-h-[44px] rounded-xl border border-white/15 bg-[#141210] px-3 text-xs font-semibold text-[#FAF7F5]"
                    >
                      <option value="USER">USER (Wisatawan)</option>
                      <option value="MANAGER">MANAGER (Pengelola)</option>
                      <option value="ADMIN">ADMIN (Administrator)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeTab === "reports" ? (
        <section className="space-y-6">
          <div className="glass-panel rounded-3xl p-5">
            <h2 className="text-base font-semibold text-[#FAF7F5]">
              Filter Laporan Global
            </h2>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="adm-dest" className="block text-xs text-[#B5AFA9]">
                  Destinasi
                </label>
                <select
                  id="adm-dest"
                  value={filterDestId}
                  onChange={(e) => setFilterDestId(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-xl border border-white/15 bg-[#141210] px-3 text-sm text-[#FAF7F5]"
                >
                  <option value="">Semua Destinasi</option>
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="adm-from" className="block text-xs text-[#B5AFA9]">
                  Dari Tanggal
                </label>
                <input
                  id="adm-from"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-[#FAF7F5]"
                />
              </div>
              <div>
                <label htmlFor="adm-to" className="block text-xs text-[#B5AFA9]">
                  Sampai Tanggal
                </label>
                <input
                  id="adm-to"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="mt-1 min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm text-[#FAF7F5]"
                />
              </div>
              <button
                type="button"
                disabled={loadingReport}
                onClick={() => refreshReport(filterDestId, fromDate, toDate)}
                className="btn-primary-cta min-h-[44px] rounded-xl px-4 text-sm"
              >
                {loadingReport ? "Memuat..." : "Terapkan Filter"}
              </button>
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
              <p className="text-xs text-[#9A938C]">Total Pengunjung</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#FAF7F5]">
                {report.summary.totalVisitors}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#9A938C]">Tingkat Pembatalan</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#FB7185]">
                {report.summary.cancellationRate}% (
                {report.summary.cancelledReservations})
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#9A938C]">Rata-rata Rating Global</p>
              <p className="mt-1 font-mono-code text-2xl font-bold text-[#F59E0B]">
                {report.summary.averageRating !== null
                  ? `${report.summary.averageRating} / 5`
                  : "Belum ada"}
              </p>
            </div>
          </div>

          <div className="glass-panel table-wrapper rounded-3xl p-4 sm:p-6">
            <h3 className="mb-4 text-base font-semibold text-[#FAF7F5]">
              Rekapitulasi Lintas Destinasi
            </h3>
            <table className="responsive-table w-full border-collapse text-left text-sm">
              <caption className="visually-hidden">
                Laporan global seluruh destinasi JelajahTarakan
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
                    Pembatalan
                  </th>
                  <th scope="col" className="py-3 pr-4">
                    Rating
                  </th>
                  <th scope="col" className="py-3">
                    Pendapatan Tercatat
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
                      data-label="Pembatalan"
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
                      data-label="Pendapatan"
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
        ref={destDialogRef}
        aria-labelledby="dest-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          closeDestModal();
        }}
        className="glass-modal w-full max-w-lg rounded-3xl p-6 shadow-2xl"
      >
        <h1 id="dest-dialog-title" className="text-lg font-bold text-[#FAF7F5]">
          {editingDest ? "Edit Destinasi Wisata" : "Tambah Destinasi Baru"}
        </h1>

        <form onSubmit={handleSaveDestination} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="dest-name"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Nama Destinasi
            </label>
            <input
              id="dest-name"
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-[#FAF7F5]"
            />
          </div>

          <div>
            <label
              htmlFor="dest-loc"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Lokasi / Alamat
            </label>
            <input
              id="dest-loc"
              type="text"
              required
              value={formLocation}
              onChange={(e) => setFormLocation(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-[#FAF7F5]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="dest-price"
                className="block text-xs font-medium text-[#B5AFA9]"
              >
                Harga Tiket (Rp)
              </label>
              <input
                id="dest-price"
                type="number"
                min={0}
                required
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 font-mono-code text-sm text-[#FAF7F5]"
              />
            </div>

            <div>
              <label
                htmlFor="dest-mgr"
                className="block text-xs font-medium text-[#B5AFA9]"
              >
                Pengelola Wisata
              </label>
              <select
                id="dest-mgr"
                value={formManagerId}
                onChange={(e) => setFormManagerId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#141210] px-3 text-sm text-[#FAF7F5]"
              >
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="dest-img"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Gambar Destinasi
            </label>
            <select
              id="dest-img"
              value={formImage}
              onChange={(e) => setFormImage(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#141210] px-3 text-sm text-[#FAF7F5]"
            >
              {IMAGE_PRESETS.map((p) => (
                <option key={p.url} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dest-fac"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Fasilitas (pisahkan dengan koma)
            </label>
            <input
              id="dest-fac"
              type="text"
              value={formFacilities}
              onChange={(e) => setFormFacilities(e.target.value)}
              placeholder="Area parkir, toilet, musala, pemandu"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-[#FAF7F5]"
            />
          </div>

          <div>
            <label
              htmlFor="dest-desc"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Deskripsi Destinasi
            </label>
            <textarea
              id="dest-desc"
              rows={3}
              required
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.04] p-3 text-sm text-[#FAF7F5]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeDestModal}
              className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-[#FAF7F5]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingDest}
              className="btn-primary-cta min-h-[44px] rounded-xl px-5 text-sm"
            >
              {savingDest ? "Menyimpan..." : "Simpan Destinasi"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
