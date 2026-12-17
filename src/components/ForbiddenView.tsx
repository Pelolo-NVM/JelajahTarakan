import Link from "next/link";
import { AlertIcon } from "./Icons";

export function ForbiddenView({
  requiredRole,
  currentRole,
}: {
  requiredRole: string;
  currentRole?: string;
}) {
  return (
    <section className="mx-auto my-12 max-w-xl">
      <div className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3 text-[#FB7185]">
          <AlertIcon className="h-6 w-6 shrink-0" />
          <p className="font-mono-code text-sm font-semibold">403 FORBIDDEN</p>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-[#FAF7F5]">
          Akses ke halaman ini ditolak
        </h1>
        <p className="mt-2 text-sm text-[#A8A29E]">
          Halaman ini hanya dapat diakses oleh peran{" "}
          <span className="font-semibold text-[#FAF7F5]">{requiredRole}</span>.
          {currentRole
            ? ` Peran akun Anda saat ini adalah ${currentRole}.`
            : ""}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="btn-primary-cta inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm"
          >
            Kembali ke Katalog
          </Link>
          <Link
            href="/my-reservations"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-[#FAF7F5] hover:bg-white/10"
          >
            Buka Reservasi Saya
          </Link>
        </div>
      </div>
    </section>
  );
}
