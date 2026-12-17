# Product Requirements Document (PRD) & Design System

**Nama Aplikasi:** JelajahTarakan (Sistem Reservasi dan Informasi Wisata Lokal)\
**Mata Kuliah:** Penilaian Akhir Semester (PAS) Rekayasa Perangkat Lunak 2026\
**Identitas:** Febryano Putra — NPM `2440304020` (Proyek 20 — Tema 4: Technopreneurship dan Usaha)\
**Target Eksekusi:** Antigravity AI (Full-Stack Web Application)

---

## 1. Ringkasan Produk & Ruang Lingkup

### 1.1 Latar Belakang & Tujuan

Informasi kunjungan, jadwal operasional, ketersediaan kuota, dan reservasi destinasi wisata lokal sering kali masih tersebar di media sosial atau pencatatan manual. **JelajahTarakan** dibangun sebagai platform web terpusat untuk mengelola informasi destinasi, reservasi berbasis kuota jadwal, verifikasi kunjungan, hingga rekapitulasi laporan dan ulasan wisatawan secara transparan.

### 1.2 Ruang Lingkup

* **In-Scope (Wajib Dibangun):**
  1. Katalog informasi destinasi wisata lokal beserta jadwal kunjungan dan sisa kuota.
  2. Autentikasi dan otorisasi berbasis peran (RBAC) untuk 3 peran: **Wisatawan**, **Pengelola Wisata**, dan **Administrator**.
  3. Pembuatan reservasi tiket kunjungan dengan validasi kuota otomatis.
  4. Pengelolaan status reservasi (*Menunggu Konfirmasi*, *Dikonfirmasi*, *Selesai*, *Dibatalkan*) dan mekanisme pembatalan.
  5. Riwayat kunjungan wisatawan dan fitur pemberian ulasan/rating (khusus kunjungan selesai).
  6. Dashboard laporan/rekapitulasi kunjungan, tingkat pembatalan, dan rata-rata rating per destinasi.
  7. Penanganan kondisi gagal/error (*overbooking*, akses tidak sah, pembatalan tidak valid).
* **Out-of-Scope (Di Luar Lingkup PAS):**
  * Integrasi *payment gateway* pihak ketiga (status pembayaran/konfirmasi disimulasikan langsung oleh Pengelola).
  * Aplikasi *mobile native* (Android/iOS).

---

## 2. Peran Pengguna & Hak Akses (RBAC)

1. **Wisatawan (`USER`)**
   * Melihat daftar destinasi, detail informasi, jadwal, sisa kuota, dan ulasan.
   * Melakukan reservasi pada jadwal yang kuotanya masih tersedia.
   * Melihat status reservasi, membatalkan reservasi (jika belum selesai/lewat tanggal), melihat riwayat kunjungan, dan menulis ulasan untuk kunjungan berstatus `COMPLETED`.
2. **Pengelola Wisata (`MANAGER`)**
   * Mengelola jadwal dan kuota pada destinasi yang menjadi tanggung jawabnya.
   * Melihat daftar reservasi masuk, mengonfirmasi (`CONFIRMED`), menandai selesai (`COMPLETED`), atau membatalkan (`CANCELLED`) reservasi.
   * Melihat laporan/rekap kunjungan dan ulasan pada destinasinya.
3. **Administrator (`ADMIN`)**
   * Mengelola data master destinasi wisata (CRUD destinasi).
   * Mengelola akun pengguna dan peran (*role*).
   * Mengakses seluruh laporan/rekap lintas destinasi.

---

## 3. Kebutuhan Fungsional (Functional Requirements)

| ID | Fitur | Deskripsi Kebutuhan | Kriteria Penerimaan (Acceptance Criteria) |
| :--- | :--- | :--- | :--- |
| **FR-01** | Autentikasi & RBAC | Sistem menyediakan login, registrasi wisatawan, dan pembatasan akses per peran. | Pengguna hanya dapat mengakses halaman/API sesuai perannya; akses ilegal mengembalikan `403 Forbidden`. |
| **FR-02** | Informasi Destinasi & Jadwal | Wisatawan dapat melihat katalog destinasi, detail fasilitas, harga tiket, jadwal, dan sisa kuota. | Daftar destinasi dan sisa kuota jadwal tampil akurat sesuai data database. |
| **FR-03** | Reservasi & Validasi Kuota | Wisatawan dapat membuat reservasi dengan memilih jadwal dan jumlah pengunjung. | Jika `jumlah <= sisa_kuota`, reservasi tersimpan (`PENDING`), kode booking terbit, dan kuota berkurang otomatis. Jika melebihi kuota, sistem menolak dengan pesan error jelas. |
| **FR-04** | Manajemen Status Reservasi | Pengelola dapat mengubah status reservasi sesuai alur yang valid. | Transisi status berjalan tertib: `PENDING` -> `CONFIRMED` -> `COMPLETED` (atau `CANCELLED`). |
| **FR-05** | Pembatalan Reservasi | Wisatawan/Pengelola dapat membatalkan reservasi yang belum berstatus `COMPLETED`. | Status berubah menjadi `CANCELLED` dan kuota jadwal otomatis dikembalikan sesuai jumlah tiket yang dibatalkan. |
| **FR-06** | Riwayat Kunjungan | Wisatawan dapat melihat daftar reservasi aktif maupun riwayat kunjungan sebelumnya. | Seluruh transaksi milik wisatawan tampil terurut dari yang terbaru beserta kode booking dan statusnya. |
| **FR-07** | Ulasan & Rating | Wisatawan dapat memberi rating (1–5) dan komentar setelah kunjungan selesai. | Form ulasan hanya aktif untuk reservasi berstatus `COMPLETED` dan maksimal 1 ulasan per reservasi. |
| **FR-08** | Laporan & Rekapitulasi | Pengelola dan Admin dapat melihat ringkasan data kunjungan. | Menampilkan total reservasi, total pengunjung, jumlah pembatalan, dan rata-rata rating per destinasi (dapat difilter per periode/destinasi). |

---

## 4. Kebutuhan Nonfungsional (Non-Functional Requirements)

| ID | Kategori | Spesifikasi Target |
| :--- | :--- | :--- |
| **NFR-01** | Performance | Halaman katalog destinasi dan proses pengecekan kuota merespons dalam waktu `<= 2 detik` pada lingkungan uji lokal. |
| **NFR-02** | Security | Password tersimpan dalam bentuk hash (bcrypt/argon2), sesi menggunakan token/cookie aman, dan seluruh endpoint mutasi dilindungi middleware RBAC. |
| **NFR-03** | Data Integrity | Pengurangan dan pengembalian kuota jadwal dilakukan dalam satu transaksi database (*atomic transaction*) untuk mencegah kuota bernilai negatif (*overbooking*). |
| **NFR-04** | Usability | Antarmuka responsif (*desktop* dan *mobile*), alur reservasi maksimal 3 langkah dari halaman destinasi, serta pesan validasi error mudah dipahami pengguna. |

---

## 5. Aturan Bisnis, State Machine & Edge Cases

### 5.1 Alur Status Reservasi (State Machine)

* `PENDING` $\rightarrow$ `CONFIRMED` (oleh Pengelola)
* `CONFIRMED` $\rightarrow$ `COMPLETED` (oleh Pengelola saat wisatawan hadir/selesai berkunjung)
* `PENDING` atau `CONFIRMED` $\rightarrow$ `CANCELLED` (oleh Wisatawan atau Pengelola $\rightarrow$ **kuota dikembalikan**)
* **Invalid Transition (Harus Ditolak):**
  * `COMPLETED` $\rightarrow$ `CANCELLED` (kunjungan yang sudah selesai tidak bisa dibatalkan).
  * `CANCELLED` $\rightarrow$ `CONFIRMED` (reservasi batal tidak bisa diaktifkan kembali).

### 5.2 Kondisi Gagal / Edge Cases yang Wajib Ditangani

1. **Overbooking / Kuota Tidak Cukup:** Input jumlah tiket `> sisa_kuota` atau `<= 0` harus ditolak di sisi klien dan server dengan pesan error spesifik.
2. **Ulasan Fiktif:** Percobaan mengirim ulasan pada reservasi berstatus `PENDING`, `CONFIRMED`, atau `CANCELLED` harus ditolak oleh backend (`400 Bad Request`).
3. **Akses Lintas Peran:** Wisatawan yang mencoba mengakses route `/dashboard/manager` atau `/dashboard/admin` langsung via URL diarahkan keluar atau ditolak (`403 Forbidden`).

---

## 6. Model Data (Database Schema)

Rekomendasi *stack* agar cepat dibangun dan mudah didemokan: **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma ORM + SQLite** (sehingga tidak butuh setup server database eksternal saat demo).

* **`User`**: `id`, `name`, `email` (unique), `passwordHash`, `role` (`USER` | `MANAGER` | `ADMIN`), `createdAt`
* **`Destination`**: `id`, `name`, `slug`, `location`, `description`, `ticketPrice`, `imageUrl`, `managerId` (FK ke `User`), `createdAt`
* **`Schedule`**: `id`, `destinationId` (FK), `visitDate`, `timeSlot` (misal: `"08:00 - 12:00"`), `maxQuota`, `availableQuota`, `isActive`
* **`Reservation`**: `id`, `bookingCode` (unique, misal `JT-2026-0001`), `userId` (FK), `scheduleId` (FK), `visitorCount`, `totalPrice`, `status` (`PENDING` | `CONFIRMED` | `COMPLETED` | `CANCELLED`), `cancelReason` (nullable), `createdAt`, `updatedAt`
* **`Review`**: `id`, `reservationId` (unique FK), `userId` (FK), `destinationId` (FK), `rating` (1–5), `comment`, `createdAt`

---

## 7. Design System — Minimalist Glassmorphism + Warm Neon

### 7.1 Filosofi Visual

Menggabungkan tata letak **minimalis modern** dengan permukaan **glassmorphism** (efek kaca buram transparan) di atas kanvas gelap hangat (*Deep Obsidian / Warm Charcoal*). Aksen **Warm Neon Orange** digunakan secara terukur sebagai *focal point* (tombol utama, indikator aktif, dan pendaran cahaya halus) agar tampilan terlihat elegan, futuristik, dan tidak melelahkan mata.

### 7.2 Palet Warna (Color Tokens)

* **Background Canvas (Warm Dark):**
  * Base Canvas: `#0B0A09` (Obsidian Warm Black)
  * Ambient Mesh Glow (Background Orbs): Radial gradient halus `#FF6B00` (opacity 12%) dan `#F59E0B` (opacity 8%) di sudut kanvas agar efek kaca terlihat nyata.
* **Glass Surfaces:**
  * Primary Glass Card: `rgba(24, 22, 20, 0.55)` dengan `backdrop-filter: blur(16px)`
  * Elevated Glass / Modal: `rgba(34, 30, 27, 0.72)` dengan `backdrop-filter: blur(24px)`
  * Glass Border: `1px solid rgba(255, 255, 255, 0.08)` (saat hover: `rgba(255, 122, 24, 0.35)`)
* **Warm Neon Accents:**
  * Primary Neon Orange: `#FF6B00`
  * Warm Amber Glow: `#FF9E2C`
  * Soft Coral / Sunset Accent: `#FF4D2D`
  * Primary Button Gradient: `linear-gradient(135deg, #FF6B00 0%, #FF9E2C 100%)`
  * Neon Glow Shadow: `0 0 20px rgba(255, 107, 0, 0.35)`
* **Typography Colors:**
  * Primary Text: `#FAF7F5` (Warm White)
  * Secondary Text: `#A8A29E` (Warm Stone)
  * Muted Text: `#78716C`
* **Semantic Status Colors (Neon-Tinted Glass Pills):**
  * `PENDING`: Amber (`#F59E0B`, bg `rgba(245, 158, 11, 0.15)`)
  * `CONFIRMED`: Sky/Cyan (`#38BDF8`, bg `rgba(56, 189, 248, 0.15)`)
  * `COMPLETED`: Emerald (`#34D399`, bg `rgba(52, 211, 153, 0.15)`)
  * `CANCELLED` / Error: Rose Red (`#FB7185`, bg `rgba(251, 113, 133, 0.15)`)

### 7.3 Tipografi

* **Font Family:** `Plus Jakarta Sans` (Heading & UI) + `JetBrains Mono` (khusus untuk `bookingCode`, kuota angka, dan ID).
* **Skala:**
  * Hero Title: `40px–48px`, Bold (`700`), tracking `-0.02em`
  * Section Title: `24px–28px`, SemiBold (`600`)
  * Body Text: `14px–16px`, Regular (`400`), line-height `1.6`

### 7.4 Spesifikasi Komponen UI

* **Navbar:** *Floating glass pill* di bagian atas (`sticky top-4`), transparan dengan `backdrop-blur-xl`, border tipis `white/10`.
* **Destination Card:** Sudut membulat `rounded-2xl`, gambar destinasi dengan *overlay gradient* gelap di bawah, badge kuota kaca di pojok kanan atas, dan efek *hover* border neon oranye halus.
* **Primary CTA Button:** Gradien oranye hangat + *soft neon glow* saat *hover* (`transition-all duration-200`).
* **Input & Form:** Latar `rgba(255, 255, 255, 0.04)`, border `white/10`, saat *focus* berubah menjadi ring neon `#FF6B00`.
* **Tabel Dashboard:** Minimalis tanpa garis vertikal, hanya pemisah baris halus `white/5`, dengan *status badge* berbentuk pil transparan.

---

## 8. Struktur Halaman (Sitemap)

1. **`/` (Landing & Katalog Destinasi):** Hero minimalis dengan *ambient warm glow*, pencarian/filter destinasi, dan grid kartu destinasi wisata lokal.
2. **`/destinations/[slug]` (Detail Destinasi & Form Reservasi):** Informasi lengkap, daftar jadwal + sisa kuota *real-time*, form reservasi instan, dan daftar ulasan wisatawan.
3. **`/login` & `/register`:** Halaman autentikasi bergaya *centered glass card*.
4. **`/my-reservations` (Wisatawan):** Daftar reservasi aktif, tombol batalkan (dengan konfirmasi), riwayat kunjungan, dan modal tulis ulasan untuk status `COMPLETED`.
5. **`/dashboard/manager` (Pengelola Wisata):** Manajemen jadwal & kuota, tabel verifikasi reservasi (`Konfirmasi`, `Selesai`, `Batalkan`), serta ringkasan rekap destinasi.
6. **`/dashboard/admin` (Administrator):** CRUD master destinasi, manajemen peran pengguna, dan dashboard rekapitulasi global seluruh destinasi.

---

## 9. Instruksi Seed Data & Kesiapan Pengujian (Untuk Antigravity AI)

Saat membangun proyek, sertakan skrip `seed` otomatis berisi data contoh realistis (tanpa data pribadi sensitif):

* **3 Akun Demo:**
  * Admin: `admin@jelajahtarakan.id` / `Password123!`
  * Pengelola: `pengelola@jelajahtarakan.id` / `Password123!`
  * Wisatawan: `wisatawan@jelajahtarakan.id` / `Password123!`
* **3 Destinasi Wisata Lokal Tarakan:**
  1. **Kawasan Konservasi Mangrove & Bekantan (KKMB)** — Harga Rp15.000
  2. **Pantai Amal Tarakan** — Harga Rp10.000
  3. **Museum Sejarah Tarakan (Bunker Jepang)** — Harga Rp10.000
* **Jadwal & Kuota Contoh:** Minimal 2 slot jadwal per destinasi (termasuk 1 slot dengan sisa kuota kecil, misal `2`, untuk memudahkan demo *edge case overbooking*).
* **Kesiapan Testing PAS:** Pastikan seluruh validasi aturan bisnis (kuota, transisi status, RBAC, ulasan) dapat diuji baik secara manual lewat UI maupun otomatis lewat *unit/integration test* untuk mengisi folder `05_TEST_EVIDENCE/`.