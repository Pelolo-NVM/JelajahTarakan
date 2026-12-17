"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
import { AlertIcon, EyeIcon } from "./Icons";

interface AuthFormProps {
  mode: "login" | "register";
}

const DEMO_ACCOUNTS = [
  {
    label: "Wisatawan",
    email: "wisatawan@jelajahtarakan.id",
    password: "Password123!",
  },
  {
    label: "Pengelola",
    email: "pengelola@jelajahtarakan.id",
    password: "Password123!",
  },
  {
    label: "Admin",
    email: "admin@jelajahtarakan.id",
    password: "Password123!",
  },
];

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isRegister = mode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (isRegister && name.trim().length < 2) {
      setErrorMessage("Nama lengkap minimal 2 karakter.");
      return;
    }

    if (!email.trim()) {
      setErrorMessage("Alamat email wajib diisi.");
      return;
    }

    if (isRegister && password.length < 8) {
      setErrorMessage("Kata sandi minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister ? { name, email, password } : { email, password }
        ),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Autentikasi gagal.");
        return;
      }

      if (nextPath && nextPath.startsWith("/")) {
        router.push(nextPath);
      } else if (data.user.role === "ADMIN") {
        router.push("/dashboard/admin");
      } else if (data.user.role === "MANAGER") {
        router.push("/dashboard/manager");
      } else {
        router.push("/my-reservations");
      }
      router.refresh();
    } catch {
      setErrorMessage("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="relative mx-auto my-8 max-w-md">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-10 -z-10 h-64 rounded-full opacity-30 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,107,0,0.35) 0%, rgba(245,158,11,0.12) 55%, transparent 75%)",
        }}
      />

      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="mb-6">
          <BrandLogo size="lg" showSubtitle />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#FAF7F5]">
          {isRegister ? "Daftar Akun Wisatawan" : "Masuk ke Akun"}
        </h1>
        <p className="mt-1.5 text-sm text-[#B5AFA9]">
          {isRegister
            ? "Buat akun untuk memesan tiket wisata dan melihat riwayat kunjungan."
            : "Masuk untuk mengelola reservasi atau dasbor operasional wisata."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {isRegister ? (
            <div>
              <label
                htmlFor="name"
                className="block text-xs font-medium text-[#B5AFA9]"
              >
                Nama Lengkap
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap Anda"
                enterKeyHint="next"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-[#FAF7F5] placeholder:text-[#9A938C] focus:border-[#FF6B00] focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[#B5AFA9]"
            >
              Alamat Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@contoh.id"
              enterKeyHint="next"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-[#FAF7F5] placeholder:text-[#9A938C] focus:border-[#FF6B00] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#B5AFA9]"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#9A938C] hover:text-[#FAF7F5]"
              >
                <EyeIcon off={showPassword} className="h-4 w-4" />
                <span>{showPassword ? "Sembunyikan" : "Tampilkan"}</span>
              </button>
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 8 : undefined}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={isRegister ? "password-hint" : undefined}
              enterKeyHint="done"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-[#FAF7F5] placeholder:text-[#9A938C] focus:border-[#FF6B00] focus:outline-none"
            />
            {isRegister ? (
              <p id="password-hint" className="mt-1 text-xs text-[#9A938C]">
                Minimal 8 karakter.
              </p>
            ) : null}
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#FB7185]/40 bg-[#221316]/90 p-3 text-sm text-[#FB7185]"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary-cta min-h-[48px] w-full rounded-xl px-5 text-sm"
          >
            {submitting
              ? "Memproses..."
              : isRegister
              ? "Buat Akun"
              : "Masuk ke Akun"}
          </button>
        </form>

        {!isRegister ? (
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="text-xs font-medium text-[#9A938C]">
              Isi cepat akun demo pengujian:
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    setErrorMessage(null);
                  }}
                  className="min-h-[44px] rounded-xl border border-white/12 bg-white/[0.03] px-3.5 text-xs font-medium text-[#FAF7F5] hover:border-[#FF9E2C]/60 hover:bg-white/[0.07]"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="mt-6 text-center text-sm text-[#B5AFA9]">
          {isRegister ? (
            <>
              Sudah memiliki akun?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#FF9E2C] hover:underline"
              >
                Masuk di sini
              </Link>
            </>
          ) : (
            <>
              Belum memiliki akun wisatawan?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#FF9E2C] hover:underline"
              >
                Daftar sekarang
              </Link>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
