# Bukti & Ringkasan Repositori Git (`07_GIT_EVIDENCE`)

**URL Repositori Remote:** https://github.com/Pelolo-NVM/JelajahTarakan.git

Repositori Git lokal telah diinisialisasi di root proyek (`JelajahTarakan/.git`) dan sudah di-push ke GitHub dengan cabang utama `main`, cabang fitur `feat/ui-glasscore` (di-*merge* ke `main`), serta penanda versi rilis `v1.0.0`.

---

## Ringkasan Commit Utama

* `b695ba9`: `chore: initialize nextjs typescript project and documentation`
* `d1e30d3`: `feat(db): add prisma sqlite schema, seed data, and tarakan destination images`
* `b9be685`: `feat(api): implement jwt auth, rbac middleware, atomic reservations, and reports`
* `93801ba` (`feat/ui-glasscore`): `feat(ui): build glasscore catalog, booking flow, brand logo, and role dashboards`
* `4e206d3`: `merge: integrate glasscore ui and role dashboards into main`
* `4c6d0e8`: `test: add 10 automated business rule tests and http e2e verification`
* `9f0aa06`: `docs(pas): add complete PAS 2026 submission artifacts and templates`

Log lengkap beserta statistik perubahan berkas tersimpan pada:
* `git-log-history.txt` (`git log --stat --decorate`)
* `git-graph-summary.txt` (`git log --oneline --graph --all --decorate`)

---

## Langkah Opsional Jika Mengunggah ke GitHub

```powershell
git remote add origin https://github.com/<username>/JelajahTarakan.git
git push -u origin main feat/ui-glasscore --tags
```
