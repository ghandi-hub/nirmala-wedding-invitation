# Rencana dan bukti penerimaan

## Phase 0 · disetujui pemilik
- [x] Baca AGENTS.md. Kondisi awal hanya satu berkas itu. git status dan git log melaporkan folder bukan repositori. Belum ada kode, migrasi atau dokumen lama.
- [x] Audit katalog dan demo. Bukti Chrome ada di QA. Periksa konfigurasi gerak, asal aset, dan konteks PRD/architecture.
- [x] Susun PRD, arsitektur, model database, dan prosedur pengembangan.
- [x] Pemilik menyetujui Phase 1.

## Phase 1 · Fondasi
- [x] Git lokal main. Node, pnpm, PostgreSQL, migrasi 0000_foundation diterapkan ke dua database kosong. 19 tabel publik, 27 FK. Seed lokal berhasil. No produksi.
- [x] Install frozen, check, lint, 15 tes unit, 8 integrasi PostgreSQL, 5 tes Playwright Chrome dan build adapter-node lulus. Uji handler build di loopback menghasilkan HTTP 200. Lima ukuran layar menguji katalog kosong, belum menguji tema. Browser belum dipakai untuk mengukur performa.

## Phase 2 · Art Sunda
- [x] Renderer, fixture, aset dan animasi awal Art Sunda. Rute /themes/art-sunda?to=Rani+dan+Dimas. Tanpa publikasi atau mutasi.
- [x] Install frozen, check, lint, 23 uji Vitest, 12 uji Chrome dan build adapter-node berhasil.
- [x] Koreksi pembukaan Art Sunda dengan video latar tanpa audio, zoom judul dan potret bertahap. 23 tes Vitest dan 12 Playwright lulus pada pengujian ulang.

## Phase 3 · Undangan berbasis PostgreSQL
- [x] Load publik terisolasi, tautan privat, SSR dan metadata, 404 draft dan arsip, respons RSVP transaksional, ucapan menunggu moderasi, kontrol laju dan pergantian tema di layanan server. Skema awal mencukupi tanpa migrasi tambahan.
- [x] Install frozen, check tanpa peringatan, lint, 35 tes Vitest, 14 Playwright dan build Node lulus. Uji build di loopback membuktikan halaman publik HTTP 200 tanpa cache bersama dan formulir pribadi dengan batas dua orang.

## Phase 4 · Dashboard dasar
- [x] Login scrypt, sesi HttpOnly berumur delapan jam, logout dan proteksi route dashboard.
- [x] Ringkasan workspace, daftar undangan, editor judul/pasangan/penutup/RSVP/ucapan dengan optimistic revision.
- [x] Fixture admin `admin-a@example.invalid` dan kata sandi lokal `demo-password-123`. Kredensial ini hanya untuk database contoh dan tidak boleh dipakai di produksi.
- [x] Check, lint, 35 tes Vitest, 15 tes browser dan build adapter-node lulus. Build masih mencetak peringatan deprecated dari kode root SvelteKit yang dihasilkan, bukan dari file sumber proyek.
- [ ] Unggah media, manajemen tamu, moderasi ucapan, pilihan tema di UI, pratinjau terautorisasi dan publish/unpublish terperinci diteruskan pada pekerjaan dashboard berikutnya.

## Phase 4 — Batch 2 (selesai)
- [x] Editor undangan lengkap: CRUD partner, event, story, gift, media upload, tema, publish/unpublish.
- [x] Publication/preview service terpusat dengan validasi transaksional.
- [x] Cross-workspace authorisation enforced (404 di service layer).
- [x] Integration tests: content CRUD, lifecycle, workspace isolation (41/41 unit/integration).
- [x] E2E editor flow: draft → publish → preview → unpublish (14/14 E2E).
- [x] E2E cross-workspace: editor dan preview dialihkan 404 (2/2).
- [x] `pnpm check` ✓, `pnpm lint` ✓, `pnpm test` 41/41 ✓, `pnpm test:e2e` 21/21 ✓.

## Belum / Pending
- [ ] Phase 4: uggah media, manajemen tamu, moderasi ucapan, pilihan tema di UI, pratinjau terautorisasi dan publish/unpublish detail (dilinjau ke Batch 3).
- [ ] Batch 3: RSVP dashboard, wishes moderation, rate limit, security audit.
- [ ] Batch 4: QA, accessibility, security, performance, viewport regression, QA docs update.
- [ ] Batch 5: Packaging dan release readiness, Docker, compose.yaml, deployment checklist.
- [ ] Minta sign-off owner untuk Art Sunda sebelum Phase 6.

## Definisi Selesai
- Semua acceptance criteria batch terpenuhi.
- Tidak ada secret di git diff.
- Migration reviewed dan tidak destructive.
- Unit, integration, E2E, build lulus.
- TASKS.md, README, dan QA docs diperbarui.
- Laporan akhir mencantumkan file berubah, commit, command, hasil test, known deviations, dan langkah berikutnya.

---
Peringatan: Jangan melakukan git commit, push, atau deploy tanpa approval pemilik. Batch 2 berkas berubah (lihat git status) siap untuk review dan commit pemilik.
