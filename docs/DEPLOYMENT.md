# Deployment checklist

Dokumen ini hanya checklist. Jangan jalankan deploy, push remote, atau perubahan DNS tanpa approval owner.

## 1. Prasyarat

- Node 24 LTS, pnpm 10.33.0 (atau image Dockerfile), PostgreSQL 17.
- Object storage S3-compatible (MinIO) untuk unggahan media.
- Salinan `.env` dari `.env.example`; ganti `POSTGRES_PASSWORD`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET` dengan nilai sebenarnya. Jangan pernah commit `.env`.

## 2. Database

1. `docker compose up -d --wait db` (volume baru akan menjalankan `scripts/init-test.sql` untuk membuat `wedding_test`; di produksi jangan pakai database uji).
2. Terapkan migrasi: `pnpm db:migrate` (drizzle folder `drizzle/`, hanya migrasi aditif).
3. Seed hanya untuk lingkungan demo/fixture: `pnpm db:seed`. Jangan seed data fiktif ke produksi berisi data pelanggan.

## 3. Build dan run

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
HOST=127.0.0.1 PORT=3000 ORIGIN=https://contoh.invalid node --env-file=.env build
```

Atau lewat image:

```bash
docker build -t wedding-invitations:local .
docker run --rm --env-file .env -p 3000:3000 wedding-invitations:local
```

`ORIGIN` wajib sama dengan origin publik karena SvelteKit CSRF protection memeriksa header Origin untuk request non-GET.

## 4. Pemeriksaan pasca-deploy

- `GET /invitation/<slug-terbit>` → HTTP 200 dengan `cache-control: private, no-store`, `referrer-policy: no-referrer`, `x-robots-tag: noindex`, `x-content-type-options: nosniff`, `x-frame-options: DENY`.
- `GET /dashboard` tanpa cookie sesi → redirect 303 ke `/login`.
- Login fixture tidak boleh ada di produksi; hapus/ubah akun demo sebelum publik.
- `GET /invitation/<slug-draft>` → 404.

## 5. Backup dan restore

- Database: `pg_dump --format=custom --file=wedding-$(date +%F).dump "$DATABASE_URL"`, restore ke cluster kosong `pg_restore --clean --if-exists --dbname "$DATABASE_URL" <file>`.
- Object storage: sinkronkan bucket `MINIO_BUCKET` (`mc mirror` atau snapshot volume). Backup DB dan bucket harus diambil pada jendela yang sama agar `media_assets.object_key` tetap cocok.
- Uji restore minimal sekali sebelum produksi; jangan andalkan backup yang belum pernah diuji.

## 6. Rollback

1. Hentikan proses aplikasi.
2. Kembalikan ke image/tag build sebelumnya.
3. Migrasi di repo ini aditif; jangan turunkan skema dengan drop tabel tanpa review. Jika migrasi terakhir tidak kompatibel, restore dump pra-deploy.

## 7. Yang belum boleh dilakukan tanpa approval owner

- Push ke remote, deploy ke server, mengubah DNS, atau menyentuh produksi.
- Rotasi kredensial produksi.
- Sign-off tema Art Sunda (Phase 6) — menunggu approval owner.
