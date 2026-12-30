# Arsitektur aplikasi

Satu paket SvelteKit SSR dengan TypeScript strict, satu proses aplikasi Node melalui adapter-node dan satu deployment. PostgreSQL menyimpan [data relasional](db.md). Object storage kompatibel S3 menyimpan berkas privat melalui antarmuka yang juga mendukung disk lokal. Satu batas transaksi memudahkan publikasi dan RSVP. Konsekuensinya perubahan tema dan backend dirilis bersama. Impor dinamis membatasi JavaScript yang diterima tamu.

## Jalur permintaan

| Rute usulan | Tanggung jawab |
|---|---|
| `/`, `/themes/[slug]` | Katalog dari irisan registry dan versi aktif, demo fixture tanpa mutasi |
| `/invitation/[slug]` | Load server hanya untuk terbit dan belum diarsipkan. 404 generik bila tak tersedia. Form actions RSVP dan ucapan memeriksa ulang status |
| `/login`, `/dashboard` | Autentikasi melalui action, pemeriksaan sesi di hooks.server.ts dan layout server, verifikasi ulang dalam setiap load dan action |
| `/dashboard/invitations/[id]` dan anak guests, preview, wishes | Editor, daftar tamu, pratinjau baca saja dengan grant terikat sesi 15 menit, moderasi dan publikasi |
| `/media/[id]` dan unduhan kalender .ics | Endpoint hanya untuk berkas, cek hak akses dan status sebelum menyajikan respons |

Load/action memvalidasi Zod, mengatur kode respons lalu memanggil layanan di `$lib/server/services`. Layanan mengatur izin dan transaksi. Repository memakai Drizzle, pg pool terbatas dan parameter kueri. Kredensial dan akses penyimpanan tetap server-only. Simpan konteks per permintaan di locals. Respons personal, media privat dan dashboard menggunakan `Cache-Control: private, no-store`. Hindari cache HTML undangan agar penarikan publikasi segera berlaku.

## Kontrak TypeScript yang direncanakan

- `ThemeManifest<Settings>` memuat id, slug, displayName, category, version, previewAsset, features, defaults, settingsSchema Zod, motion, assets dengan role/path/required serta loadRenderer dan sectionRenderers opsional. Registry statis memetakan ID dan versi yang disetujui ke import terpilih. URL tidak menentukan path modul.
- `InvitationViewModel` berisi slug, title, couple (dua profil dan foto), events (instan, zona, tempat, URL peta dan kalender), gallery, stories, gifts, guestDisplayName, rsvp, wishes (konfigurasi dan ucapan disetujui), closingText, audio opsional serta pengaturan tervalidasi. Tanpa token mentah, identitas internal dan daftar tamu.
- Server membentuk props yang sama untuk demo, pratinjau dan publik. Mode baca saja ditegakkan server. Saat mengganti tema, tampilkan fitur yang tak didukung dan minta konfirmasi sebelum menyimpan pilihan. Simpan pengaturan per versi dan pertahankan data umum. Tolak versi tidak dikenal.
- `$lib/domain` memuat aturan bersama. `$lib/components/invitation` memuat formulir dan kontrol bersama. `$lib/themes/art-sunda` mengatur urutan, CSS scoped, variabel warna tervalidasi, CSS keyframes dan GSAP + ScrollTrigger dalam root komponen. Tailwind hanya bila berguna di admin/katalog. Inisialisasi browser setelah mount, bersihkan timer, listener, audio dan konteks GSAP saat pindah. Gerak minimal menampilkan keadaan akhir dan melepas penguncian gulir.

## Kontrol yang harus diuji

1. Sesi acak yang dapat dicabut, rotasi saat login, hash sandi Argon2id via pustaka teruji, cookie HttpOnly, SameSite=Lax dan Secure di produksi. Pertahankan cek origin SvelteKit. Batasi laju login, unggah, RSVP dan ucapan dengan batas jumlah entri dan masa kedaluwarsa. Ukur ulang bila proses aplikasi ditambah.
2. Perlakukan `?to=` sebagai teks ter-escape, usulan maksimum 80 karakter dan sapaan umum bila kosong/rusak. Token RSVP acak diverifikasi terhadap hash milik undangan terkait. Jangan masukkan token ke metadata, log atau referrer. Validasi URL HTTPS dan batas panjang. Hindari HTML mentah.
3. Periksa ukuran, jenis, signature dan dimensi berkas sebelum menyimpan dengan nama acak. Buang metadata foto. Batasi akses ke berkas siap milik undangan yang sah. Catat kesalahan terstruktur tanpa data tamu, rekening, token atau kontak. Jangan tampilkan sukses sebelum commit.

## Phase 3 · alur yang berjalan

- /invitation/[slug] memuat satu snapshot repeatable read untuk konten terbit, tema aktif dan media siap. Versi tidak lagi dapat dipilih tetap bisa dibaca bila masih terdaftar. Hanya 50 ucapan disetujui terbaru ditampilkan. Kalender memakai durasi satu jam bila waktu selesai tidak diisi. Metadata memakai foto sosial atau sampul dan URL tanpa query.
- Tautan tamu menukar parameter guest dengan cookie HttpOnly SameSite=Lax selama 24 jam, dibatasi path undangan dan Secure di produksi HTTPS. Redirect 303 membersihkan query. Basis data hanya menyimpan hash. Server memeriksa ulang token ketika menulis. Penanda formulir mencegah pengiriman dari tab lama atas nama tamu lain. Filter query dan cookie dari log proxy sebelum deployment. Gunakan ORIGIN tepercaya dan HTTPS.
- Nama tampilan tanpa token tidak memberi izin RSVP. Setiap upaya baru memakai UUID permintaan. Transaksi mengunci publikasi serta tamu dan mengembalikan hasil yang sama saat retry identik. Ucapan publik bersifat anonim dan harus dimoderasi. Limit per alamat klien dan jenis aksi adalah 12 per menit, maksimal 4096 entri per proses. Tinjau konfigurasi proxy dan batas unggahan sebelum produksi.
- Pemilihan tema membutuhkan sesi, keanggotaan, revision, konfirmasi fitur dan versi aktif. Layanan tidak menghapus data atau pengaturan versi lama. Antarmuka dashboard dan penyajian media unggahan privat menyusul pada Phase 4.
