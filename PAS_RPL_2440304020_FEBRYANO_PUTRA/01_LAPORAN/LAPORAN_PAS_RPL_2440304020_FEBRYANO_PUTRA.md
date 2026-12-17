# LAPORAN PENILAIAN AKHIR SEMESTER (PAS)
## REKAYASA PERANGKAT LUNAK (`26TJ453025`)

---

## Halaman Awal

**Judul Proyek:** Sistem Reservasi dan Informasi Wisata Lokal (**JelajahTarakan**)  
**Nomor & Tema Proyek:** Proyek 20 (Tema 4: Technopreneurship dan Usaha)  
**Nama Mahasiswa:** Febryano Putra  
**NPM:** `2440304020` (Dua digit terakhir `20` -> Pemetaan `((20 - 1) mod 20) + 1 = 20`)  
**Program Studi:** Sarjana Teknik Komputer, Fakultas Teknik  
**Perguruan Tinggi:** Universitas Borneo Tarakan (Tahun 2026)  
**Dosen Pengampu:** Kharis Hudaiby Hanif, S.Pd., M.Kom.  

### Ringkasan Proyek
JelajahTarakan adalah aplikasi web terpusat untuk mengelola informasi destinasi, jadwal kunjungan, ketersediaan kuota, serta reservasi tiket wisata lokal di Kota Tarakan. Selama ini, informasi kuota dan pemesanan kunjungan wisata lokal kerap tersebar di media sosial atau dicatat secara manual, sehingga wisatawan kesulitan memastikan ketersediaan tempat dan pengelola kesulitan memverifikasi kedatangan maupun menyusun rekapitulasi kunjungan. Aplikasi ini dibangun menggunakan Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma ORM, dan SQLite agar mudah dijalankan serta didemokan secara lokal. Sistem menyediakan tiga peran pengguna melalui pengendalian akses berbasis peran (RBAC), yaitu Wisatawan (`USER`), Pengelola Wisata (`MANAGER`), dan Administrator (`ADMIN`). Wisatawan dapat mencari destinasi, memilih slot jadwal, melakukan reservasi dengan pengurangan kuota atomik, memantau riwayat status (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), membatalkan reservasi dengan pengembalian kuota otomatis, serta menulis ulasan khusus untuk kunjungan yang telah selesai. Pengelola dapat mengatur jadwal, kuota, dan verifikasi status kunjungan, sedangkan Administrator mengelola master data destinasi, peran pengguna, dan laporan global. Pengujian otomatis menggunakan Vitest (10 kasus uji) serta verifikasi HTTP/SSR menunjukkan seluruh aturan bisnis inti dan penanganan kondisi gagal berjalan sesuai rancangan.

### Daftar Isi
* BAB I: Pendahuluan
* BAB II: Analisis Kebutuhan
* BAB III: Desain dan Arsitektur
* BAB IV: Implementasi / Produk
* BAB V: Pengujian dan Evaluasi
* BAB VI: Bukti Proses Rekayasa
* BAB VII: Penutup
* Referensi & Pernyataan Penggunaan AI
* Lampiran A s.d. Lampiran I

### Daftar Tabel & Diagram
* Tabel 2.1 Daftar Pemangku Kepentingan (`ST-01` s.d. `ST-03`)
* Tabel 2.2 Kebutuhan Fungsional (`FR-01` s.d. `FR-08`) dan Nonfungsional (`NFR-01` s.d. `NFR-04`)
* Diagram 3.1 Use Case Diagram, Activity Diagram, Sequence Diagram, Class/ERD Diagram, dan Diagram Arsitektur
* Tabel 5.1 Kasus Uji (`TC-01` s.d. `TC-10`) dan Hasil Pengujian
* Tabel 5.2 Defect dan Perbaikan
* Tabel 5.3 Matriks Keterlacakan (*Traceability Matrix*)
* Tabel 6.1 Daftar Risiko (`R-01` s.d. `R-06`), Permintaan Perubahan (`CR-01` s.d. `CR-02`), dan Log Kontribusi

---

## BAB I: Pendahuluan

### 1.1 Latar Belakang
Kota Tarakan memiliki beragam destinasi wisata lokal potensial, seperti Kawasan Konservasi Mangrove & Bekantan (KKMB), Pantai Amal Tarakan, dan Museum Sejarah Tarakan (Bunker Jepang). Pada kondisi sebelum solusi dibuat, informasi jam operasional, tarif masuk, serta ketersediaan kuota kunjungan umumnya tersebar pada unggahan media sosial atau dikelola melalui pencatatan manual di lokasi maupun pesan singkat pribadi. Kondisi tersebut berdampak langsung pada dua pihak: wisatawan tidak mendapat kepastian sisa kuota sebelum berangkat, sementara pengelola wisata mengalami kesulitan melakukan verifikasi kode pemesanan, mencegah pemesanan ganda (*overbooking*), dan merekapitulasi data kunjungan serta kepuasan pengunjung secara periodik. Oleh karena itu, dibutuhkan sistem informasi dan reservasi berbasis web yang terpusat, akurat, dan transparan.

### 1.2 Rumusan Masalah
1. Bagaimana menyajikan informasi destinasi, fasilitas, jadwal sesi, dan sisa kuota wisata lokal Tarakan secara terpusat dan akurat kepada wisatawan?
2. Bagaimana menjamin proses reservasi dan pembatalan tiket mencegah *overbooking* serta menjaga konsistensi kuota di basis data?
3. Bagaimana memisahkan hak akses dan alur verifikasi status kunjungan antara Wisatawan, Pengelola Wisata, dan Administrator?

### 1.3 Tujuan
1. Membangun katalog informasi destinasi wisata lokal Kota Tarakan lengkap dengan jadwal kunjungan dan kuota terkini.
2. Mengimplementasikan mekanisme reservasi berbasis transaksi atomik, penerbitan kode booking unik, serta pembatalan yang mengembalikan kuota secara otomatis.
3. Menerapkan otorisasi berbasis peran (RBAC) dan validasi *state machine* status reservasi beserta rekapitulasi laporan dan ulasan wisatawan.

### 1.4 Ruang Lingkup
* **In-Scope (Termasuk):**
  1. Katalog destinasi wisata lokal Tarakan beserta pencarian, filter tarif, detail fasilitas, jadwal, dan sisa kuota.
  2. Autentikasi dan otorisasi RBAC untuk 3 peran: Wisatawan (`USER`), Pengelola Wisata (`MANAGER`), dan Administrator (`ADMIN`).
  3. Reservasi tiket dengan validasi kuota atomik dan penerbitan kode booking (`JT-YYYY-XXXXXX`).
  4. Manajemen status reservasi (`PENDING` -> `CONFIRMED` -> `COMPLETED`, serta pembatalan `CANCELLED` dengan pengembalian kuota).
  5. Riwayat kunjungan wisatawan dan fitur ulasan/rating (1 sampai 5) khusus status `COMPLETED` (maksimal 1 ulasan per reservasi).
  6. Dashboard laporan/rekapitulasi kunjungan, tingkat pembatalan, pendapatan tercatat, dan rata-rata rating per destinasi.
  7. Penanganan kondisi gagal: *overbooking*, akses lintas peran (`403 Forbidden`), transisi status ilegal, dan ulasan fiktif.
* **Out-of-Scope (Di Luar Lingkup):**
  1. Integrasi *payment gateway* pihak ketiga (konfirmasi pembayaran disimulasikan langsung oleh Pengelola).
  2. Aplikasi *mobile native* Android atau iOS.

---

## BAB II: Analisis Kebutuhan

### 2.1 Pemangku Kepentingan (Stakeholder)
| ID | Pemangku Kepentingan | Peran/Kepentingan | Kebutuhan Utama | Prioritas |
| :--- | :--- | :--- | :--- | :--- |
| ST-01 | Wisatawan (`USER`) | Pengguna akhir yang mencari info wisata dan memesan tiket | Melihat katalog & sisa kuota, membuat reservasi, membatalkan reservasi aktif, melihat riwayat, menulis ulasan | Tinggi |
| ST-02 | Pengelola Wisata (`MANAGER`) | Petugas/pengelola destinasi wisata lokal | Mengelola slot jadwal & kuota destinasinya, memverifikasi kedatangan (`CONFIRMED`/`COMPLETED`/`CANCELLED`), melihat rekap destinasi | Tinggi |
| ST-03 | Administrator (`ADMIN`) | Pengelola sistem terpusat | Mengelola master data destinasi (CRUD), mengatur peran pengguna, melihat laporan rekapitulasi global lintas destinasi | Tinggi |

### 2.2 Kebutuhan Fungsional (Functional Requirement/FR)
| ID | Jenis | Kebutuhan | Sumber/Pemangku Kepentingan | Kriteria Penerimaan |
| :--- | :--- | :--- | :--- | :--- |
| FR-01 | Fungsional | Sistem menyediakan registrasi wisatawan, login, dan pembatasan akses RBAC 3 peran (`USER`, `MANAGER`, `ADMIN`). | ST-01, ST-02, ST-03 | Pengguna hanya dapat mengakses halaman/API sesuai perannya; akses ilegal mengembalikan `403 Forbidden`. |
| FR-02 | Fungsional | Wisatawan dapat melihat katalog destinasi, detail fasilitas, harga tiket, jadwal aktif, dan sisa kuota. | ST-01 | Daftar destinasi, jadwal aktif, dan sisa kuota tampil akurat sesuai data database. |
| FR-03 | Fungsional | Wisatawan dapat membuat reservasi dengan memilih jadwal dan jumlah pengunjung. | ST-01 | Jika `jumlah <= sisa_kuota`, reservasi tersimpan (`PENDING`), kode booking terbit, kuota berkurang; jika melebihi kuota, sistem menolak dengan pesan error spesifik. |
| FR-04 | Fungsional | Pengelola dapat mengubah status reservasi pada destinasinya sesuai alur yang valid. | ST-02 | Transisi status berjalan tertib: `PENDING -> CONFIRMED -> COMPLETED` (atau `CANCELLED`); transisi ilegal ditolak (`400`). |
| FR-05 | Fungsional | Wisatawan/Pengelola dapat membatalkan reservasi yang belum berstatus `COMPLETED`. | ST-01, ST-02 | Status berubah menjadi `CANCELLED` dan kuota jadwal otomatis dikembalikan sesuai jumlah tiket dibatalkan. |
| FR-06 | Fungsional | Wisatawan dapat melihat daftar reservasi aktif maupun riwayat kunjungan sebelumnya. | ST-01 | Seluruh transaksi milik wisatawan tampil terurut dari yang terbaru beserta kode booking dan statusnya. |
| FR-07 | Fungsional | Wisatawan dapat memberi rating (1 sampai 5) dan komentar setelah kunjungan selesai. | ST-01 | Form ulasan hanya aktif untuk reservasi berstatus `COMPLETED` dan maksimal 1 ulasan per reservasi. |
| FR-08 | Fungsional | Pengelola dan Admin dapat melihat laporan rekapitulasi data kunjungan. | ST-02, ST-03 | Menampilkan total reservasi, total pengunjung, jumlah & persentase pembatalan, serta rata-rata rating per destinasi dengan filter destinasi/periode. |

### 2.3 Kebutuhan Nonfungsional (Non-Functional Requirement/NFR)
| ID | Jenis | Kebutuhan | Sumber/Pemangku Kepentingan | Kriteria Penerimaan |
| :--- | :--- | :--- | :--- | :--- |
| NFR-01 | Nonfungsional | Performa kueri halaman katalog destinasi dan pengecekan kuota merespons dalam waktu `<= 2 detik` pada lingkungan uji lokal. | ST-01 | Pengukuran kueri katalog & jadwal aktif di database uji `<= 2000 ms`. |
| NFR-02 | Nonfungsional | Kata sandi tersimpan ter-hash (`bcryptjs`), sesi memakai cookie `HttpOnly` bertanda tangan JWT (`jose`), dan endpoint mutasi dilindungi middleware RBAC. | ST-01, ST-02, ST-03 | Hash tidak sama dengan plaintext; token tidak valid ditolak; akses mutasi tanpa peran sah mengembalikan `401`/`403`. |
| NFR-03 | Nonfungsional | Pengurangan dan pengembalian kuota jadwal dilakukan dalam satu transaksi database atomik untuk mencegah kuota negatif (*overbooking*). | ST-01, ST-02 | Pengujian konkurensi paralel pada slot terbatas tidak pernah menghasilkan `availableQuota < 0`. |
| NFR-04 | Nonfungsional | Antarmuka responsif untuk desktop dan seluler, alur reservasi maksimal 3 langkah dari halaman destinasi, serta pesan validasi mudah dipahami. | ST-01, ST-02, ST-03 | Tata letak beradaptasi pada layar sempit (tabel bertumpuk via `@container`), target sentuh >= 44px, dan error memiliki teks jelas. |

### 2.4 Prioritas dan Kriteria Penerimaan
Kebutuhan inti (`FR-01` s.d. `FR-05` dan `NFR-02`, `NFR-03`) diprioritaskan paling tinggi karena menjaga kebenaran kuota dan keamanan akses peran. Kebutuhan pelengkap (`FR-06` s.d. `FR-08`, `NFR-01`, `NFR-04`) melengkapi siklus layanan pasca-kunjungan dan pelaporan manajemen destinasi.

---

## BAB III: Desain dan Arsitektur

Seluruh aset gambar diagram UML tersimpan di `03_UML_ARSITEKTUR/images/` dan dijelaskan pada `03_UML_ARSITEKTUR/ARSITEKTUR_DAN_DIAGRAM_UML.md`.

### 3.1 Use Case Diagram
![Use Case Diagram JelajahTarakan](../03_UML_ARSITEKTUR/images/01-use-case-diagram.jpg)

Sistem memetakan tiga aktor (`Wisatawan`, `Pengelola Wisata`, dan `Administrator`) ke 10 use case inti (`UC-01` s.d. `UC-10`), mencakup login & RBAC (`UC-01`), katalog & jadwal (`UC-02`), reservasi (`UC-03`) & pembatalan (`UC-05`) yang keduanya meng-include validasi/pembaruan kuota (`UC-04`), riwayat (`UC-06`) yang di-extend oleh ulasan (`UC-07`), verifikasi status (`UC-08`), laporan rekap (`UC-09`), serta kelola destinasi, jadwal kuota, dan akun (`UC-10`).

### 3.2 Activity Diagram & Sequence Diagram
![Activity Diagram JelajahTarakan](../03_UML_ARSITEKTUR/images/02-activity-diagram.jpg)

![Sequence Diagram JelajahTarakan](../03_UML_ARSITEKTUR/images/03-sequence-diagram.jpg)

* **Activity Diagram:** Menggambarkan alur penuh pemesanan tiket mulai dari login, pemilihan destinasi dan jadwal, validasi kuota (`Jumlah > 0` dan `Jumlah <= Sisa Kuota`), penyimpanan reservasi atomik (`Menunggu Konfirmasi`), opsi pembatalan dengan pengembalian kuota, verifikasi pengelola (`Dikonfirmasi` -> `Selesai`), hingga pemberian ulasan dan pembaruan rating laporan.
* **Sequence Diagram:** Memetakan interaksi `Wisatawan -> Web UI (Glass) -> Controller & RBAC -> Quota & Reservation Service -> Relational DB` untuk pemesanan (`POST /api/reservations`), pembaruan status oleh `Pengelola Wisata` (`PATCH /api/reservations/[id]/status`), dan pengiriman ulasan (`POST /api/reviews`).

### 3.3 Class Diagram / Data Model
![Class Diagram JelajahTarakan](../03_UML_ARSITEKTUR/images/04-class-diagram.jpg)

Model data diimplementasikan pada `prisma/schema.prisma` dengan lima entitas berelasi: `User`, `Destination`, `Schedule`, `Reservation`, dan `Review`, serta dua tipe enumerasi (`Role` dan `ReservationStatus`). Aturan kunci unik diterapkan pada `User.email`, `Destination.slug`, `Reservation.bookingCode`, dan `Review.reservationId`.

### 3.4 Diagram Arsitektur
![Diagram Arsitektur JelajahTarakan](../03_UML_ARSITEKTUR/images/05-architecture-diagram.jpg)

Aplikasi memakai arsitektur 4 lapis berbasis Next.js 15 App Router:
* **1. Client / Presentation Layer:** Antarmuka Wisatawan, Dashboard Pengelola, dan Panel Administrator dengan gaya *minimalist glasscore*.
* **2. Application Layer:** `src/middleware.ts` untuk validasi sesi & hak akses RBAC 3 peran (`403` jika tidak sah) dan Route Controllers (`/api/*`).
* **3. Business Logic Layer:** Layanan inti di `src/lib/` (`reservation-rules.ts`, `reports.ts`, `auth.ts`).
* **4. Data Layer:** Basis data relasional SQLite (`prisma/dev.db`) melalui Prisma ORM.

### 3.5 Keputusan Desain
1. **Pemilihan Next.js App Router + Prisma + SQLite:** Dipilih agar frontend, API backend, dan database lokal berada dalam satu proyek terpadu yang mudah dijalankan tanpa instalasi server database eksternal saat evaluasi PAS.
2. **Conditional Atomic Update (`updateMany` dengan `availableQuota: { gte: visitorCount }`):** Dipilih daripada pola *read-then-write* terpisah untuk mencegah *race condition overbooking* pada level database.
3. **Minimalist Glasscore UI dengan Penyesuaian Kontras WCAG AA:** Menggunakan latar `#0B0A09`, efek kaca terukur pada navbar, panel konsol, HUD foto, dan `<dialog>` modal, serta teks `#0B0A09` di atas tombol CTA oranye `#FF6B00` agar rasio kontras mencapai `6.93:1`.

---

## BAB IV: Implementasi / Produk

### 4.1 Teknologi
Next.js `15.5.31` (App Router), React `19`, TypeScript `5.8`, Tailwind CSS `4`, Prisma ORM `6.19.3` (SQLite), `bcryptjs` (hashing kata sandi), `jose` (JWT HS256), dan Vitest `3.2.7` (pengujian otomatis).

### 4.2 Implementasi Fungsi Inti
* **Katalog & Detail Destinasi (`/`, `/destinations/[slug]`):** Menampilkan 3 destinasi wisata Tarakan hasil seed (`KKMB`, `Pantai Amal Tarakan`, `Museum Sejarah Tarakan`), pencarian real-time, filter tarif, daftar fasilitas, jadwal aktif, dan form reservasi 3 langkah.
* **Riwayat & Ulasan Wisatawan (`/my-reservations`):** Menampilkan daftar transaksi terbaru dengan status pill berwarna semantik, dialog konfirmasi pembatalan native `<dialog>`, dan dialog pengisian rating (1 sampai 5) + komentar khusus status `COMPLETED`.
* **Dasbor Pengelola (`/dashboard/manager`) & Admin (`/dashboard/admin`):** Pengelola dapat memverifikasi antrean reservasi (`Konfirmasi`, `Tandai Selesai`, `Batalkan`) serta menambah/mengatur kuota jadwal. Admin dapat melakukan CRUD destinasi, mengubah peran pengguna, dan memfilter laporan global.

### 4.3 Penanganan Kondisi Gagal
1. **Overbooking / Input Tidak Valid:** Permintaan `visitorCount <= 0` atau `> availableQuota` ditolak di sisi klien (`ReservationForm.tsx`) dan server (`DomainError 400` di `createReservationAtomic`).
2. **Ulasan Fiktif / Ganda:** Permintaan ulasan pada status selain `COMPLETED` ditolak (`400`), sedangkan pengajuan ulasan kedua pada reservasi sama ditolak (`409 Conflict`).
3. **Akses Lintas Peran:** Wisatawan yang mengakses `/dashboard/manager` atau `/dashboard/admin` ditolak `middleware.ts` dan Server Component dengan halaman `403 Forbidden` (`/forbidden`).

### 4.4 Keterbatasan
1. Konfirmasi pembayaran masih bersifat simulasi operasional oleh Pengelola (tanpa *payment gateway* eksternal).
2. Pengujian otomatis mencakup logika domain terisolasi dan permintaan HTTP/SSR langsung ke server lokal; klik interaktif melalui Chrome DevTools otomatis belum dijalankan karena koneksi `DevToolsActivePort` Chrome tidak aktif pada perangkat penguji.

---

## BAB V: Pengujian dan Evaluasi

### 5.1 Strategi Pengujian
Pengujian memadukan pengujian unit/integrasi terisolasi terhadap database SQLite uji (`05_TEST_EVIDENCE/business-rules.test.ts`), pengujian End-to-End HTTP & SSR terhadap server produksi lokal (`05_TEST_EVIDENCE/verify-http.mjs`), serta verifikasi *production build* (`npm run build`).

### 5.2 Test Case dan Hasil
| ID Uji | Kebutuhan | Skenario/Input | Hasil Diharapkan | Hasil Aktual | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-01 | NFR-02 | Hash password `Password123!`, verifikasi password benar/salah, tanda tangan & verifikasi JWT + token rusak. | Hash != plaintext, password valid `true`, token valid terurai, token rusak `null`. | Sesuai harapan (`vitest-output.txt`). | PASS |
| TC-02 | FR-02 | Ambil detail destinasi dengan 1 jadwal aktif (`availableQuota=2`) dan 1 jadwal nonaktif. | Hanya jadwal aktif yang tampil dengan sisa kuota `2` dan tarif `15000`. | Sesuai harapan. | PASS |
| TC-03 | FR-03, NFR-03 | Reservasi valid `visitorCount=2` pada slot sisa kuota `2`. | Status `PENDING`, `bookingCode` berpola `JT-YYYY-XXXXXX`, `totalPrice=30000`, kuota menjadi `0`. | Sesuai harapan. | PASS |
| TC-04 | FR-03, Edge Case 1 | Input `0`, input `3` (melebihi sisa `2`), dan 2 permintaan paralel (`Promise.allSettled`) masing-masing `2` tiket. | Input `0` & `3` ditolak `400`; dari 2 permintaan paralel hanya 1 sukses, kuota akhir `0`. | Sesuai harapan. | PASS |
| TC-05 | FR-04 | Alur `PENDING -> CONFIRMED -> COMPLETED`, lalu percobaan ubah `COMPLETED -> CANCELLED`. | Transisi valid sukses; `COMPLETED -> CANCELLED` ditolak `400`. | Sesuai harapan. | PASS |
| TC-06 | FR-05 | Pembatalan `PENDING -> CANCELLED` oleh pemilik, lalu percobaan aktivasi ulang `CANCELLED -> CONFIRMED`. | Kuota pulih ke `2`; aktivasi ulang ditolak (`DomainError`). | Sesuai harapan. | PASS |
| TC-07 | FR-01 | `USER` mencoba `CONFIRMED`, `USER` lain membatalkan milik orang lain, `MANAGER` lain mengubah destinasi bukan miliknya. | Seluruh percobaan ditolak dengan `statusCode: 403`. | Sesuai harapan. | PASS |
| TC-08 | FR-07, Edge Case 2 | Kirim ulasan saat `PENDING` & `CONFIRMED`, lalu setelah `COMPLETED`, lalu kirim ulasan ke-2 pada reservasi sama. | `PENDING`/`CONFIRMED` ditolak `400`, ulasan pertama `COMPLETED` tersimpan, ulasan ke-2 ditolak `409`. | Sesuai harapan. | PASS |
| TC-09 | FR-06, FR-08 | Buat 2 reservasi berurutan, cek urutan riwayat terbaru, selesaikan 1 + ulasan rating `4`, batalkan 1, lalu jalankan laporan. | Riwayat urut terbaru dulu; laporan mencatat `totalReservations=2`, `cancellationRate=50%`, `averageRating=4`. | Sesuai harapan. | PASS |
| TC-10 | NFR-01 | Jalankan kueri katalog destinasi beserta jadwal aktif dan ulasan menggunakan `performance.now()`. | Waktu eksekusi kueri `<= 2000 ms`. | Selesai jauh di bawah `2000 ms` (`10/10` suite selesai dalam 4.68s). | PASS |

### 5.3 Defect dan Perbaikan
| Defect | Penyebab | Perbaikan | Hasil Retest |
| :--- | :--- | :--- | :--- |
| DF-01: Rasio kontras warna teks `#78716C` (`4.12:1`) dan teks putih di atas `#FF6B00` (`2.68:1`) di bawah standar WCAG AA `4.5:1`. | Token awal PRD menghasilkan kontras rendah pada elemen teks kecil dan tombol oranye. | Warna muted ditingkatkan ke `#9A938C` (`6.16:1` pada `#141210`) dan teks CTA utama diubah ke `#0B0A09` (`6.93:1`). | PASS (terverifikasi `contrast-check.py`). |
| DF-02: Skrip E2E `verify-http.mjs` sempat gagal pada assertion teks `"Pilih Jadwal Kunjungan"`. | Setelah perombakan UI *glasscore*, judul legend pada `ReservationForm.tsx` diperbarui menjadi `"Pilih Sesi Kunjungan"`. | Memperbarui assertion pada `verify-http.mjs` agar sesuai label UI terkini dan menjalankan ulang skrip uji. | PASS (`ALL LIVE HTTP/SSR E2E CHECKS PASSED`). |

### 5.4 Matriks Keterlacakan (Traceability Matrix)
| Kebutuhan | Desain / Modul | Kasus Uji | Bukti | Status |
| :--- | :--- | :--- | :--- | :--- |
| FR-01 | `UC-01`, `src/lib/auth.ts`, `src/middleware.ts` | TC-01, TC-07 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-02 | `UC-02`, `src/app/page.tsx`, `src/app/destinations/[slug]/page.tsx` | TC-02 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-03 | `UC-03`, `UC-04`, `createReservationAtomic`, `ReservationForm.tsx` | TC-03, TC-04 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-04 | `UC-08`, `transitionReservationStatusAtomic`, `ManagerDashboardClient.tsx` | TC-05 | `vitest-output.txt` | PASS |
| FR-05 | `UC-05`, `UC-04`, `transitionReservationStatusAtomic`, `MyReservationsClient.tsx` | TC-06 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-06 | `UC-06`, `src/app/my-reservations/page.tsx` | TC-09 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| FR-07 | `UC-07`, `createReviewAtomic`, `MyReservationsClient.tsx` | TC-08 | `vitest-output.txt` | PASS |
| FR-08 | `UC-09`, `UC-10`, `src/lib/reports.ts`, `src/app/api/reports/route.ts` | TC-09 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| NFR-01 | `ARCH-01`, `prisma/schema.prisma` (`@@index`) | TC-10 | `vitest-output.txt` | PASS |
| NFR-02 | `ARCH-01`, `bcryptjs` + `jose` + `middleware.ts` | TC-01, TC-07 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| NFR-03 | `SEQ-01`, `$transaction` conditional decrement | TC-03, TC-04 | `vitest-output.txt`, `http-e2e-output.txt` | PASS |
| NFR-04 | `UI-01`, `globals.css`, responsive `@container` table | Inspeksi kode & `contrast-check.py` | `globals.css` | PASS (parsial tanpa klik Chrome otomatis) |

### 5.5 Evaluasi
Seluruh tujuan proyek dan kebutuhan fungsional (`FR-01` s.d. `FR-08`) serta integritas data/keamanan (`NFR-01` s.d. `NFR-03`) tercapai dan lulus uji otomatis. Keterbatasan pengujian klik browser otomatis di Chrome dicatat secara terbuka dan dimitigasi dengan verifikasi HTTP/SSR menyeluruh serta panduan demo manual di `http://localhost:3000`.

---

## BAB VI: Bukti Proses Rekayasa

### 6.1 Git dan Konfigurasi
Repositori Git telah diinisialisasi dan di-push ke GitHub (https://github.com/Pelolo-NVM/JelajahTarakan.git) dengan cabang `main`, cabang fitur `feat/ui-glasscore`, serta tag rilis `v1.0.0`. Konfigurasi proyek dikelola melalui `.gitignore` (mengabaikan `node_modules/`, `.next/`, `.env`, dan `prisma/dev.db`), `.env.example`, serta `package.json`. Log commit lengkap tersedia di `07_GIT_EVIDENCE/git-log-history.txt`.

### 6.2 Manajemen Risiko
Ringkasan 6 risiko utama (`R-01` s.d. `R-06`, termasuk *overbooking* konkuren, akses lintas peran, manipulasi status ilegal, ulasan fiktif, kebocoran sesi, dan kehilangan berkas SQLite) terdokumentasi lengkap pada `06_RISK_MAINTENANCE/RISK_AND_MAINTENANCE_PLAN.md`.

### 6.3 Pemeliharaan / Permintaan Perubahan
Dua permintaan perubahan telah dijalankan dan diuji regresi:
* **CR-01:** Penambahan logo vektor `BrandLogo` + favicon `icon.svg` dan perombakan antarmuka menjadi *minimalist glasscore* dengan penyesuaian kontras WCAG AA (`npm run build`, `npm test`, dan `verify-http.mjs` lulus).
* **CR-02:** Penyempurnaan verifikasi peran DB secara langsung pada `getSessionUser()` dan proteksi rewrite `403` pada `middleware.ts`.
Detail tabel CR tersedia di `06_RISK_MAINTENANCE/RISK_AND_MAINTENANCE_PLAN.md`.

### 6.4 Log Proses / Kontribusi
Ringkasan log kontribusi dan proses pengerjaan individu tersedia di `06_RISK_MAINTENANCE/RISK_AND_MAINTENANCE_PLAN.md` (Lampiran H).

---

## BAB VII: Penutup

### 7.1 Kesimpulan
Aplikasi **JelajahTarakan** berhasil menjawab permasalahan pengelolaan informasi dan reservasi wisata lokal Kota Tarakan dengan sistem terpusat berbasis kuota atomik, proteksi RBAC untuk 3 peran, mekanisme pembatalan yang memulihkan kuota, ulasan pasca-kunjungan, dan laporan rekapitulasi. Seluruh 10 kasus uji otomatis (`TC-01` s.d. `TC-10`), verifikasi HTTP/SSR, dan build produksi lulus tanpa galat.

### 7.2 Saran / Pengembangan Berikutnya
1. Mengintegrasikan *payment gateway* QRIS untuk verifikasi pembayaran otomatis.
2. Menambahkan ekspor laporan ke format PDF/CSV pada dasbor Pengelola dan Admin serta e-ticket ber-QR Code untuk pemindaian cepat di pintu masuk destinasi.

---

## Referensi & Pengakuan Penggunaan AI
* Next.js Official Documentation (App Router, Middleware, Route Handlers): https://nextjs.org/docs
* Prisma ORM Documentation (SQLite & Transactions): https://www.prisma.io/docs
* Tailwind CSS Documentation: https://tailwindcss.com/docs
* W3C Web Content Accessibility Guidelines (WCAG 2.2): https://www.w3.org/TR/WCAG22/
* **Pengakuan Penggunaan AI:** Dalam penyusunan proyek ini, alat bantu AI generatif (*Antigravity AI*) digunakan untuk membantu implementasi kode, perancangan skema dan kasus uji, serta penyusunan draf dokumentasi teknis. Seluruh kode sumber, skema basis data, hasil pengujian, dan artefak pengumpulan telah diperiksa, dijalankan, dan dipahami oleh mahasiswa penyusun.

---

## Lampiran Ringkas (A s.d. I)

* **Lampiran A (Project Charter):** Judul *Sistem Reservasi dan Informasi Wisata Lokal (JelajahTarakan)* | NPM `2440304020` | Akhiran `20` | Proyek Nomor `20` (Tema 4) | Masalah utama: pencatatan manual dan risiko *overbooking* | Tujuan & kriteria keberhasilan: `FR-01`..`FR-08`, `NFR-01`..`NFR-04`, 10/10 tes lulus.
* **Lampiran B s.d. D:** Lihat BAB II, BAB V, dan `02_REQUIREMENT/SRS_REQUIREMENTS_JELAJAH_TARAKAN.md`.
* **Lampiran E:** Lihat BAB V dan `05_TEST_EVIDENCE/TEST_EXECUTION_REPORT.md`.
* **Lampiran F, G, H:** Lihat `06_RISK_MAINTENANCE/RISK_AND_MAINTENANCE_PLAN.md`.
* **Lampiran I:** Lihat `09_REFLEKSI/REFLEKSI_INDIVIDU_FEBRYANO_PUTRA.md`.
