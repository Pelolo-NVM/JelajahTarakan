import type { ReservationStatus, Role } from "@prisma/client";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateId(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function formatDateIso(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().slice(0, 10);
}

export const STATUS_META: Record<
  ReservationStatus,
  {
    label: string;
    pillClass: string;
  }
> = {
  PENDING: {
    label: "Menunggu Konfirmasi",
    pillClass:
      "bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/35",
  },
  CONFIRMED: {
    label: "Dikonfirmasi",
    pillClass:
      "bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/35",
  },
  COMPLETED: {
    label: "Selesai",
    pillClass:
      "bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/35",
  },
  CANCELLED: {
    label: "Dibatalkan",
    pillClass:
      "bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/35",
  },
};

export const ROLE_LABELS: Record<Role, string> = {
  USER: "Wisatawan",
  MANAGER: "Pengelola Wisata",
  ADMIN: "Administrator",
};
