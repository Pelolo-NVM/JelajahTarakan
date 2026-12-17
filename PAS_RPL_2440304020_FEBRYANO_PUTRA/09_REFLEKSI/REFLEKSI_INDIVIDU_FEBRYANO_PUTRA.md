# Refleksi Individu Mahasiswa (`09_REFLEKSI`)

**Nama:** Febryano Putra  
**NPM:** `2440304020`  
**Proyek:** Sistem Reservasi dan Informasi Wisata Lokal (**JelajahTarakan**)  

---

1. **Kontribusi saya pada proyek adalah** merancang dan membangun aplikasi web full-stack JelajahTarakan secara menyeluruh sesuai Proyek Nomor 20 bertema Technopreneurship dan Usaha. Kontribusi tersebut mencakup perumusan kebutuhan fungsional dan nonfungsional, perancangan skema basis data lima entitas pada Prisma SQLite beserta data *seed* wisata lokal Tarakan, implementasi autentikasi dan pengendalian akses berbasis peran (RBAC), pengembangan transaksi reservasi atomik, pembangunan seluruh antarmuka pengguna dengan gaya *minimalist glasscore*, penyusunan sepuluh kasus uji otomatis beserta verifikasi HTTP/SSR, hingga penyusunan dokumentasi akhir dan materi presentasi.

2. **Bagian tersulit yang saya hadapi adalah** menjaga konsistensi kuota jadwal saat terjadi permintaan bersamaan sekaligus menegakkan pembatasan akses lintas peran pada setiap lapisan **karena** pengecekan kuota biasa yang terpisah dari perintah pembaruan rentan mengalami *race condition* dan menyisakan kuota negatif. Selain itu, mengatur pembatasan akses hanya pada tombol antarmuka tidak cukup kuat jika pengguna mengakses URL dasbor atau endpoint API secara langsung. Untuk mengatasinya, saya menerapkan pembaruan bersyarat `availableQuota >= visitorCount` di dalam transaksi database Prisma dan membangun proteksi berlapis pada middleware, Server Component, serta API route handler.

3. **Keputusan teknis paling penting yang saya ambil dan pahami adalah** memisahkan seluruh logika aturan bisnis inti, *state machine* status reservasi, dan agregasi laporan ke modul khusus di `src/lib/`, serta menggunakan Next.js App Router yang terhubung langsung dengan SQLite melalui Prisma ORM. Dengan pemisahan ini, aturan validasi yang sama dapat dijalankan oleh API produksi sekaligus diuji secara terisolasi menggunakan Vitest tanpa ketergantungan server basis data eksternal.

4. **Kesalahan atau perubahan penting selama pengerjaan adalah** ditemukannya dua hal saat pengujian, yaitu rasio kontras warna teks redup dan tombol oranye pada rancangan desain awal yang masih berada di bawah standar WCAG AA, serta tampilan katalog awal yang masih terlihat seperti grid kartu generik. Melalui *Change Request* pertama (`CR-01`), saya memperbaiki warna kontras agar aman dibaca, merancang logo vektor khusus JelajahTarakan, merombak tata letak menjadi editorial *minimalist glasscore*, lalu menyesuaikan skrip pengujian E2E agar sinkron dan lulus pengujian ulang.

5. **Hal utama yang saya pelajari adalah** pentingnya keterlacakan dalam rekayasa perangkat lunak, mulai dari perumusan masalah, kebutuhan yang dapat diuji, perancangan diagram UML, hingga bukti eksekusi pengujian nyata. Saya juga memahami bahwa alat bantu AI mempercepat penulisan kode dan dokumentasi, tetapi pemahaman pengembang terhadap alur data, kasus batas, serta integritas bukti uji tetap menjadi penentu kualitas sistem.

6. **Jika proyek dilanjutkan, saya akan memperbaiki** pencatatan riwayat Git sejak komit pertama agar proses evolusi kode terekam lebih kronologis, menambahkan pengujian klik antarmuka otomatis di browser menggunakan Playwright, serta mengintegrasikan pembayaran digital QRIS dan tiket elektronik ber-QR Code untuk mempercepat proses verifikasi kunjungan di pintu masuk destinasi.
