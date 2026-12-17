# Materi Presentasi, Demonstrasi, dan Klarifikasi PAS RPL 2026

Disusun sesuai **Bagian 6 (Presentasi, Demonstrasi, dan Klarifikasi)** Buku Panduan PAS RPL 2026.  
**Identitas:** Febryano Putra (`2440304020`) | **Proyek 20:** *Sistem Reservasi dan Informasi Wisata Lokal* (**JelajahTarakan**)

---

## Struktur Presentasi (Bagian 6.1)

### 1. Masalah (Masalah, Pengguna, dan Dampak)
* **Kondisi Awal:** Informasi jadwal operasional, tarif masuk, dan sisa kuota destinasi wisata lokal Tarakan (seperti KKMB, Pantai Amal, dan Museum Sejarah Tarakan) masih tersebar di media sosial atau dicatat secara manual.
* **Pengguna Terdampak:** Wisatawan (`USER`), Pengelola Wisata (`MANAGER`), dan Administrator (`ADMIN`).
* **Dampak:** Wisatawan tidak memiliki kepastian kuota sebelum datang, berisiko terjadi antrean maupun *overbooking*, dan pengelola kesulitan memverifikasi reservasi serta menyusun rekap kunjungan.

### 2. Solusi (Apa yang Dibuat dan Ruang Lingkup)
* **Produk:** Aplikasi web full-stack **JelajahTarakan** sebagai pusat informasi destinasi, reservasi kuota terjadwal, manajemen status kunjungan, ulasan, dan laporan rekapitulasi.
* **In-Scope:** Katalog & jadwal, RBAC 3 peran, reservasi dengan kode booking atomik, alur status (`PENDING -> CONFIRMED -> COMPLETED` / `CANCELLED`), pembatalan dengan pemulihan kuota, ulasan pasca-kunjungan, dan laporan rekap.
* **Out-of-Scope:** Integrasi *payment gateway* pihak ketiga (konfirmasi pembayaran disimulasikan langsung oleh Pengelola) dan aplikasi *mobile native*.

### 3. Requirement & Desain (Requirement Inti dan Keputusan Desain)
* **Requirement Inti:** `FR-01` s.d. `FR-08` (autentikasi & RBAC, katalog, reservasi kuota, status machine, pembatalan, riwayat, ulasan `COMPLETED`, laporan) dan `NFR-01` s.d. `NFR-04` (performa, keamanan hash/JWT, transaksi atomik, responsivitas).
* **Keputusan Desain:** Next.js 15 App Router + Prisma ORM + SQLite agar mudah dijalankan lokal; pembaruan bersyarat atomik `availableQuota >= visitorCount` untuk mencegah *race condition*; desain antarmuka *minimalist glasscore* yang memenuhi kontras WCAG AA.

### 4. Demonstrasi (Alur Normal / Happy Path + Minimal 1 Kondisi Gagal)
*Pastikan data seed aktif (`npm run db:setup`) dan server berjalan di `http://localhost:3000`.*
1. **Katalog & Detail (`/` -> `/destinations/[slug]`):** Tampilkan 3 destinasi lokal Tarakan, pencarian, dan filter tarif.
2. **Kondisi Gagal 1 (*Overbooking*):** Login sebagai Wisatawan (`wisatawan@jelajahtarakan.id`), pilih slot kuota tersisa `2`, coba pesan `5` tiket -> tunjukkan sistem menolak dengan pesan error sisa kuota yang jelas (`400`).
3. **Happy Path Reservasi & Pembatalan:** Pesan `1` tiket -> kode booking `JT-2026-...` terbit dan kuota berkurang -> buka `/my-reservations`, batalkan salah satu reservasi `PENDING` -> tunjukkan kuota kembali otomatis.
4. **Verifikasi Pengelola & Ulasan:** Login Pengelola (`pengelola@jelajahtarakan.id`) -> buka `/dashboard/manager` -> konfirmasi (`CONFIRMED`) lalu selesaikan (`COMPLETED`) -> login kembali sebagai Wisatawan dan kirim ulasan pada reservasi `COMPLETED`.
5. **Kondisi Gagal 2 (RBAC `403`):** Saat login sebagai Wisatawan, akses langsung `/dashboard/admin` -> tunjukkan halaman `403 FORBIDDEN`. Lalu login sebagai Admin (`admin@jelajahtarakan.id`) untuk menunjukkan CRUD destinasi, manajemen peran, dan laporan global.

### 5. Pengujian (Bukti Kasus Uji Penting)
* Tunjukkan `05_TEST_EVIDENCE/business-rules.test.ts` (**10/10 kasus uji PASS**):
  * `TC-04` (uji *overbooking* dan dua permintaan paralel bersamaan yang hanya meloloskan 1 transaksi).
  * `TC-05` & `TC-06` (validasi *state machine* dan pemulihan kuota saat pembatalan).
  * `TC-07` & `TC-08` (penolakan RBAC `403` dan penolakan ulasan fiktif sebelum `COMPLETED`).
  * `TC-10` (uji performa kueri `NFR-01` di bawah `2000 ms`).
* Tunjukkan juga `verify-http.mjs` yang memverifikasi seluruh endpoint & SSR secara langsung.

### 6. Evaluasi (Capaian, Keterbatasan, dan Pengembangan Berikutnya)
* **Capaian:** Seluruh 8 FR dan 4 NFR terpenuhi serta lulus 10 kasus uji otomatis dan build produksi.
* **Keterbatasan:** Konfirmasi pembayaran belum terhubung *payment gateway* nyata; pengujian klik otomatis via Chrome DevTools tidak berjalan di perangkat penguji sehingga antarmuka diverifikasi lewat inspeksi kode dan E2E HTTP/SSR.
* **Pengembangan Berikutnya:** Integrasi QRIS, tiket digital ber-QR Code, dan ekspor laporan PDF/CSV.

---

## Persiapan Klarifikasi / Tanya Jawab (Bagian 6.3)

1. **Bagian produk mana yang memenuhi FR-03 & pencegahan overbooking?**  
   Di UI ditangani oleh `src/components/ReservationForm.tsx`, sedangkan penegakan integritas datanya ada pada `createReservationAtomic()` di `src/lib/reservation-rules.ts` yang menjalankan `updateMany` bersyarat `availableQuota: { gte: visitorCount }` di dalam `prisma.$transaction`.
2. **Mengapa arsitektur Next.js App Router + Prisma + SQLite dipilih?**  
   Memungkinkan SSR, API route handler, middleware RBAC, dan database SQLite lokal berjalan dalam satu repositori terpadu sehingga sangat praktis direplikasi dan diuji dosen tanpa setup server database eksternal.
3. **Apa kasus uji paling kritis dan mengapa?**  
   `TC-04` (uji konkurensi paralel dua pengguna memesan sisa kuota 2 sekaligus) karena membuktikan secara empiris bahwa sistem tidak akan pernah menghasilkan kuota negatif meskipun terjadi tabrakan permintaan pada saat yang sama.
4. **Apakah ada pengujian yang sempat FAIL saat pengerjaan dan bagaimana tindak lanjutnya?**  
   Ya, kontras warna token awal (`#78716C` = `4.12:1` dan teks putih di atas `#FF6B00` = `2.68:1`) gagal standar WCAG AA sehingga diperbaiki ke `#9A938C` (`6.16:1`) dan teks `#0B0A09` (`6.93:1`), serta assertion teks pada `verify-http.mjs` diperbarui mengikuti perubahan label UI `"Pilih Sesi Kunjungan"` lalu diuji ulang hingga PASS.
5. **Apa risiko terbesar proyek?**  
   *Overbooking* akibat konkurensi (`R-01`) dan akses lintas peran (`R-02`), yang keduanya sudah dimitigasi di level transaksi database dan middleware RBAC berlapis.
