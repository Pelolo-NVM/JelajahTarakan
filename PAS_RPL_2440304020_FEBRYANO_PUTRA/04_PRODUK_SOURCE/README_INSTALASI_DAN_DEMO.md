# Panduan Produk & Kode Sumber (`04_PRODUK_SOURCE`) - JelajahTarakan

## 1. Prasyarat Lingkungan
* Node.js versi 20 LTS atau lebih baru (teruji pada Node.js v26.13.0)
* npm versi 10+ (teruji pada npm 11.20.0)

## 2. Langkah Menjalankan Aplikasi Secara Lokal

1. Ekstrak arsip `JelajahTarakan-source-clean.zip`.
2. Salin berkas contoh konfigurasi lingkungan:
   ```powershell
   Copy-Item .env.example .env
   ```
3. Pasang dependensi proyek:
   ```powershell
   npm install
   ```
4. Inisialisasi database SQLite dan isi data demo (*seed*):
   ```powershell
   npm run db:setup
   ```
5. Jalankan aplikasi:
   * **Mode Development:** `npm run dev`
   * **Mode Production:**
     ```powershell
     npm run build
     npm run start
     ```
6. Buka `http://localhost:3000` pada browser.

## 3. Akun Demo Pengujian
Seluruh akun demo menggunakan kata sandi `Password123!`:
* **Administrator (`ADMIN`):** `admin@jelajahtarakan.id`
* **Pengelola Wisata (`MANAGER`):** `pengelola@jelajahtarakan.id`
* **Wisatawan (`USER`):** `wisatawan@jelajahtarakan.id`

## 4. Struktur Kode Sumber
* `prisma/schema.prisma`: Skema entitas `User`, `Destination`, `Schedule`, `Reservation`, `Review`.
* `prisma/seed.ts`: Script *seed* otomatis akun demo, 3 destinasi Tarakan, jadwal termasuk kuota kecil (`2`), contoh reservasi, dan ulasan.
* `public/images/destinations/`: Aset gambar lokal destinasi wisata Tarakan.
* `src/app/`: Halaman App Router (`/`, `/destinations/[slug]`, `/login`, `/register`, `/my-reservations`, `/dashboard/manager`, `/dashboard/admin`, `/forbidden`) dan API routes (`/api/*`).
* `src/components/`: Komponen UI modular dengan gaya *minimalist glasscore* (`Navbar`, `BrandLogo`, `DestinationCatalogClient`, `ReservationForm`, `MyReservationsClient`, `ManagerDashboardClient`, `AdminDashboardClient`).
* `src/lib/`: Logika autentikasi (`auth.ts`), aturan bisnis & transaksi atomik (`reservation-rules.ts`), laporan (`reports.ts`), utilitas format (`format.ts`), dan Prisma client (`prisma.ts`).
* `src/middleware.ts`: Proteksi rute berbasis peran RBAC (`307` redirect belum login, `403` untuk akses lintas peran).
* `05_TEST_EVIDENCE/`: Suite pengujian otomatis Vitest (`business-rules.test.ts` berisi `TC-01` s.d. `TC-10`) dan skrip verifikasi HTTP/SSR (`verify-http.mjs`).
