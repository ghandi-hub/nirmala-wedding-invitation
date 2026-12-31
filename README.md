# Platform undangan pernikahan

Phase 3 mempertahankan [demo Art Sunda](http://127.0.0.1:4173/themes/art-sunda?to=Rani+dan+Dimas) pada build lokal port 4173. Untuk pnpm dev gunakan /themes/art-sunda pada port yang dicetak terminal. Demo memakai fixture fiktif tanpa mutasi. Art Sunda aktif pada fixture PostgreSQL. Dashboard belum tersedia. Lihat [PRD](docs/PRD.md), [arsitektur](docs/architecture/overview.md), [database](docs/architecture/db.md) dan [tahapan](TASKS.md).

## Prasyarat

[Node 24 LTS](https://nodejs.org/en/about/previous-releases), pnpm 10.33.0, PostgreSQL 17, Chrome atau Chromium. [SvelteKit dengan adapter-node](https://svelte.dev/docs/kit/adapter-node), Svelte 5, TypeScript strict dan versi paket lainnya terkunci di pnpm-lock.yaml. GSAP dan fitur penyimpanan menyusul ketika digunakan.

## Pratinjau pada komputer audit

Node 24.24.0 dan PostgreSQL 17.12 tersedia di luar repo. Buka PowerShell dari direktori proyek. Pengaturan PATH di bawah berlaku untuk terminal ini saja.

```powershell
$d = "$env:LOCALAPPDATA\wedding-dev"
$env:Path = "$d\node_modules\node-win-x64\bin;$d\node_modules\@embedded-postgres\windows-x64\native\bin;$env:Path"
pg_ctl status -D "$d\data"
if ($LASTEXITCODE -eq 3) {
  pg_ctl start -D "$d\data" -l "$d\server.log" -o "-p 55439 -h 127.0.0.1"
}
pnpm dev --host 127.0.0.1
```

Buka URL lokal dari terminal. Hentikan Vite dengan Ctrl+C. Sesudah semua klien ditutup, PostgreSQL lokal dapat dihentikan dengan `pg_ctl stop -D "$d\data" -m smart`. Cluster lokal memakai biner PostgreSQL stabil dari distribusi npm @embedded-postgres/windows-x64 17.12.0-beta.19 untuk alat pengembangan saja. Pembungkus tersebut bukan dependensi aplikasi. Jangan menjalankan Compose bersamaan pada port yang sama.

## Instalasi baru

1. Jalankan `pnpm install --frozen-lockfile`. Salin .env.example ke .env bila belum ada. Ganti ketiga placeholder dengan satu nilai heksadesimal acak yang kuat. Jangan commit .env.
2. Jalankan `docker compose up -d --wait db`. Pada volume baru, init-test.sql membuat wedding_test di samping wedding_dev. Alternatifnya sediakan dua database PostgreSQL lokal kosong dengan nama tersebut dan sesuaikan URL. Skrip dibatasi ke loopback tanpa parameter URL, khusus nonproduksi.
3. Periksa [SQL awal](drizzle/0000_foundation.sql), jalankan `pnpm db:migrate` lalu `pnpm db:seed`. Fixture dua workspace memakai akun fiktif tanpa login. Untuk perubahan berikutnya gunakan `pnpm db:generate` dan tinjau SQL baru sebelum penerapan. Jangan ubah migrasi yang sudah digunakan.
4. Jalankan `pnpm dev`. Untuk pengujian, jalankan `pnpm exec playwright install chromium` atau isi PLAYWRIGHT_CHANNEL=chrome untuk Chrome yang tersedia.
5. Jalankan `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e` dan `pnpm build`. Kedua perintah tes menjalankan migrasi wedding_test. Vitest mengisi fixture, Playwright menjalankan dev server terpisah di 127.0.0.1 port 4178. Gunakan `node --env-file=.env build` dengan HOST=127.0.0.1 untuk memeriksa hasil adapter secara lokal. Deployment membutuhkan izin.
## Undangan publik dan uji RSVP lokal

Setelah migrasi dan seed, buka [undangan contoh](http://127.0.0.1:4173/invitation/awan-dan-embun?to=Rani+dan+Dimas). Rute ini membaca PostgreSQL. Nama di query hanya mengubah sapaan. Ucapan disimpan sebagai pending, sedangkan RSVP memerlukan tautan pribadi. Rute /themes/art-sunda tetap berupa simulasi. Seed memperbarui tema, profil, peta dan rekening fiktif pada ID fixture yang sudah ada. Gunakan hanya pada database lokal khusus proyek.

Untuk menguji tautan pribadi di Windows, siapkan PATH seperti di atas dan jalankan langkah ini jika server belum aktif.

```powershell
pnpm db:guest
pnpm build
$env:HOST = '127.0.0.1'
$env:PORT = '4173'
$env:ORIGIN = 'http://127.0.0.1:4173'
node --env-file=.env build
```

Buka `%USERPROFILE%\.wedding-local\rsvp.html` di browser, lalu ikuti tautannya. Berkas ini bersifat pribadi dan hanya untuk pengembangan. Setiap pemanggilan `pnpm db:guest` mengganti token tamu fiktif dan membatalkan tautan sebelumnya. Jangan membagikan berkas atau menyertakannya di Git. Untuk mencoba akses anonim kembali, gunakan jendela privat baru. Tes otomatis memakai wedding_test dan membuat tamu sementara sendiri.

## Dashboard lokal

Jalankan `pnpm db:seed`, kemudian buka `/login`. Akun fixture `admin-a@example.invalid` memakai kata sandi `demo-password-123`. Akun ini hanya data fiktif lokal. Dashboard mencakup ringkasan workspace, daftar undangan, editor undangan (pasangan, acara, cerita, rekening, media, tema, publish/unpublish, pratinjau), daftar tamu dengan tautan personal sekali-tampil (cabut/buat ulang), ringkasan RSVP, dan moderasi ucapan.

## Deployment

Lihat [checklist deployment](docs/DEPLOYMENT.md) untuk Dockerfile, migrasi, backup/restore dan rollback. Jangan deploy atau push tanpa approval owner.

## Penambahan tema

Catat izin dalam [inventaris](docs/themes/inventory.md). Ikuti contoh [visual](docs/themes/art-sunda/reference.md), [gerak](docs/themes/art-sunda/animation-spec.md), [aset](docs/themes/art-sunda/assets.md) dan [QA](docs/themes/art-sunda/qa.md). Daftarkan manifest berversi, skema pengaturan, aset lokal yang diizinkan dan renderer lazy. Uji data kosong, pergantian tema dan isolasi gaya. Aktifkan sesudah persetujuan pemilik.

## Masuk dan daftar dengan Google

Buat klien OAuth **Web application** di [Google Auth Platform](https://console.cloud.google.com/auth/clients). Daftarkan `http://localhost:5173/auth/google/callback` sebagai **Authorized redirect URI**. Isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di .env server. Pastikan `GOOGLE_REDIRECT_URI` persis sama dengan URI yang didaftarkan dan buka situs melalui host serta port yang sama. Untuk produksi gunakan HTTPS dan atur ORIGIN adapter-node. Jalankan `pnpm db:migrate` untuk database development dan mulai ulang server. Jika aplikasi Google masih berstatus Testing, tambahkan akun penguji di Audience.

Tombol Google tidak aktif selama konfigurasi belum lengkap atau origin berbeda. Login pertama membuat workspace terpisah. Akun email lokal tidak ditautkan otomatis. Hanya identitas Google dan email terverifikasi yang disimpan, tanpa token Google. Konfigurasi login ini membuka pendaftaran bagi pengguna Google yang diizinkan di Audience.
