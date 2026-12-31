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

## Phase 4 — Batch 3 (selesai)
- [x] Ringkasan RSVP per undangan: total tamu, hadir, tidak hadir, belum menjawab, jumlah hadir.
- [x] Status RSVP per tamu di tabel tamu; `Menunggu RSVP` untuk yang belum menjawab.
- [x] Moderasi ucapan: filter pending/approved/rejected, aksi approve/reject server-side dengan audit `moderatedBy`/`moderatedAt`, idempotent.
- [x] Cross-workspace 404 di service layer untuk RSVP summary, daftar ucapan, dan moderasi.
- [x] `tests/integration/moderation.test.ts` — summary, 404 lintas workspace, moderasi idempotent, filter status, tidak ada token hash bocor.
- [x] `pnpm check` ✓, `pnpm lint` ✓, `pnpm test` 47/47 ✓.

## Phase 4 — Batch 4 (selesai)
- [x] `tests/e2e/qa.spec.ts`: overflow horizontal 360/390/430/768/1440, keyboard focus + Escape dialog, reduced motion, XSS `?to=`, header keamanan, tanpa console error.
- [x] `tests/e2e/lab-metrics.spec.ts`: LCP 6660 ms, CLS 0.0012, TTFB 6256 ms, DCL 6303 ms, transfer 9158574 byte, 107 request (dev server lokal, bukan angka produksi).
- [x] `hooks.server.ts` menambahkan `x-content-type-options: nosniff`, `x-frame-options: DENY`, `permissions-policy`, `cross-origin-opener-policy: same-origin`.
- [x] `docs/themes/art-sunda/qa.md` diperbarui dengan hasil nyata dan known deviations.
- [x] `pnpm check` ✓, `pnpm lint` ✓, 33 tes E2E lulus.

## Phase 4 — Batch 5 (selesai)
- [x] `Dockerfile` multi-stage adapter-node (deps → build → runtime, user `node`, port 3000), `.dockerignore` mengecualikan `.env*`.
- [x] `docs/DEPLOYMENT.md`: prasyarat, database/migrasi, build+run, pemeriksaan pasca-deploy, backup/restore, rollback, batas tanpa approval owner.
- [x] Verifikasi build produksi via `node build` di loopback: `GET /invitation/awan-dan-embun` HTTP 200 + 5 header keamanan; TTFB ~10-13 ms untuk respons header kosong (curl `-o /dev/null`).
- [x] `pnpm check` ✓, `pnpm lint` ✓, `pnpm test` 47/47 ✓, `pnpm test:e2e` 33/33 ✓, `pnpm build` ✓.
- [ ] Docker image belum dibangun (Docker CLI tidak tersedia di mesin audit).

## Phase 5 — UI/UX Rework (selesai) — ✅
- [x] Design tokens (`src/lib/styles/tokens.css`): warna, tipografi, spacing scale 4–64px, radius, shadow, focus ring; `.ui-shell`/`.ui-container` scoped tanpa global html/body agar Art Sunda tidak terpengaruh.
- [x] Komponen reusable UI: Button, Badge, Card, Alert, Dialog, EmptyState, PageHeader di `src/lib/components/ui/`.
- [x] Home/catalog `/`: header sticky, hero satu pesan, value strip, katalog tema dengan filter kategori, tiga langkah cara kerja, CTA penutup, footer ringkas.
- [x] Dashboard shell: sidebar desktop dengan indikator aktif (marker gold + aria-current), top bar mobile dengan drawer toggle.
- [x] `/dashboard`: greeting, KPI, undangan terbaru, empty state dengan CTA.
- [x] `/dashboard/invitations`: header+CTA sejajar, toolbar search + filter status, tabel desktop → list mobile.
- [x] Editor `/dashboard/invitations/[id]`: section card Dasar/Publikasi/Pasangan/Acara/Cerita/Hadiah/Media/Tema, hierarki tombol primary/secondary/ghost/danger, hint text, konfirmasi publish.
- [x] `/dashboard/guests`: ringkasan RSVP, form tambah tamu, tabel dengan badge status, konfirmasi inline cabut tautan, moderasi ucapan.
- [x] `tests/e2e/ui-rework.spec.ts`: overflow horizontal 390x844 & 1440x900 pada 5 halaman prioritas, tanpa console error, keyboard focus, navigasi aktif + drawer mobile, filter/empty state, konfirmasi revoke.
- [x] E2E guests.spec.ts disesuaikan alur konfirmasi revoke inline.
- [x] `pnpm check` ✓ (0 error), `pnpm lint` ✓, `pnpm test` 47/47 ✓, `pnpm test:e2e` 47/47 ✓, `pnpm build` ✓.
- [x] Overflow horizontal dijamin 0 pada semua viewport prioritas setelah `box-sizing: border-box` Button dan `min-width: 0` card.
- Known deviations: satu kartu katalog di 1440px menyisakan ruang kosong kanan (diterima, katalog baru bertambah); visual Art Sunda publik tidak diubah.

## Belum / Pending
- [x] Batch 3 dan Batch 4 selesai.
- [ ] Sign-off owner untuk Art Sunda sebelum Phase 6.
- [ ] Deploy/push remote: menunggu approval owner.

## Definisi Selesai
- Semua acceptance criteria batch terpenuhi.
- Tidak ada secret di git diff.
- Migration reviewed dan tidak destructive.
- Unit, integration, E2E, build lulus.
- TASKS.md, README, dan QA docs diperbarui.
- Laporan akhir mencantumkan file berubah, commit, command, hasil test, known deviations, dan langkah berikutnya.

---
Peringatan: Jangan melakukan git commit, push, atau deploy tanpa approval pemilik. Batch 2 berkas berubah (lihat git status) siap untuk review dan commit pemilik.

## Penyelarasan editor dengan invitation-web-app
- [x] Navigasi editor mengikuti bagian Mempelai, Hero & Cover, Pembuka & Quote, Cerita Cinta, Rangkaian Acara, Countdown, Galeri Foto, RSVP, Buku Tamu, Hadiah Digital, Musik Latar, Pilih Tema, dan Publikasi & URL.
- [x] Form memuat data tersimpan, dengan unggah media MinIO dan payload konten per bagian mengikuti nama field referensi.
- [x] Pratinjau menerima perubahan teks dari bagian yang sedang diedit. Media mengikuti data tersimpan. Draft yang belum lengkap memakai data contoh khusus pratinjau.
- [x] Migrasi lokal menambahkan detail editor, kategori hadiah, dan jenis acara Unduh Mantu.
- [ ] Verifikasi visual dan alur simpan menyeluruh bersama pemilik. Tema yang tersedia tetap Art Sunda.

### Penyesuaian Studio Editor

- Form dan navigasi editor mengikuti komponen referensi invitation-web-app (9079602).
- Art Sunda tetap menjadi satu-satunya tema. Media dan musik disimpan di MinIO.
- Dokumen editor lengkap disimpan sebagai draft JSONB dan diproyeksikan ke tabel domain.
- Verifikasi browser lokal mencakup penyimpanan pasangan dan acara, pemuatan ulang, serta pratinjau langsung.
- Pemeriksaan TypeScript dan lint dijalankan terpisah. Pengujian menyeluruh dan deployment belum dilakukan.
 - [ ] Tinjauan pemilik untuk desain dan video baru [Art Sunda Blue](docs/themes/art-sunda-blue.md).
 - [ ] Tinjau kesamaan visual dan gerak Sekar Arum bersama pemilik, lihat docs/themes/anselma.md.

## Larasati

- [x] Aset lokal, renderer, katalog dan migrasi data 0009 untuk tema 1.0.0.
- [ ] Tinjau [pratinjau dan perbedaan visual](docs/themes/larasati/qa.md) bersama pemilik dan jalankan pengujian penuh sebelum deploy.

## Verifikasi terbaru

- [x] `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm lint`, `pnpm test` (47/47), `pnpm test:e2e` (56/56), dan `pnpm build` lulus.
- [x] Seed database uji dapat dijalankan ulang setelah unggah media; tes editor dan media menunggu Studio siap sebelum berinteraksi.
- [ ] Uji masuk Google sampai callback memerlukan akun Google dan kredensial OAuth yang sesuai dengan origin pengujian; alur eksternal ini belum diuji otomatis.
- [ ] Profiling performa undangan di perangkat seluler: pengukuran lab lokal mencatat transfer sekitar 9,2 MB, belum mewakili kondisi jaringan nyata.
