# Rencana dan bukti penerimaan

## Phase 0 · disetujui pemilik

- [x] Baca AGENTS.md. Kondisi awal hanya satu berkas itu. git status dan git log melaporkan folder bukan repositori. Belum ada kode, migrasi atau dokumen lama.
- [x] Audit [katalog](docs/themes/inventory.md) dan [demo](docs/themes/art-sunda/reference.md). Bukti Chrome ada di [QA](docs/themes/art-sunda/qa.md). Periksa [konfigurasi gerak](docs/themes/art-sunda/animation-spec.md) dan [asal aset](docs/themes/art-sunda/assets.md).
- [x] Susun [PRD](docs/PRD.md), [arsitektur](docs/architecture/overview.md), [model database](docs/architecture/db.md) dan [prosedur pengembangan](README.md).
- [x] Pemilik menyetujui Phase 1.

## Urutan implementasi

- [x] **1 · Fondasi.** Setelah disetujui, inisialisasi Git lokal, siapkan Node LTS dan PostgreSQL lokal terisolasi. Audit PATH menemukan Node 25.9.0, pnpm 10.33.0, docker dan psql tidak ditemukan. Periksa instalasi di luar PATH atau siapkan Compose. Verifikasi versi, scaffold, lockfile, env contoh, skrip mutu, kontrak, registry, schema, SQL hasil review dan seed dua workspace. Buktikan migrasi dari database kosong, koneksi, dev SSR dan build. Uji validasi manifest, zona waktu, slug, FK dan penolakan lintas workspace.
- [ ] **2 · Art Sunda.** Minta ekspor sumber, aset visual dan lisensi font dari pemilik. Audio opsional harus memenuhi aturan proyek. Gunakan fixture fiktif. Implementasikan sampul, gerak dan bagian yang disetujui. Uji tanpa hotlink, dengan keyboard, sentuhan, reduced motion, audio uji, galeri dan lima viewport. Catat perbedaan.
- [x] **3 · Publik.** Hubungkan data dan layanan ke route. Uji XSS, encoding rusak, nama panjang, draft, cache, waktu lampau, peta, kalender, salin hadiah, retry RSVP paralel, ucapan termoderasi dan tema alternatif khusus tes tanpa kehilangan konten.
- [ ] **4 · Dashboard.** Sesi, editor, tamu, media, pratinjau dan publikasi. Uji login gagal, CRUD, token kedaluwarsa, isolasi admin, penolakan unggahan, moderasi, kegagalan jaringan dan pencabutan publikasi.
- [ ] **5 · Penerimaan.** Sepakati toleransi visual, bandingkan bagian dan rekaman pada lima viewport, audit aksesibilitas, privasi, keamanan dan performa seluler. Verifikasi image Docker lokal. Minta persetujuan tema pertama. Deployment terpisah atas izin pemilik.
- [ ] **6 · Perluasan.** Setelah tema pertama diterima, audit satu tema berizin berikutnya, ulangi QA dan pastikan layanan domain tetap bersama.

Setiap fase implementasi wajib menjalankan seluruh perintah mutu di README. Laporkan berkas berubah, hasil aktual, cara pratinjau, masalah dan langkah berikutnya. Jangan tandai lulus bila pemeriksaan belum dijalankan.

## Bukti Phase 1 · 30 Desember 2026

- Git lokal main. Node 24.24.0, pnpm 10.33.0 dan PostgreSQL 17.12. Migrasi 0000_foundation ditinjau dan diterapkan ke dua database kosong. 19 tabel publik, 27 FK. Seed lokal berhasil. Tidak ada perubahan di produksi.
- Instalasi frozen, check termasuk skrip, lint, 15 tes unit, 8 integrasi PostgreSQL, 5 tes Playwright Chrome dan build adapter-node lulus. Uji handler build di loopback menghasilkan HTTP 200. Lima ukuran layar menguji katalog kosong, belum menguji tema. Browser belum dipakai untuk mengukur performa.
- Docker tidak tersedia sehingga Compose belum diuji. Dev server hanya berjalan selama pengujian. Lihat [README](README.md) untuk menjalankan ulang. Tahap berikutnya adalah meninjau materi sumber dan mengimplementasikan Art Sunda dengan fixture.

## Bukti Phase 2 · pratinjau siap ditinjau

- [x] Renderer, fixture, aset dan animasi awal Art Sunda. Rute /themes/art-sunda?to=Rani+dan+Dimas. Tanpa publikasi atau mutasi. Lihat docs/themes/art-sunda/qa.md.
- [x] Install frozen, check, lint, 23 uji Vitest, 12 uji Chrome dan build adapter-node berhasil.
- [ ] Audio berizin belum tersedia. Pengujian audio dan persetujuan visual belum selesai. Animasi pembukaan diterima pemilik sebelum Phase 3.
- [x] Koreksi pembukaan Art Sunda dengan video latar tanpa audio, zoom judul dan potret bertahap. 23 tes Vitest dan 12 Playwright lulus pada pengujian ulang.

## Bukti Phase 3 · undangan berbasis PostgreSQL

- [x] Load publik terisolasi, tautan privat, SSR dan metadata, 404 draft dan arsip, respons RSVP transaksional, ucapan menunggu moderasi, kontrol laju dan pergantian tema di layanan server. Skema awal mencukupi tanpa migrasi tambahan.
- [x] Install frozen, check tanpa peringatan, lint, 35 tes Vitest, 14 Playwright dan build Node lulus. Uji build di loopback membuktikan halaman publik HTTP 200 tanpa cache bersama dan formulir pribadi dengan batas dua orang. Cara menjalankan di README.
- [ ] Phase 4 mencakup login, pengelolaan undangan, kontrol pemilihan tema, unggahan privat, pembuatan tautan tamu, rekap, moderasi, pratinjau dan publikasi. Baru satu tema diizinkan. Tema kedua hanya dipakai sebagai pengganti di tes isolasi.

## Bukti Phase 4 · dashboard dasar

- [x] Login scrypt, sesi HttpOnly berumur delapan jam, logout dan proteksi route dashboard.
- [x] Ringkasan workspace, daftar undangan, editor judul/pasangan/penutup/RSVP/ucapan dengan optimistic revision.
- [x] Fixture admin `admin-a@example.invalid` dan kata sandi lokal `demo-password-123`. Kredensial ini hanya untuk database contoh dan tidak boleh dipakai di produksi.
- [x] Check, lint, 35 tes Vitest, 15 tes browser dan build adapter-node lulus. Build masih mencetak peringatan deprecated dari kode root SvelteKit yang dihasilkan, bukan dari file sumber proyek.
- [ ] Unggah media, manajemen tamu, moderasi ucapan, pilihan tema di UI, pratinjau terautorisasi dan publish/unpublish terperinci diteruskan pada pekerjaan dashboard berikutnya.
- [x] Adapter object storage MinIO S3-compatible tersedia di `src/lib/server/storage/minio.ts`. Konfigurasi memakai `MINIO_ENDPOINT`, `MINIO_PORT`, `MINIO_USE_SSL`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET` dan `MINIO_PUBLIC_URL` dari environment server.
