# Bukti & Panduan Repositori Git (`07_GIT_EVIDENCE`)

**Catatan Status Jujur (Sesuai Bagian 4.5 & Bagian 9 Buku Panduan PAS):**  
Saat paket dokumentasi ini disusun, direktori kerja proyek belum diinisialisasi sebagai repositori Git (`.git` belum dibuat). Agar memenuhi syarat pengumpulan `07_GIT_EVIDENCE` (README, riwayat commit yang wajar, pesan commit yang jelas, dan tautan/log repositori), jalankan langkah berikut sebelum mengunggah folder ke Google Drive.

---

## 1. Perintah Inisialisasi & Commit Bertahap (PowerShell)

Jalankan di direktori root proyek `D:\CoolYeah\Semester5\RekayasaPerangaktLunak\PAS\JelajahTarakan`:

```powershell
git init -b main

git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts .gitignore .env.example prd-design-system---jelajahtarakan-pas-rpl.md
git commit -m "chore: setup nextjs typescript tailwind and project configuration"

git add prisma/ public/
git commit -m "feat(db): add prisma sqlite schema, seed script, and tarakan assets"

git add src/lib/ src/middleware.ts src/app/api/
git commit -m "feat(api): implement jwt auth, rbac middleware, atomic booking, and reports api"

git add src/app/ src/components/
git commit -m "feat(ui): build glasscore catalog, booking flow, brand logo, and role dashboards"

git add 05_TEST_EVIDENCE/
git commit -m "test: add 10 automated test cases and http e2e verification"
```

## 2. Ekspor Bukti Log & Tag Versi Final ke Folder Pengumpulan

```powershell
git tag v1.0.0
git log --stat --decorate > .\PAS_RPL_2440304020_FEBRYANO_PUTRA\07_GIT_EVIDENCE\git-log-history.txt
git log --oneline --graph --all --decorate > .\PAS_RPL_2440304020_FEBRYANO_PUTRA\07_GIT_EVIDENCE\git-graph-summary.txt
```

## 3. Unggah ke GitHub (Opsional jika melampirkan tautan repositori)

```powershell
git remote add origin https://github.com/<username>/JelajahTarakan.git
git push -u origin main --tags
```
Setelah selesai, cantumkan URL repositori pada file log atau tangkapan layar halaman commit GitHub ke dalam folder `07_GIT_EVIDENCE` ini, lalu perbarui kolom `Artefak/Commit Git` pada Lampiran H.
