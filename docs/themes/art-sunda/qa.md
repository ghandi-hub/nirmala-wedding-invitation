# QA Art Sunda · hasil audit dan rencana pembandingan

## Bukti lokal 30 Desember 2026

Folder privat di komputer audit `%LOCALAPPDATA%\WeddingReview\art-sunda-20261230` di luar proyek. Jangan unggah atau commit karena memuat foto dan konten demo. Nama penerima pada sampul ditutupi warna magenta. JPEG untuk pemeriksaan awal, belum menjadi acuan regresi yang disetujui.

- `360-cover.jpg`, `390-cover.jpg`, `430-cover.jpg`, `768-cover.jpg` dan `1440-cover.jpg` mengikuti tinggi di [tabel pengukuran](reference.md).
- `390-0.jpg` sampai `390-3.jpg` menunjukkan sampul naik dan memudar hingga rumah terlihat. Waktu tunggu berturut-turut 250, 500, 750 dan 3000 ms ditambah waktu pengambilan gambar. Ini bukan pengukuran durasi presisi.
- `390-4.jpg` sampai `390-20.jpg` mengikuti guliran roda 640 px per langkah dengan jeda 1150 ms. `390-21.jpg` sampai `390-23.jpg` mencapai batas 11043 px. `sheet.jpg` hanya indeks miniatur yang diubah proporsinya.

## Reproduksi dan tindak lanjut

1. Buka demo di konteks Chrome baru DPR 1. Blokir media audio dan permintaan selain GET/HEAD. Tunggu seperti pada spesifikasi, periksa nama tampilan dan posisi tombol. Klik Buka Undangan satu kali lalu gulir seperti di atas. Jangan kirim formulir, membuka transaksi atau menyalin detail pribadi.
2. Ulangi semua bagian di kelima ukuran dengan materi pembanding yang diizinkan. Samakan font, DPR, waktu, posisi, foto, isi, status media dan frame. Rekam gerak dan ambil PNG per bagian serta checkpoint [animasi](animation-spec.md). Pisahkan area dinamis. Usulan toleransi awal posisi elemen utama ±2 px dan waktu ±100 ms perlu persetujuan pemilik. Tinjau manual lapisan, crop, easing dan perbedaan aksesibilitas.
3. Di aplikasi lokal uji keyboard, sentuh, fokus, gerak minimal, pembukaan berulang, kembali dan refresh, foto hilang, nama panjang, tautan, salin gagal, audio ditolak, acara lampau, formulir gagal dan jaringan putus. Periksa overflow, console, kebocoran listener dan lompatan scroll.
4. Profilkan perangkat mobile terbatas. Laporkan kondisi lab terpisah dari data lapangan. Belum ada implementasi, diff, pengukuran kinerja, validasi audio atau persetujuan visual. Sampul sudah diperiksa pada lima ukuran, alur lengkap baru pada 390×844. 

## Phase 2 · hasil implementasi

Jalankan pnpm test:e2e. Periksa test-results/art-sunda-Art-Sunda-{lebar}/cover.jpg dan inside.jpg untuk lima viewport pada gerak minimal. Folder Gerak pembukaan berisi empat JPG pada jeda 375 ms berurutan termasuk overhead tangkapan. Jalankan ulang sebelum membandingkan karena Playwright mengganti hasil lama. Pemeriksaan manual awal pada 390 menunjukkan posisi bingkai dan sapaan mendekati acuan. Bunga bawah, potongan foto, lebar label, tipografi kursif, jarak antarkartu dan panjang halaman masih berbeda. Foto fiktif dan isi berbeda sehingga belum ada diff terkalibrasi.

Tes mencakup SSR, header privat, nama berbahaya, keyboard, sentuhan emulasi, nama panjang, sampul gagal dimuat, navigasi, pemulihan saat reload, pranala acara, jeda kedua carousel, galeri, simulasi clipboard berhasil dan formulir lokal. Clipboard perangkat nyata dan audio belum diuji. Kontrol audio tersembunyi bila tanpa berkas. Tidak ada transaksi, pengiriman nyata, streaming, profil sosial, logo penyedia atau bukti transfer. Persetujuan akhir belum diberikan.

Uji ulang gerak 390×844 dengan video aktif. Bandingkan opening-750.jpg dan landscape-{3,6.5,8,9.5}.jpg dalam hasil Playwright dengan referensi pada waktu sepadan. Urutan latar dan masuknya potret sudah diperiksa manual. Foto dan crop fiktif berbeda, resolusi video diturunkan, perlambatan jaringan dapat menggeser sinkronisasi teks. Lima ukuran menguji mode gerak minimal. Belum ada persetujuan akhir.

Pemilik menyetujui animasi pembukaan setelah koreksi. Phase 3 memakai renderer yang sama untuk demo dan publik. Pengujian ulang mencakup formulir publik PostgreSQL dengan data fiktif, terpisah dari simulasi di rute tema. Persetujuan akhir seluruh tema tetap pada Phase 5.

## Phase 4 Batch 4 · QA, accessibility, security, performance

Bukti otomatis dijalankan 30 Desember 2026 pada `pnpm test:e2e` (Chromium lokal, base URL `http://127.0.0.1:4178`, database `wedding_test`). Semua 33 tes lulus.

- Viewport 360x800, 390x844, 430x932, 768x1024, 1440x900: tidak ada overflow horizontal (`scrollWidth <= innerWidth`) dan tidak ada `pageerror` (`tests/e2e/qa.spec.ts`).
- Keyboard: tombol Buka Undangan dapat difokus lalu dibuka dengan Enter; dialog foto tertutup dengan Escape.
- Reduced motion: tidak ada elemen `video` pada pembukaan; judul pembukaan `opacity: 1`.
- XSS: `?to=<script>alert(1)</script>` tidak dirender sebagai elemen script maupun teks skrip.
- Header: `cache-control: private, no-store`, `referrer-policy: no-referrer`, `x-robots-tag: noindex`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `permissions-policy: camera=(), microphone=(), geolocation=()`, `cross-origin-opener-policy: same-origin`. Route dashboard tanpa sesi mengembalikan redirect 3xx.
- Tidak ada console error setelah sampul dibuka.

### Kinerja lab (bukan data lapangan)

Diukur sekali via `tests/e2e/lab-metrics.spec.ts` pada 390x844, sesi dev server lokal:

| Metrik | Nilai |
| --- | --- |
| LCP | 6660 ms |
| CLS | 0.0012 |
| TTFB | 6256 ms |
| DOMContentLoaded | 6303 ms |
| Transfer | 9158574 byte |
| Request | 107 |

Catatan: angka ini dari dev server lokal dengan 9 foto fixture 412x412 dan tanpa kompresi/CDN, jadi tidak mewakili produksi. TTFB mendominasi LCP; transfer besar karena aset fixture dan mode dev. Pengukuran produksi (build adapter-node + cache/kompresi) belum dilakukan.

### Known deviations

- Belum ada tangkapan visual terkalibrasi terhadap referensi pemilik.
- Clipboard perangkat nyata dan audio nyata belum diuji.
- LCP/TTFB pada dev server tinggi; perlu diukur ulang setelah build produksi.
- Sign-off owner untuk Art Sunda belum ada.
