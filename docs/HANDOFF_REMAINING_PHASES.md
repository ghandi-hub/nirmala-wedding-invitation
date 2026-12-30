# Handoff Implementasi — Tahapan Tersisa

Dokumen ini adalah instruksi kerja untuk agent berikutnya. Baca `AGENTS.md`, `README.md`, `TASKS.md`, seluruh dokumen `docs/`, dan cek `git status` sebelum mengubah kode.

## Kondisi saat ini

- Stack wajib: SvelteKit, Svelte, TypeScript strict, PostgreSQL, Drizzle, pnpm, adapter-node.
- MinIO/AIStor lokal telah tersedia di `127.0.0.1:9000`; konfigurasi dibaca dari `.env` dan tidak boleh dicommit.
- Phase 0–3 selesai.
- Phase 4 sedang berjalan.
- Dashboard auth, invitation list/editor dasar, MinIO media upload, dan guest list dasar sudah tersedia.
- Commit relevan terakhir: `58dacb7`.
- Jangan menghapus atau mereset perubahan user.

## Aturan umum

1. Gunakan bahasa Indonesia untuk laporan dan UI publik; gunakan bahasa Inggris untuk kode dan schema.
2. Jangan mengganti stack, menambah SaaS berbayar, atau membuat service terpisah.
3. Semua data customer harus dibatasi workspace dan invitation di server.
4. Jangan mencetak secret, token mentah, password, atau data tamu ke log/repository.
5. Gunakan form actions SvelteKit untuk mutasi first-party.
6. Jalankan quality gate yang relevan sebelum commit.
7. Update `TASKS.md` dan dokumentasi setelah setiap batch yang selesai.

## Urutan pekerjaan

### Batch 1 — Guest management selesai

File area: `src/routes/(dashboard)/dashboard/guests`, `$lib/server/services/guests.ts`, tests.

- Bentuk URL personal lengkap: `/invitation/[slug]?guest=<opaque-token>`.
- Jangan menampilkan token hash; token mentah hanya boleh ditampilkan sekali setelah generate.
- Tambahkan tombol copy link dengan fallback yang accessible.
- Tambahkan revoke token server-side.
- Tambahkan regenerate token dengan konfirmasi eksplisit.
- Validasi nama 1–160 karakter dan max attendees 1–20.
- Pastikan user workspace lain menerima 404/403 yang aman.
- Tambahkan unit/integration/E2E untuk create, revoke, regenerate, expired/revoked token, dan cross-workspace access.

Acceptance: token tidak dapat dipakai setelah revoke/regenerate; RSVP valid tetap bekerja; tidak ada token hash di HTML atau log.

### Batch 2 — Dashboard editor lengkap

Area: invitation editor, domain services, validation schemas.

- Edit data pasangan/profil.
- CRUD event akad/resepsi/event tambahan.
- CRUD gallery/story/gift display-only.
- Upload media dan pilih role/position dengan konflik yang jelas.
- Theme selection mempertahankan common content.
- Preview menggunakan component tree yang sama dengan public invitation.
- Tambahkan publish/unpublish dengan validasi transactional.
- Draft tidak boleh tampil pada route publik.

Acceptance: perubahan tersimpan atomik, authorization diuji, preview dan public rendering konsisten, publish state benar.

### Batch 3 — RSVP dan wishes dashboard

- Ringkasan RSVP per invitation.
- Daftar tamu: attending, not attending, attendee count, belum menjawab.
- Daftar wishes pending/approved/rejected.
- Moderation action server-side dengan audit yang proporsional.
- Rate limit dan validasi tetap berlaku.
- Jangan mengekspos token atau kontak private.

Acceptance: statistik cocok dengan fixture, moderasi tidak mengubah invitation lain, idempotency RSVP tetap lulus.

### Batch 4 — QA, accessibility, security, performance

- Jalankan viewport 360x800, 390x844, 430x932, 768x1024, 1440x900.
- Visual regression cover, opening animation, sections, gallery, forms, footer.
- Test keyboard focus, reduced motion, audio gesture, long names, missing media, network failure.
- Test XSS pada `?to=`, nama tamu, wishes, alt text, dan URL.
- Pastikan no horizontal overflow, console error, cache leak, atau personalized content shared-cache.
- Ukur LCP/CLS/INP bila tersedia; laporkan hasil nyata.
- Update `docs/themes/art-sunda/qa.md` dengan discrepancy dan approval status.

### Batch 5 — Packaging dan release readiness

- Verifikasi `Dockerfile`, `compose.yaml`, adapter-node, PostgreSQL, dan MinIO.
- Dokumentasikan `.env.example`, migrasi, seed fixture, backup/restore, dan deployment checklist.
- Jalankan seluruh command:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

- Jangan deploy, push remote, mengubah DNS, atau menyentuh production tanpa approval owner.
- Minta sign-off owner untuk Art Sunda sebelum Phase 6.

## Definition of done

- Semua acceptance criteria batch terpenuhi.
- Tidak ada secret di git diff.
- Migration reviewed dan tidak destructive.
- Unit, integration, E2E, build lulus.
- `TASKS.md`, README, dan QA docs diperbarui.
- Laporan akhir mencantumkan file berubah, commit, command, hasil test, known deviations, dan langkah berikutnya.
