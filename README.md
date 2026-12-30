# Platform undangan pernikahan

Phase 0 · dokumen untuk tinjauan pemilik. Belum tersedia aplikasi yang dapat dijalankan. Mulai dari [PRD](docs/PRD.md), [arsitektur](docs/architecture/overview.md), [PostgreSQL](docs/architecture/db.md) dan [tahapan](TASKS.md).

## Lingkungan yang direncanakan

Usulan awal [Node.js 24 LTS](https://nodejs.org/en/about/previous-releases), [pnpm 10](https://pnpm.io/installation), [PostgreSQL 17](https://www.postgresql.org/support/versioning/), Docker Compose dan [adapter-node resmi](https://svelte.dev/docs/kit/adapter-node). Target SvelteKit 2 dan Svelte 5, TypeScript strict. Verifikasi rilis stabil, engines dan peer dependencies bersama Drizzle ORM/Kit, pg, Zod, GSAP, Vitest dan Playwright sebelum instalasi Phase 1. Pin versi aktual dan simpan pnpm-lock.yaml. Tidak ada dependensi aplikasi terpasang pada Phase 0.

## Prosedur setelah scaffold

1. Salin `.env.example` ke `.env` lokal. Isi DATABASE_URL dan TEST_DATABASE_URL untuk dua database terpisah, ORIGIN dan STORAGE_DRIVER=local. Untuk S3, sediakan endpoint, bucket, region dan kredensial privat hanya di server. Jangan commit rahasia.
2. Jalankan `pnpm install --frozen-lockfile` dan `docker compose up -d db`. Tinjau SQL hasil Drizzle Kit di drizzle/ sebelum `pnpm db:migrate`. Jalankan `pnpm db:seed` hanya pada database lokal yang diizinkan.
3. Jalankan `pnpm dev` kemudian buka alamat yang dicetak terminal. Periksa katalog dan demo setelah tersedia. Untuk produksi, hasil build adapter-node dijalankan dengan `node build` di image Docker. Deployment memerlukan izin.
4. Siapkan browser dengan `pnpm exec playwright install chromium`. Jalankan `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e` dan `pnpm build`. Gunakan database uji terisolasi dan fixture deterministik tanpa koneksi ke demo eksternal. Perintah dan skrip ini adalah target Phase 1.

## Penambahan tema

Catat izin dalam [inventaris](docs/themes/inventory.md). Ikuti contoh [visual](docs/themes/art-sunda/reference.md), [gerak](docs/themes/art-sunda/animation-spec.md), [aset](docs/themes/art-sunda/assets.md) dan [QA](docs/themes/art-sunda/qa.md). Daftarkan manifest berversi, skema pengaturan, aset lokal yang diizinkan dan renderer lazy. Uji data kosong, pergantian tema dan isolasi gaya. Aktifkan sesudah persetujuan pemilik.
