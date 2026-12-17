# PAS RPL 2026: JelajahTarakan (Sistem Reservasi dan Informasi Wisata Lokal)

**Mata Kuliah:** Rekayasa Perangkat Lunak (`26TJ453025` / 3 SKS / Semester 5)  
**Program Studi:** Sarjana Teknik Komputer, Fakultas Teknik, Universitas Borneo Tarakan  
**Dosen Pengampu:** Kharis Hudaiby Hanif, S.Pd., M.Kom.  
**Mahasiswa:** Febryano Putra  
**NPM:** `2440304020` (Dua digit terakhir `D = 20` -> `((20 - 1) mod 20) + 1 = 20`)  
**Proyek:** Nomor 20 (Tema 4: Technopreneurship dan Usaha: *Sistem Reservasi dan Informasi Wisata Lokal*)  

---

## Struktur Folder Pengumpulan

* `01_LAPORAN/`: Laporan lengkap PAS sesuai template resmi Bab I sampai Bab VII beserta Lampiran A sampai I.
* `02_REQUIREMENT/`: Tabel Pemangku Kepentingan, Spesifikasi Kebutuhan Fungsional (`FR-01` s.d. `FR-08`) & Nonfungsional (`NFR-01` s.d. `NFR-04`), Matriks Keterlacakan (*Traceability Matrix*), dan salinan PRD.
* `03_UML_ARSITEKTUR/`: Use Case Diagram, Activity Diagram, Sequence Diagram, Class Diagram / Data Model (ERD), dan Diagram Arsitektur beserta keputusan desain.
* `04_PRODUK_SOURCE/`: Arsip kode sumber bersih (`JelajahTarakan-source-clean.zip`) dan panduan instalasi serta akun demo.
* `05_TEST_EVIDENCE/`: Script pengujian otomatis (`business-rules.test.ts` dengan 10 kasus uji, `verify-http.mjs`), tabel Test Case (`TC-01` s.d. `TC-10`), laporan defect & perbaikan, serta log eksekusi aktual.
* `06_RISK_MAINTENANCE/`: Daftar Risiko (*Risk Register*), Permintaan Perubahan (*Change Request* `CR-01` & `CR-02`), Log Kontribusi, dan rencana pemeliharaan.
* `07_GIT_EVIDENCE/`: Panduan & catatan status Git untuk inisialisasi repositori serta ekspor bukti riwayat commit.
* `08_PRESENTASI/`: Materi presentasi 6 bagian sesuai struktur resmi panduan PAS beserta daftar persiapan klarifikasi/tanya jawab.
* `09_REFLEKSI/`: Refleksi individu (300 sampai 500 kata) sesuai 6 poin Lampiran I.

---

## Cara Menjalankan Produk Secara Cepat

1. Ekstrak `04_PRODUK_SOURCE/JelajahTarakan-source-clean.zip` (atau gunakan root proyek).
2. Salin `.env.example` menjadi `.env`.
3. Jalankan `npm install`, lalu `npm run db:setup` untuk membuat database SQLite dan mengisi data demo.
4. Jalankan `npm run dev` (atau `npm run build` lalu `npm run start`), kemudian buka `http://localhost:3000`.
5. Akun demo (`Password123!`): `admin@jelajahtarakan.id`, `pengelola@jelajahtarakan.id`, `wisatawan@jelajahtarakan.id`.

---

## Daftar Cek Sebelum Mengumpulkan (Bagian 10.2 Panduan PAS)

* [x] Judul dan ruang lingkup final (Proyek 20, Tema 4, NPM akhiran `20`).
* [x] Pemangku kepentingan dan kebutuhan (*requirement*) sinkron (`ST-01`..`ST-03`, `FR-01`..`FR-08`, `NFR-01`..`NFR-04`).
* [x] Diagram sesuai produk (Use Case, Activity, Sequence, Class/ERD, Architecture).
* [x] Produk dapat dibuka/dijalankan (`npm run build` & `npm run start` terverifikasi).
* [x] Fungsi inti dapat didemonstrasikan (katalog, reservasi kuota, *overbooking* error, pembatalan, ulasan, dasbor pengelola & admin).
* [x] Minimal 8 kasus uji (*test case*) tersedia (`10` kasus uji `TC-01`..`TC-10` lulus `10/10`).
* [x] Matriks keterlacakan (*Traceability Matrix*) lengkap.
* [ ] Riwayat Git dapat diperiksa *(ikuti panduan pada `07_GIT_EVIDENCE/README_GIT_WORKFLOW.md` untuk menjalankan `git init`, commit, dan ekspor `git-log-history.txt` sebelum mengunggah ke Drive)*.
* [x] Minimal 3 risiko dan 1 Permintaan Perubahan (CR) tersedia (`6` risiko `R-01`..`R-06` dan `2` CR `CR-01`..`CR-02`).
* [x] Laporan dan referensi rapi sesuai template Bab I sampai VII + Lampiran A sampai I.
* [x] Presentasi/demonstrasi sudah disiapkan alurnya (`08_PRESENTASI/`).
* [x] Semua tautan dan berkas lokal dalam paket pengumpulan sudah diperiksa.
* [x] Mahasiswa siap menjelaskan setiap artefak, keputusan arsitektur, dan penggunaan alat bantu AI secara transparan.
