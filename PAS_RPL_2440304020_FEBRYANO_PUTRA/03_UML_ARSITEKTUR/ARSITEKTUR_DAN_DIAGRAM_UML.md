# Desain dan Arsitektur Sistem (UML) - JelajahTarakan

Dokumen ini memuat seluruh diagram UML wajib (Bagian 4.3 Buku Panduan PAS: Use Case Diagram, Activity Diagram, Sequence Diagram, Class Diagram / Data Model, dan Diagram Arsitektur) beserta keputusan desain utama.

---

## 1. Use Case Diagram (`UC-01` s.d. `UC-11`)

```mermaid
flowchart LR
    W["Wisatawan (USER)"]
    P["Pengelola Wisata (MANAGER)"]
    A["Administrator (ADMIN)"]

    subgraph JelajahTarakan ["Sistem JelajahTarakan"]
        UC1["UC-01: Lihat Katalog & Detail Destinasi"]
        UC2["UC-02: Daftar & Masuk Akun (RBAC)"]
        UC3["UC-03: Buat Reservasi & Validasi Kuota"]
        UC4["UC-04: Lihat Riwayat & Batalkan Reservasi"]
        UC5["UC-05: Tulis Ulasan & Rating (COMPLETED)"]
        UC6["UC-06: Kelola Jadwal & Kuota Destinasi"]
        UC7["UC-07: Verifikasi Status Reservasi"]
        UC8["UC-08: Lihat Laporan Rekap Destinasi"]
        UC9["UC-09: CRUD Master Destinasi"]
        UC10["UC-10: Kelola Peran Akun Pengguna"]
        UC11["UC-11: Lihat Laporan Global Lintas Destinasi"]
    end

    W --> UC1
    W --> UC2
    W --> UC3
    W --> UC4
    W --> UC5

    P --> UC1
    P --> UC2
    P --> UC6
    P --> UC7
    P --> UC8

    A --> UC2
    A --> UC9
    A --> UC10
    A --> UC11
```

---

## 2. Activity Diagram (Alur End-to-End Reservasi & Verifikasi)

```mermaid
flowchart TD
    Start(["Mulai"]) --> Browse["Wisatawan membuka Katalog & memilih Destinasi"]
    Browse --> SelectSlot["Pilih jadwal kunjungan & masukkan jumlah pengunjung"]
    SelectSlot --> CheckAuth{"Sudah login?"}
    CheckAuth -->|Belum| Login["Masuk / Daftar akun Wisatawan"]
    Login --> SelectSlot
    CheckAuth -->|Sudah| CheckQuota{"Jumlah <= Sisa Kuota?"}
    CheckQuota -->|Tidak| ErrQuota["Tampilkan error kuota tidak mencukupi (400)"]
    ErrQuota --> SelectSlot
    CheckQuota -->|Ya| CreateRes["Simpan Reservasi PENDING & kurangi kuota atomik"]
    CreateRes --> DecisionUser{"Dibatalkan sebelum selesai?"}
    DecisionUser -->|Ya| CancelRes["Ubah status CANCELLED & kembalikan kuota"]
    CancelRes --> Stop(["Selesai"])
    DecisionUser -->|Tidak| ManagerConfirm["Pengelola konfirmasi (CONFIRMED)"]
    ManagerConfirm --> ManagerComplete["Wisatawan hadir -> Pengelola tandai COMPLETED"]
    ManagerComplete --> WriteReview["Wisatawan mengisi 1 ulasan & rating (1-5)"]
    WriteReview --> Stop
```

---

## 3. Sequence Diagram

### 3.1 Sequence Diagram: Reservasi Atomik & Pencegahan Overbooking (`SEQ-01`)

```mermaid
sequenceDiagram
    actor W as Wisatawan
    participant UI as ReservationForm
    participant API as POST /api/reservations
    participant Rule as createReservationAtomic
    participant DB as SQLite via Prisma

    W->>UI: Pilih jadwal & isi jumlah pengunjung
    UI->>API: POST { scheduleId, visitorCount }
    API->>API: requireApiAuth() verifikasi cookie jt_session
    API->>Rule: createReservationAtomic(userId, scheduleId, visitorCount)
    Rule->>DB: BEGIN $transaction
    Rule->>DB: findUnique(Schedule + Destination)
    Rule->>DB: updateMany(where id & isActive & availableQuota >= visitorCount, decrement)
    alt Kuota tidak mencukupi (count == 0)
        Rule-->>API: Throw DomainError(400, "Kuota tidak mencukupi...")
        API-->>UI: 400 Bad Request
        UI-->>W: Tampilkan peringatan sisa kuota
    else Kuota mencukupi
        Rule->>DB: create Reservation(status=PENDING, bookingCode=JT-YYYY-XXXXXX)
        Rule->>DB: COMMIT $transaction
        Rule-->>API: Data reservasi baru
        API-->>UI: 201 Created + kode booking
        UI-->>W: Tampilkan kode booking & perbarui sisa kuota
    end
```

### 3.2 Sequence Diagram: Pembatalan & Pengembalian Kuota (`SEQ-02`)

```mermaid
sequenceDiagram
    actor Aktor as Wisatawan / Pengelola
    participant API as PATCH /api/reservations/[id]/status
    participant Rule as transitionReservationStatusAtomic
    participant DB as SQLite via Prisma

    Aktor->>API: PATCH { status: "CANCELLED", cancelReason }
    API->>Rule: Validasi peran & kepemilikan (RBAC)
    Rule->>DB: BEGIN $transaction
    Rule->>DB: Ambil reservasi & jadwal saat ini
    alt Status sudah COMPLETED atau CANCELLED
        Rule-->>API: Throw DomainError(400, "Transisi status tidak valid")
        API-->>Aktor: 400 Bad Request
    else Status PENDING atau CONFIRMED
        Rule->>DB: increment Schedule.availableQuota += visitorCount
        Rule->>DB: update Reservation(status=CANCELLED)
        Rule->>DB: COMMIT $transaction
        API-->>Aktor: 200 OK (kuota jadwal kembali)
    end
```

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

## 5. Class Diagram & Data Model (ERD)

### 5.1 Class Diagram Domain & Entitas

```mermaid
classDiagram
    class User {
        +String id
        +String name
        +String email
        +String passwordHash
        +Role role
        +DateTime createdAt
    }

    class Destination {
        +String id
        +String name
        +String slug
        +String location
        +String description
        +String facilities
        +Int ticketPrice
        +String imageUrl
        +String managerId
        +DateTime createdAt
    }

    class Schedule {
        +String id
        +String destinationId
        +DateTime visitDate
        +String timeSlot
        +Int maxQuota
        +Int availableQuota
        +Boolean isActive
    }

    class Reservation {
        +String id
        +String bookingCode
        +String userId
        +String scheduleId
        +Int visitorCount
        +Int totalPrice
        +ReservationStatus status
        +String cancelReason
        +DateTime createdAt
        +DateTime updatedAt
    }

    class Review {
        +String id
        +String reservationId
        +String userId
        +String destinationId
        +Int rating
        +String comment
        +DateTime createdAt
    }

    class ReservationRulesService {
        +createReservationAtomic(db, input)
        +transitionReservationStatusAtomic(db, input)
        +createReviewAtomic(db, input)
        +isValidStatusTransition(from, to)
    }

    User "1" --> "0..*" Destination : manages
    User "1" --> "0..*" Reservation : books
    User "1" --> "0..*" Review : writes
    Destination "1" --> "0..*" Schedule : offers
    Destination "1" --> "0..*" Review : receives
    Schedule "1" --> "0..*" Reservation : holds
    Reservation "1" --> "0..1" Review : has
    ReservationRulesService ..> Reservation : enforces rules
    ReservationRulesService ..> Schedule : updates quota
    ReservationRulesService ..> Review : validates COMPLETED
```

### 5.2 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Destination : "mengelola (managerId)"
    User ||--o{ Reservation : "membuat"
    User ||--o{ Review : "menulis"
    Destination ||--o{ Schedule : "memiliki"
    Destination ||--o{ Review : "menerima"
    Schedule ||--o{ Reservation : "dipesan pada"
    Reservation ||--o| Review : "memiliki maksimal 1"
```

---

## 6. Diagram Arsitektur (`ARCH-01`)

```mermaid
flowchart TD
    U["Browser Pengguna (Wisatawan / Pengelola / Admin)"] -->|"HTTP/HTTPS + Cookie jt_session"| MW["Next.js Middleware RBAC (src/middleware.ts)"]
    MW -->|"Validasi Peran"| APP["Next.js 15 App Router (SSR Pages & Client Components)"]
    APP -->|"API Request (JSON)"| API["API Route Handlers (/api/*)"]
    APP -->|"Server Read"| LIB["Domain & Report Services (src/lib/*)"]
    API -->|"Auth Guard"| AUTH["Auth Service (bcryptjs + jose JWT)"]
    API -->|"Atomic Transaction"| RULES["Reservation Rules (src/lib/reservation-rules.ts)"]
    API -->|"Aggregation"| REP["Report Service (src/lib/reports.ts)"]
    AUTH --> ORM["Prisma ORM (@prisma/client)"]
    RULES --> ORM
    REP --> ORM
    LIB --> ORM
    ORM --> DB[("SQLite Database (prisma/dev.db)")]
```

---

## 7. Keputusan Desain Utama

1. **Next.js App Router + Prisma + SQLite:** Dipilih sebagai arsitektur terpadu agar server SSR, API REST, dan basis data lokal berjalan dalam satu proyek tanpa membutuhkan server database terpisah saat demonstrasi PAS.
2. **Transaksi Atomik Kondisional (`availableQuota >= visitorCount`):** Alternatif pengecekan `if` biasa di aplikasi berisiko *race condition* jika dua permintaan masuk bersamaan; pembaruan bersyarat di dalam `prisma.$transaction` menjamin kuota tidak pernah bernilai negatif.
3. **RBAC Berlapis:** Pengamanan dilakukan di tiga titik sekaligus: `src/middleware.ts` untuk blokade rute URL (`/dashboard/*` mengembalikan `403`), `getSessionUser()` yang membaca ulang peran terkini dari database, dan `requireApiAuth()` pada setiap endpoint mutasi.
4. **Minimalist Glasscore dengan Standar Kontras WCAG AA:** Desain mempertahankan tema gelap hangat `#0B0A09` dengan panel kaca buram pada elemen kunci serta penyesuaian warna teks (`#B5AFA9`, `#9A938C`) dan teks gelap `#0B0A09` di tombol oranye `#FF6B00` agar tetap terbaca jelas.
