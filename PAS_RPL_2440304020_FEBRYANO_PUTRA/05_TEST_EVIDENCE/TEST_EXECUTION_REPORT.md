# Bukti Pengujian dan Evaluasi (`05_TEST_EVIDENCE`) - JelajahTarakan

Dokumen ini mengikuti format **Lampiran E (Kasus Uji)** serta **Sub-bab 5.3 (Defect dan Perbaikan)** pada Buku Panduan PAS RPL 2026.

---

## 1. Ringkasan Eksekusi Pengujian Aktual

| Jenis Pengujian | Perintah | Target / Berkas | Hasil Aktual |
| :--- | :--- | :--- | :--- |
| Unit & Integrasi Database Terisolasi | `npm test` | `business-rules.test.ts` | **PASS** (10/10 kasus uji lulus) |
| End-to-End HTTP & SSR Live Server | `node 05_TEST_EVIDENCE/verify-http.mjs` | `http://localhost:3000` | **PASS** (5 tahap verifikasi lulus) |
| Production Build & Typecheck | `npm run build` | Seluruh proyek Next.js | **PASS** (exit code 0) |

Log mentah eksekusi tersedia pada `vitest-output.txt` dan `http-e2e-output.txt`.

---

## 2. Tabel Kasus Uji (Format Lampiran E: `TC-01` s.d. `TC-10`)

| ID Uji | Kebutuhan | Skenario/Input | Hasil Diharapkan | Hasil Aktual | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-01 | NFR-02 | Hash password `Password123!`, verifikasi password benar/salah, tanda tangan & verifikasi JWT + token rusak. | Hash != plaintext, password valid `true`, token valid terurai, token rusak `null`. | Hash terenkripsi bcrypt; verifikasi valid `true`, salah `false`; token valid terbaca, token rusak `null`. | PASS |
| TC-02 | FR-02 | Ambil detail destinasi dengan 1 jadwal aktif (`availableQuota=2`) dan 1 jadwal nonaktif. | Hanya jadwal aktif yang tampil dengan sisa kuota `2` dan tarif `15000`. | Kueri mengembalikan `1` jadwal aktif dengan `availableQuota=2` dan `ticketPrice=15000`. | PASS |
| TC-03 | FR-03, NFR-03 | Buat reservasi valid `visitorCount=2` pada slot dengan `availableQuota=2`. | Status `PENDING`, `bookingCode` berpola `JT-YYYY-XXXXXX`, `totalPrice=30000`, sisa kuota menjadi `0`. | Reservasi tercipta dengan kode `JT-2026-...`, total `30000`, dan `availableQuota=0`. | PASS |
| TC-04 | FR-03, Edge Case 1 | Input `0`, input `3` (melebihi sisa `2`), dan 2 permintaan paralel (`Promise.allSettled`) masing-masing `2` tiket. | Input `0` & `3` ditolak `400`; pada uji paralel hanya 1 transaksi berhasil, kuota akhir tetap `0`. | Input `0` & `3` melempar `DomainError(400)`; uji paralel meloloskan 1 & menolak 1, kuota akhir `0`. | PASS |
| TC-05 | FR-04 | Jalankan alur `PENDING -> CONFIRMED -> COMPLETED`, lalu uji transisi ilegal `COMPLETED -> CANCELLED`. | Transisi valid sukses; `COMPLETED -> CANCELLED` ditolak `400`. | Status berubah tertib ke `COMPLETED`; percobaan pembatalan ditolak `DomainError(400)`. | PASS |
| TC-06 | FR-05 | Batalkan reservasi `PENDING -> CANCELLED` oleh pemilik, lalu uji aktivasi ulang `CANCELLED -> CONFIRMED`. | Status menjadi `CANCELLED`, kuota pulih ke `2`; aktivasi ulang ditolak `400`. | Kuota kembali menjadi `2`; aktivasi ulang ditolak `DomainError`. | PASS |
| TC-07 | FR-01 | `USER` mencoba `CONFIRMED`, `USER` lain membatalkan milik orang lain, `MANAGER` lain mengubah destinasi bukan miliknya. | Seluruh percobaan ditolak dengan `statusCode: 403`. | Ketiga percobaan ditolak dengan `DomainError(403)`. | PASS |
| TC-08 | FR-07, Edge Case 2 | Kirim ulasan saat `PENDING` & `CONFIRMED`, kirim saat `COMPLETED`, lalu kirim ulasan ke-2 pada reservasi sama. | `PENDING`/`CONFIRMED` ditolak `400`; ulasan pertama `COMPLETED` sukses; ulasan ganda ditolak `409`. | Penolakan `400` dan `409` berjalan tepat; ulasan rating `5` tersimpan. | PASS |
| TC-09 | FR-06, FR-08 | Buat 2 reservasi berurutan, cek urutan riwayat terbaru, selesaikan 1 + rating `4`, batalkan 1, lalu hitung laporan. | Riwayat urut terbaru dulu; laporan mencatat `totalReservations=2`, `cancellationRate=50%`, `averageRating=4`. | Urutan riwayat benar (`r2` lalu `r1`); agregasi laporan menghasilkan angka tepat. | PASS |
| TC-10 | NFR-01 | Jalankan kueri katalog destinasi beserta jadwal aktif dan ulasan menggunakan `performance.now()`. | Waktu respons kueri `<= 2000 ms` pada lingkungan lokal. | Selesai di bawah batas (`<= 2000 ms`); seluruh 10 suite selesai dalam 4.68s. | PASS |

---

## 3. Catatan Defect dan Perbaikan (Tidak Disembunyikan)

| Defect Ditemukan | Penyebab | Tindakan Perbaikan | Hasil Retest |
| :--- | :--- | :--- | :--- |
| **DF-01:** Rasio kontras warna muted `#78716C` (`4.12:1`) dan teks putih pada tombol `#FF6B00` (`2.68:1`) berada di bawah batas WCAG AA `4.5:1`. | Token awal menghasilkan kontras rendah pada teks kecil dan tombol aksen oranye. | Menaikkan warna muted ke `#9A938C` (`6.16:1`) dan mengubah teks CTA oranye ke `#0B0A09` (`6.93:1`). | **PASS** (terverifikasi via `contrast-check.py`). |
| **DF-02:** Skrip `verify-http.mjs` sempat gagal pada assertion teks `"Pilih Jadwal Kunjungan"`. | Perubahan judul legend di `ReservationForm.tsx` menjadi `"Pilih Sesi Kunjungan"` saat pembaruan UI. | Memperbarui assertion di `verify-http.mjs` agar selaras dengan label aktual dan menjalankan ulang. | **PASS** (`ALL LIVE HTTP/SSR E2E CHECKS PASSED`). |
