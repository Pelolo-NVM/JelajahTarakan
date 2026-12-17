import type { ReservationStatus } from "@prisma/client";
import { STATUS_META } from "@/lib/format";

export function StatusPill({ status }: { status: ReservationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${meta.pillClass}`}
    >
      {meta.label}
    </span>
  );
}
