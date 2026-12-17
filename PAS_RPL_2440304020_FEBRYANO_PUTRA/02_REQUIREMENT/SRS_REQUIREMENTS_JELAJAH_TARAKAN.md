# Lampiran A, B, C, D: Requirement & Traceability - JelajahTarakan

## Lampiran A — Project Charter

| Elemen | Isi |
| :--- | :--- |
| Judul Proyek | Sistem Reservasi dan Informasi Wisata Lokal (**JelajahTarakan**) |
| Masalah Utama | Informasi destinasi, jadwal operasional, dan ketersediaan kuota wisata lokal Tarakan masih tersebar atau dicatat manual sehingga menimbulkan ketidakpastian kuota, risiko *overbooking*, dan sulitnya rekapitulasi kunjungan. |
| Pemangku Kepentingan Utama | Wisatawan (`USER`), Pengelola Wisata (`MANAGER`), Administrator (`ADMIN`). |
| Tujuan | Membangun aplikasi web terpusat untuk katalog informasi wisata, reservasi kuota terjadwal berbasis transaksi atomik, verifikasi status kunjungan, ulasan tervalidasi, dan laporan rekapitulasi. |
| Ruang Lingkup yang Termasuk (In-Scope) | Katalog destinasi & kuota, autentikasi & RBAC 3 peran, reservasi & validasi kuota, manajemen status (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), pembatalan dengan pengembalian kuota, riwayat & ulasan (`COMPLETED`), dashboard laporan, penanganan error. |
| Ruang Lingkup yang Tidak Termasuk (Out-of-Scope) | Integrasi *payment gateway* pihak ketiga dan aplikasi *mobile native* (Android/iOS). |
| Kriteria Keberhasilan | Seluruh `FR-01` s.d. `FR-08` dan `NFR-01` s.d. `NFR-04` terpenuhi, minimal 8 kasus uji lulus tanpa galat, dan aplikasi berjalan lancar di lingkungan lokal. |
| Risiko Utama | *Overbooking* konkuren (`R-01`), akses lintas peran (`R-02`), manipulasi transisi status ilegal (`R-03`), ulasan fiktif (`R-04`). |
| NPM / NPM Ketua | `2440304020` (Febryano Putra - Proyek Individu) |
| Dua Digit Terakhir NPM | `20` |
| Nomor Proyek Hasil Pemetaan | Proyek `20` (`((20 - 1) mod 20) + 1 = 20`, Tema 4: Technopreneurship dan Usaha) |

---

## Lampiran B — Tabel Pemangku Kepentingan (Stakeholder)

| ID | Pemangku Kepentingan | Peran/Kepentingan | Kebutuhan Utama | Prioritas |
| :--- | :--- | :--- | :--- | :--- |
| ST-01 | Wisatawan (`USER`) | Pengunjung destinasi wisata lokal | Melihat katalog & kuota, reservasi tiket, membatalkan reservasi, melihat riwayat, menulis ulasan | Tinggi |
| ST-02 | Pengelola Wisata (`MANAGER`) | Penanggung jawab operasional destinasi | Mengatur jadwal & kuota destinasi, memverifikasi kedatangan (`CONFIRMED`/`COMPLETED`/`CANCELLED`), melihat laporan destinasi | Tinggi |
| ST-03 | Administrator (`ADMIN`) | Pengelola platform & data master | Mengelola master destinasi (CRUD), mengatur peran akun pengguna, melihat rekapitulasi global | Tinggi |

---

## Lampiran C — Tabel Kebutuhan (Requirement)

| ID | Jenis | Kebutuhan | Sumber/Pemangku Kepentingan | Kriteria Penerimaan |
| :--- | :--- | :--- | :--- | :--- |
| FR-01 | Fungsional | Sistem menyediakan registrasi wisatawan, login, dan pembatasan akses RBAC 3 peran (`USER`, `MANAGER`, `ADMIN`). | ST-01, ST-02, ST-03 | Pengguna hanya dapat mengakses halaman/API sesuai perannya; akses ilegal mengembalikan `403 Forbidden`. |
| FR-02 | Fungsional | Wisatawan dapat melihat katalog destinasi, detail fasilitas, harga tiket, jadwal aktif, dan sisa kuota. | ST-01 | Daftar destinasi, jadwal aktif, dan sisa kuota tampil akurat sesuai data database. |
| FR-03 | Fungsional | Wisatawan dapat membuat reservasi dengan memilih jadwal dan jumlah pengunjung. | ST-01 | Jika `jumlah <= sisa_kuota`, reservasi tersimpan (`PENDING`), kode booking terbit, kuota berkurang; jika melebihi kuota, sistem menolak dengan pesan error spesifik. |
| FR-04 | Fungsional | Pengelola dapat mengubah status reservasi pada destinasinya sesuai alur yang valid. | ST-02 | Transisi status berjalan tertib: `PENDING -> CONFIRMED -> COMPLETED` atau `CANCELLED`; transisi ilegal ditolak (`400`). |
| FR-05 | Fungsional | Wisatawan/Pengelola dapat membatalkan reservasi yang belum berstatus `COMPLETED`. | ST-01, ST-02 | Status berubah menjadi `CANCELLED` dan kuota jadwal otomatis dikembalikan sesuai jumlah tiket dibatalkan. |
| FR-06 | Fungsional | Wisatawan dapat melihat daftar reservasi aktif maupun riwayat kunjungan sebelumnya. | ST-01 | Seluruh transaksi milik wisatawan tampil terurut dari yang terbaru beserta kode booking dan statusnya. |
| FR-07 | Fungsional | Wisatawan dapat memberi rating (1 sampai 5) dan komentar setelah kunjungan selesai. | ST-01 | Form ulasan hanya aktif untuk reservasi berstatus `COMPLETED` dan maksimal 1 ulasan per reservasi. |
| FR-08 | Fungsional | Pengelola dan Admin dapat melihat laporan rekapitulasi data kunjungan. | ST-02, ST-03 | Menampilkan total reservasi, total pengunjung, jumlah & persentase pembatalan, serta rata-rata rating per destinasi dengan filter destinasi/periode. |
| NFR-01 | Nonfungsional | Halaman katalog destinasi dan pengecekan kuota merespons dalam waktu `<= 2 detik` pada lingkungan uji lokal. | ST-01 | Waktu eksekusi kueri katalog dan jadwal `<= 2000 ms`. |
| NFR-02 | Nonfungsional | Password disimpan ter-hash (`bcryptjs`), sesi menggunakan cookie `HttpOnly` bertanda tangan JWT (`jose`), dan seluruh endpoint mutasi dilindungi middleware RBAC. | ST-01, ST-02, ST-03 | Hash tidak sama dengan plaintext; akses tidak sah mendapat `401`/`403`. |
| NFR-03 | Nonfungsional | Pengurangan dan pengembalian kuota jadwal dilakukan dalam satu transaksi atomik untuk mencegah kuota negatif. | ST-01, ST-02 | Uji konkurensi paralel tidak pernah menghasilkan `availableQuota < 0`. |
| NFR-04 | Nonfungsional | Antarmuka responsif (desktop dan seluler), alur reservasi maksimal 3 langkah dari halaman destinasi, dan pesan error jelas. | ST-01, ST-02, ST-03 | Tata letak beradaptasi pada layar sempit tanpa overflow, target tap >= 44px, kontras teks >= 4.5:1. |

---

## Lampiran D — Matriks Keterlacakan (Traceability Matrix)

| Kebutuhan | Desain / Modul | Kasus Uji | Bukti | Status |
| :--- | :--- | :--- | :--- | :--- |
| FR-01 | UC-01 / `src/lib/auth.ts`, `src/middleware.ts` | TC-01, TC-07 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-02 | UC-02 / `src/app/page.tsx`, `src/app/destinations/[slug]/page.tsx` | TC-02 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-03 | UC-03, UC-04 / `createReservationAtomic`, `ReservationForm.tsx` | TC-03, TC-04 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-04 | UC-08 / `transitionReservationStatusAtomic`, `ManagerDashboardClient.tsx` | TC-05 | `vitest-output.txt` | PASS |
| FR-05 | UC-05, UC-04 / `transitionReservationStatusAtomic`, `MyReservationsClient.tsx` | TC-06 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-06 | UC-06 / `src/app/my-reservations/page.tsx` | TC-09 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-07 | UC-07 / `createReviewAtomic`, `MyReservationsClient.tsx` | TC-08 | `vitest-output.txt` | PASS |
| FR-08 | UC-09, UC-10 / `src/lib/reports.ts`, `src/app/api/reports/route.ts` | TC-09 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| NFR-01 | ARCH-01 / `prisma/schema.prisma` (`@@index`) | TC-10 | `vitest-output.txt` | PASS |
| NFR-02 | ARCH-01 / `bcryptjs` + `jose` + `middleware.ts` | TC-01, TC-07 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| NFR-03 | SEQ-01 / `$transaction` conditional `availableQuota >= visitorCount` | TC-03, TC-04 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| NFR-04 | UI-01 / `globals.css`, responsive `@container` table | Inspeksi kode & `contrast-check.py` | `src/app/globals.css` | PASS |
