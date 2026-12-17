"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { SessionPayload } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";
import { CloseIcon, MenuIcon } from "./Icons";

interface NavbarProps {
  user: SessionPayload | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navLinks: Array<{ href: string; label: string }> = [
    { href: "/", label: "Katalog" },
  ];

  if (user) {
    navLinks.push({ href: "/my-reservations", label: "Reservasi Saya" });
  }
  if (user?.role === "MANAGER") {
    navLinks.push({ href: "/dashboard/manager", label: "Dasbor Pengelola" });
  }
  if (user?.role === "ADMIN") {
    navLinks.push({ href: "/dashboard/admin", label: "Dasbor Admin" });
  }

  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="glass-navbar flex min-h-[58px] items-center justify-between gap-4 rounded-2xl px-4 py-1.5 sm:rounded-full sm:px-5">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-full pr-2"
        >
          <BrandLogo size="sm" />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          <ul className="flex items-center gap-1">
            {navLinks.map((item) => {
              const active = isCurrent(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-white/10 text-[#FAF7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                        : "text-[#B5AFA9] hover:bg-white/[0.05] hover:text-[#FAF7F5]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Desktop auth / user actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <div className="border-r border-white/10 pr-3 text-right leading-tight">
                <p className="text-xs font-semibold text-[#FAF7F5]">
                  {user.name}
                </p>
                <p className="text-[11px] text-[#9A938C]">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex min-h-[44px] items-center rounded-full border border-white/12 bg-white/[0.04] px-4 text-xs font-medium text-[#FAF7F5] transition-colors hover:border-white/25 hover:bg-white/10"
              >
                {loggingOut ? "Keluar..." : "Keluar"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                aria-current={pathname === "/login" ? "page" : undefined}
                className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[13px] font-medium text-[#B5AFA9] transition-colors hover:text-[#FAF7F5]"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                aria-current={pathname === "/register" ? "page" : undefined}
                className="btn-primary-cta inline-flex min-h-[44px] items-center rounded-full px-4 text-[13px]"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-panel"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-3 text-xs font-medium text-[#FAF7F5] md:hidden"
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile collapsible navigation */}
      {menuOpen ? (
        <nav
          id="mobile-nav-panel"
          aria-label="Navigasi seluler"
          className="glass-panel mt-2 rounded-2xl p-4 shadow-2xl md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const active = isCurrent(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium ${
                      active
                        ? "bg-white/10 text-[#FF9E2C]"
                        : "text-[#FAF7F5] hover:bg-white/5"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 border-t border-white/10 pt-3">
            {user ? (
              <div className="flex flex-col gap-2">
                <div className="px-1">
                  <p className="text-sm font-semibold text-[#FAF7F5]">
                    {user.name}
                  </p>
                  <p className="text-xs text-[#9A938C]">
                    {ROLE_LABELS[user.role]} ({user.email})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-[#FAF7F5]"
                >
                  {loggingOut ? "Keluar..." : "Keluar"}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/login"
                  className="flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#FAF7F5]"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="btn-primary-cta flex min-h-[44px] items-center justify-center rounded-xl px-4 text-sm"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
