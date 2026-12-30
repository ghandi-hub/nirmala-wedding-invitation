# Rencana dan bukti penerimaan

## Phase 0 · menunggu keputusan pemilik

- [x] Baca AGENTS.md. Kondisi awal hanya satu berkas itu. git status dan git log melaporkan folder bukan repositori. Belum ada kode, migrasi atau dokumen lama.
- [x] Audit [katalog](docs/themes/inventory.md) dan [demo](docs/themes/art-sunda/reference.md). Bukti Chrome ada di [QA](docs/themes/art-sunda/qa.md). Periksa [konfigurasi gerak](docs/themes/art-sunda/animation-spec.md) dan [asal aset](docs/themes/art-sunda/assets.md).
- [x] Susun [PRD](docs/PRD.md), [arsitektur](docs/architecture/overview.md), [model database](docs/architecture/db.md) dan [prosedur pengembangan](README.md).
- [ ] Pemilik menyetujui rencana sebelum Phase 1. Belum ada scaffold, migrasi, build, uji aplikasi atau deploy.

## Urutan implementasi

- [ ] **1 · Fondasi.** Setelah disetujui, inisialisasi Git lokal, siapkan Node LTS dan PostgreSQL lokal terisolasi. Audit PATH menemukan Node 25.9.0, pnpm 10.33.0, docker dan psql tidak ditemukan. Periksa instalasi di luar PATH atau siapkan Compose. Verifikasi versi, scaffold, lockfile, env contoh, skrip mutu, kontrak, registry, schema, SQL hasil review dan seed dua workspace. Buktikan migrasi dari database kosong, koneksi, dev SSR dan build. Uji validasi manifest, zona waktu, slug, FK dan penolakan lintas workspace.
- [ ] **2 · Art Sunda.** Minta ekspor sumber, aset visual dan lisensi font dari pemilik. Audio opsional harus memenuhi aturan proyek. Gunakan fixture fiktif. Implementasikan sampul, gerak dan bagian yang disetujui. Uji tanpa hotlink, dengan keyboard, sentuhan, reduced motion, audio uji, galeri dan lima viewport. Catat perbedaan.
- [ ] **3 · Publik.** Hubungkan data dan layanan ke route. Uji XSS, encoding rusak, nama panjang, draft, cache, waktu lampau, peta, kalender, salin hadiah, retry RSVP paralel, ucapan termoderasi dan tema alternatif khusus tes tanpa kehilangan konten.
- [ ] **4 · Dashboard.** Sesi, editor, tamu, media, pratinjau dan publikasi. Uji login gagal, CRUD, token kedaluwarsa, isolasi admin, penolakan unggahan, moderasi, kegagalan jaringan dan pencabutan publikasi.
- [ ] **5 · Penerimaan.** Sepakati toleransi visual, bandingkan bagian dan rekaman pada lima viewport, audit aksesibilitas, privasi, keamanan dan performa seluler. Verifikasi image Docker lokal. Minta persetujuan tema pertama. Deployment terpisah atas izin pemilik.
- [ ] **6 · Perluasan.** Setelah tema pertama diterima, audit satu tema berizin berikutnya, ulangi QA dan pastikan layanan domain tetap bersama.

Setiap fase implementasi wajib menjalankan seluruh perintah mutu di README. Laporkan berkas berubah, hasil aktual, cara pratinjau, masalah dan langkah berikutnya. Jangan tandai lulus bila pemeriksaan belum dijalankan.
