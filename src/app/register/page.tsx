import React, { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Daftar Akun Wisatawan",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto my-8 max-w-md rounded-2xl border border-white/10 bg-[#141210] p-8 text-sm text-[#A8A29E]">
          Memuat formulir pendaftaran...
        </div>
      }
    >
      <AuthForm mode="register" />
    </Suspense>
  );
}
