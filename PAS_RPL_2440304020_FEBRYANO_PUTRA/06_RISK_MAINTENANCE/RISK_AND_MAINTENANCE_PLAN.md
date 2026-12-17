# Manajemen Risiko, Permintaan Perubahan (CR), dan Rencana Pemeliharaan

Dokumen ini disusun sesuai format **Lampiran F (Daftar Risiko)**, **Lampiran G (Permintaan Perubahan / Change Request)**, dan **Lampiran H (Log Kontribusi)** pada Buku Panduan PAS RPL 2026.

---

## Lampiran F — Daftar Risiko (Risk Register)

| ID Risiko | Pernyataan Risiko | Kemungkinan | Dampak | Respons | Pemilik | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| R-01 | Terjadinya *overbooking* (kuota menjadi negatif) apabila dua wisatawan memesan jadwal yang sama secara bersamaan pada sisa kuota tipis. | Sedang | Tinggi | Mengunci pengurangan kuota di dalam `prisma.$transaction` dengan syarat atomik `availableQuota: { gte: visitorCount }` (`src/lib/reservation-rules.ts`) dan memverifikasi dengan uji paralel (`TC-04`). | Febryano Putra | Ditangani |
| R-02 | Pengguna berhak rendah (`USER`) mengakses halaman atau API milik `MANAGER` / `ADMIN` langsung melalui URL. | Sedang | Tinggi | Menerapkan validasi berlapis: `src/middleware.ts` mengembalikan `403`, Server Component memeriksa ulang peran dari DB, dan seluruh endpoint API memakai `requireApiAuth`. | Febryano Putra | Ditangani |
| R-03 | Manipulasi status reservasi tidak sah (membatalkan kunjungan `COMPLETED` atau mengaktifkan ulang `CANCELLED`). | Sedang | Sedang | Menerapkan *state machine* ketat `VALID_STATUS_TRANSITIONS` yang menolak transisi ilegal dengan `400 Bad Request`. | Febryano Putra | Ditangani |
| R-04 | Pengiriman ulasan fiktif sebelum kunjungan selesai atau pengisian ulasan ganda pada satu reservasi. | Rendah | Sedang | Menegakkan pengecekan `status === "COMPLETED"` di backend (`createReviewAtomic`) dan constraint `@unique` pada `Review.reservationId`. | Febryano Putra | Ditangani |
| R-05 | Ketidakcukupan rasio kontras warna antarmuka gelap sehingga teks sulit dibaca oleh pengguna. | Sedang | Sedang | Mengukur seluruh pasangan warna dengan skrip pemeriksa kontras WCAG AA (`contrast-check.py`) dan menyesuaikan warna teks tombol serta label muted. | Febryano Putra | Selesai |
| R-06 | Kehilangan data berkas database SQLite lokal (`prisma/dev.db`) saat pembaruan skema atau pemindahan perangkat. | Rendah | Tinggi | Memisahkan file DB dari arsip source melalui `.gitignore`, menyediakan `prisma/seed.ts` untuk pemulihan instan, dan melakukan backup berkala file `.db`. | Febryano Putra | Ditangani |

---

## Lampiran G — Permintaan Perubahan (Change Request)

### CR-01: Perombakan Antarmuka Minimalist Glasscore, Penambahan Logo Vektor, dan Penyesuaian Kontras WCAG AA

| Komponen | Isi |
| :--- | :--- |
| **CR ID** | CR-01 |
| **Perubahan yang Diminta** | Mengganti tata letak grid kartu berulang menjadi tata letak editorial minimalis *glasscore*, membuat logo SVG kustom `BrandLogo` + favicon `icon.svg`, serta memastikan seluruh rasio kontras memenuhi WCAG AA (>= `4.5:1`). |
| **Alasan** | Tata letak kartu awal memiliki duplikasi destinasi unggulan di halaman katalog, tombol oranye berlebihan di setiap kartu, logo teks polos, serta beberapa token warna PRD (`#78716C` dan teks putih di atas `#FF6B00`) gagal uji kontras. |
| **Bagian Terdampak** | Antarmuka Pengguna (UI), CSS (`src/app/globals.css`), Komponen (`BrandLogo.tsx`, `Navbar.tsx`, `DestinationCatalogClient.tsx`, `ReservationForm.tsx`, `AuthForm.tsx`, `MyReservationsClient.tsx`, `ManagerDashboardClient.tsx`, `AdminDashboardClient.tsx`), serta skrip uji (`verify-http.mjs`). |
| **Rencana Perubahan** | 1. Membuat komponen `BrandLogo.tsx` & `src/app/icon.svg`. 2. Merombak halaman `/` menjadi panel editorial unggulan + direktori horizontal dengan HUD kaca di atas foto. 3. Menyesuaikan warna CTA `#0B0A09` di atas `#FF6B00` dan teks muted `#9A938C`/`#B5AFA9`. 4. Menyesuaikan assertion label di `verify-http.mjs`. |
| **Pengujian Regresi** | Menjalankan `contrast-check.py`, `npm run build`, `npm test` (10 kasus uji), dan `node 05_TEST_EVIDENCE/verify-http.mjs`. |
| **Hasil** | Seluruh pemeriksaan kontras (>= `5.75:1`), build Next.js, 10/10 tes Vitest, dan skrip E2E HTTP/SSR lulus tanpa galat. |
| **Bukti** | `05_TEST_EVIDENCE/vitest-output.txt`, `05_TEST_EVIDENCE/http-e2e-output.txt`, dan kode sumber di `src/components/`. |

### CR-02: Penguatan Verifikasi Peran Database Langsung pada Sesi JWT

| Komponen | Isi |
| :--- | :--- |
| **CR ID** | CR-02 |
| **Perubahan yang Diminta** | Memastikan `getSessionUser()` melakukan sinkronisasi peran terbaru dari tabel `User` di database SQLite selain memverifikasi tanda tangan JWT cookie. |
| **Alasan** | Jika Administrator mengubah peran pengguna di `/dashboard/admin`, perubahan izin harus langsung berlaku tanpa menunggu masa berlaku cookie JWT berakhir. |
| **Bagian Terdampak** | Autentikasi & Otorisasi (`src/lib/auth.ts`), seluruh halaman terproteksi, dan API route handlers. |
| **Rencana Perubahan** | Menambahkan kueri `prisma.user.findUnique` di dalam `getSessionUser()` untuk mengambil `role` aktual sebelum mengembalikan `SessionPayload`. |
| **Pengujian Regresi** | Menjalankan `npm run build`, `npm test`, dan `node 05_TEST_EVIDENCE/verify-http.mjs`. |
| **Hasil** | Autentikasi dan pengecekan RBAC `403` tetap berfungsi konsisten di halaman SSR maupun API. |
| **Bukti** | `src/lib/auth.ts` dan `05_TEST_EVIDENCE/http-e2e-output.txt`. |

---

## Lampiran H — Log Kontribusi

| Tanggal | Nama | Aktivitas | Artefak/Commit Git | Bukti |
| :--- | :--- | :--- | :--- | :--- |
| 17 Des 2026 | Febryano Putra | Inisialisasi proyek Next.js 15, skema Prisma SQLite (`User`, `Destination`, `Schedule`, `Reservation`, `Review`), dan skrip `seed.ts` (3 akun demo + 3 destinasi Tarakan). | *(Belum di-commit ke Git; lihat `07_GIT_EVIDENCE/`)* | `prisma/schema.prisma`, `prisma/seed.ts` |
| 17 Des 2026 | Febryano Putra | Implementasi autentikasi `bcryptjs`/`jose`, middleware RBAC `403`, aturan bisnis transaksi atomik anti-overbooking, dan seluruh API route handlers. | *(Belum di-commit ke Git; lihat `07_GIT_EVIDENCE/`)* | `src/lib/auth.ts`, `src/lib/reservation-rules.ts`, `src/app/api/*` |
| 17 Des 2026 | Febryano Putra | Pengembangan antarmuka katalog, detail destinasi, riwayat reservasi, dasbor pengelola, dasbor admin, logo SVG kustom, dan perombakan desain *minimalist glasscore* (CR-01). | *(Belum di-commit ke Git; lihat `07_GIT_EVIDENCE/`)* | `src/app/*`, `src/components/*`, `public/images/destinations/*` |
| 18 Des 2026 | Febryano Putra | Penyusunan 10 kasus uji otomatis Vitest, pengujian HTTP/SSR E2E, dan finalisasi dokumentasi pengumpulan PAS. | *(Belum di-commit ke Git; lihat `07_GIT_EVIDENCE/`)* | `05_TEST_EVIDENCE/*`, `PAS_RPL_2440304020_FEBRYANO_PUTRA/*` |

---

## Rencana Pemeliharaan Berkelanjutan

1. **Corrective Maintenance:** Menjalankan `npm test` dan `verify-http.mjs` setiap kali terdapat perbaikan bug pada modul reservasi, status, atau autentikasi.
2. **Adaptive Maintenance:** Migrasi dari SQLite ke PostgreSQL bila trafik meningkat dengan mengubah `provider` pada `prisma/schema.prisma` dan konfigurasi `DATABASE_URL`.
3. **Preventive Maintenance:** Pencadangan berkala file `prisma/dev.db` serta penonaktifan jadwal wisata yang telah melewati tanggal kunjungan.
4. **Perfective Maintenance:** Penambahan *payment gateway* QRIS, ekspor laporan PDF/CSV, dan tiket digital ber-QR Code.
