# Desain dan Arsitektur Sistem (UML) - JelajahTarakan

Dokumen ini memuat seluruh diagram UML resmi untuk aplikasi **JelajahTarakan** (aset visual resolusi tinggi pada folder `./images/` dilengkapi representasi teks Mermaid dan penjelasan keputusan desain).

---

## 1. Use Case Diagram (`UC-01` s.d. `UC-10`)

![Use Case Diagram JelajahTarakan](./images/01-use-case-diagram.jpg)

Pemetaan aktor dan use case:
* **Wisatawan:** `UC-01` (Login & Autentikasi RBAC), `UC-02` (Lihat Info Destinasi & Jadwal), `UC-03` (Buat Reservasi Tiket, `<<include>>` `UC-04`), `UC-05` (Batalkan Reservasi, `<<include>>` `UC-04`), `UC-06` (Lihat Status & Riwayat Kunjungan), dan `UC-07` (Kirim Ulasan & Rating, `<<extend>>` `UC-06`).
* **Pengelola Wisata:** `UC-01`, `UC-05`, `UC-08` (Verifikasi & Ubah Status Reservasi), `UC-09` (Lihat Laporan & Rekap Kunjungan), serta pengelolaan jadwal/kuota (`UC-10`).
* **Administrator:** `UC-01`, `UC-09` (Laporan Global), dan `UC-10` (Kelola Destinasi, Jadwal Kuota & Akun).

---

## 2. Activity Diagram (Alur Pemesanan hingga Ulasan)

![Activity Diagram JelajahTarakan](./images/02-activity-diagram.jpg)

Alur aktivitas menggambarkan siklus lengkap mulai dari login wisatawan, pemilihan destinasi/jadwal/jumlah tiket, percabangan validasi kuota (`Jumlah > 0` dan `Jumlah <= Sisa Kuota`), penyimpanan reservasi atomik (`Menunggu Konfirmasi`), opsi pembatalan yang mengembalikan sisa kuota, verifikasi kedatangan oleh pengelola (`Dikonfirmasi` -> `Selesai`), hingga pembukaan fitur ulasan dan pembaruan rata-rata rating pada laporan rekap.

---

## 3. Sequence Diagram (Reservasi Atomik, Verifikasi Status & Ulasan)

![Sequence Diagram JelajahTarakan](./images/03-sequence-diagram.jpg)

Sequence diagram merinci urutan interaksi antara **Wisatawan**, **Web UI (Glass)**, **Controller & RBAC**, **Quota & Reservation Service**, **Relational DB**, dan **Pengelola Wisata**:
1. Pembuatan reservasi melalui `POST /api/reservations` dengan blok transaksi atomik (`availableQuota >= visitorCount`) dan penanganan cabang error `400` jika kuota tidak mencukupi.
2. Pembaruan status oleh Pengelola Wisata melalui `PATCH /api/reservations/[id]/status` (`CONFIRMED` -> `COMPLETED`).
3. Pengiriman ulasan melalui `POST /api/reviews` dengan validasi kepemilikan dan penolakan apabila status reservasi belum selesai (`COMPLETED`).

---

## 4. State Machine Diagram Status Reservasi

```mermaid
stateDiagram-v2
    [*] --> PENDING : Reservasi dibuat (kuota berkurang)
    PENDING --> CONFIRMED : Pengelola mengonfirmasi
    PENDING --> CANCELLED : Dibatalkan (kuota dikembalikan)
    CONFIRMED --> COMPLETED : Pengelola menandai selesai
    CONFIRMED --> CANCELLED : Dibatalkan (kuota dikembalikan)
    COMPLETED --> [*] : Final (berhak 1 ulasan)
    CANCELLED --> [*] : Final (tidak bisa diaktifkan ulang)
```

---

## 5. Class Diagram / Data Model (`User`, `Destination`, `Schedule`, `Reservation`, `Review`)

![Class Diagram JelajahTarakan](./images/04-class-diagram.jpg)

Kelima entitas inti pada diagram kelas di atas diimplementasikan pada `prisma/schema.prisma`:
* `User` (1) membuat `0..*` `Reservation`, menulis `0..*` `Review`, dan mengelola `0..*` `Destination`.
* `Destination` (1) memiliki `0..*` `Schedule` dan menerima `0..*` `Review`.
* `Schedule` (1) menampung `0..*` `Reservation` dengan pengurangan dan pemulihan kuota atomik.
* `Reservation` (1) menghasilkan maksimal `0..1` `Review` hanya apabila statusnya `COMPLETED`.

---

## 6. Diagram Arsitektur (`ARCH-01`)

![Diagram Arsitektur JelajahTarakan](./images/05-architecture-diagram.jpg)

Aplikasi disusun dalam empat lapisan arsitektur:
1. **Client / Presentation Layer (Browser - Minimalist Glass UI):** Antarmuka Wisatawan, Dashboard Pengelola, dan Panel Administrator berbasis Next.js App Router & Tailwind CSS.
2. **Application Layer (Web Server / Controller):** `src/middleware.ts` untuk validasi sesi & hak akses RBAC 3 peran (mengembalikan `403` untuk akses tidak sah) serta Route Controllers & Input Validator (`/api/*`).
3. **Business Logic Layer (Core Services):** `Destination & Schedule`, `Quota & Reservation Service` (`src/lib/reservation-rules.ts`), `Review Guard Service`, dan `Recap & Report Service` (`src/lib/reports.ts`).
4. **Data Layer (Relational Database - SQLite):** `prisma/dev.db` diakses melalui Prisma ORM dengan lima tabel utama (`users`/`User`, `destinations`/`Destination`, `schedules`/`Schedule`, `reservations`/`Reservation`, `reviews`/`Review`).

---

## 7. Keputusan Desain Utama

1. **Next.js App Router + Prisma + SQLite:** Dipilih sebagai arsitektur terpadu agar server SSR, API REST, dan basis data lokal berjalan dalam satu proyek tanpa membutuhkan server database terpisah saat demonstrasi PAS.
2. **Transaksi Atomik Kondisional (`availableQuota >= visitorCount`):** Menjamin pengurangan kuota tidak pernah bernilai negatif saat dua permintaan masuk bersamaan.
3. **RBAC Berlapis:** Pengamanan diterapkan di `src/middleware.ts`, `getSessionUser()` (sinkronisasi peran terbaru dari database), dan `requireApiAuth()` pada setiap endpoint mutasi.
4. **Minimalist Glasscore dengan Standar Kontras WCAG AA:** Tema gelap hangat `#0B0A09` dengan panel kaca buram pada elemen kunci serta penyesuaian warna teks (`#B5AFA9`, `#9A938C`) dan teks gelap `#0B0A09` di tombol CTA oranye `#FF6B00`.
