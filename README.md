# JelajahTarakan (Sistem Reservasi dan Informasi Wisata Lokal)

Proyek Akhir Semester (PAS) Rekayasa Perangkat Lunak 2026 (`26TJ453025`)  
**Mahasiswa:** Febryano Putra (`2440304020`) | **Proyek 20 (Tema 4: Technopreneurship dan Usaha)**  
**Program Studi:** Sarjana Teknik Komputer, Fakultas Teknik, Universitas Borneo Tarakan  

---

## Ringkasan Sistem
**JelajahTarakan** adalah aplikasi web full-stack terpusat untuk mengelola katalog destinasi wisata lokal Kota Tarakan, ketersediaan kuota jadwal kunjungan, reservasi tiket dengan transaksi atomik anti-*overbooking*, verifikasi status kunjungan oleh pengelola (`PENDING -> CONFIRMED -> COMPLETED` / `CANCELLED`), ulasan pasca-kunjungan, dan laporan rekapitulasi.

## Teknologi
* **Frontend & Backend:** Next.js 15 (App Router), React 19, TypeScript
* **Styling:** Tailwind CSS 4 (*Minimalist Glasscore*)
* **Database & ORM:** Prisma ORM 6 + SQLite (`prisma/dev.db`)
* **Keamanan:** `bcryptjs` (password hashing), `jose` (JWT cookie `HttpOnly`), Next.js RBAC Middleware
* **Pengujian:** Vitest (`10` kasus uji otomatis) + E2E HTTP/SSR Verification

## Cara Menjalankan Secara Lokal

1. Salin berkas contoh konfigurasi:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Pasang dependensi:
   ```powershell
   npm install
   ```
3. Inisialisasi basis data SQLite & *seed* data demo:
   ```powershell
   npm run db:setup
   ```
4. Jalankan aplikasi:
   ```powershell
   npm run dev
   ```
   Atau untuk mode produksi:
   ```powershell
   npm run build
   npm run start
   ```
5. Buka `http://localhost:3000`.

## Akun Demo (`Password123!`)
* **Administrator:** `admin@jelajahtarakan.id`
* **Pengelola Wisata:** `pengelola@jelajahtarakan.id`
* **Wisatawan:** `wisatawan@jelajahtarakan.id`

## Menjalankan Pengujian
* Uji unit & integrasi bisnis (`05_TEST_EVIDENCE/business-rules.test.ts`):
  ```powershell
  npm test
  ```
* Uji HTTP & SSR (saat server berjalan di `http://localhost:3000`):
  ```powershell
  node 05_TEST_EVIDENCE/verify-http.mjs
  ```
