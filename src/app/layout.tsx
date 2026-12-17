import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { getSessionUser } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "JelajahTarakan | Reservasi & Informasi Wisata Lokal",
    template: "%s | JelajahTarakan",
  },
  description:
    "Platform informasi destinasi, jadwal kunjungan, ketersediaan kuota, dan reservasi tiket wisata lokal Kota Tarakan.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();

  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-dvh flex-col bg-[#0B0A09] text-[#FAF7F5] antialiased">
        <a
          href="#main-content"
          className="visually-hidden fixed top-4 left-4 z-50 rounded-lg bg-[#FF9E2C] px-4 py-2 text-sm font-bold text-[#0B0A09]"
        >
          Lewati ke konten utama
        </a>

        <Navbar user={user} />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8"
        >
          {children}
        </main>

        <footer className="border-t border-white/10 bg-[#0E0C0B]">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div>
              <BrandLogo size="sm" />
              <p className="mt-2 text-xs text-[#9A938C]">
                Sistem Reservasi dan Informasi Wisata Lokal Kota Tarakan (PAS RPL 2026)
              </p>
            </div>
            <nav aria-label="Tautan footer" className="flex flex-wrap gap-4 text-sm">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center text-[#A8A29E] hover:text-[#FAF7F5]"
              >
                Katalog Destinasi
              </Link>
              {user ? (
                <Link
                  href="/my-reservations"
                  className="inline-flex min-h-[44px] items-center text-[#A8A29E] hover:text-[#FAF7F5]"
                >
                  Reservasi Saya
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center text-[#A8A29E] hover:text-[#FAF7F5]"
                >
                  Masuk Akun
                </Link>
              )}
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
