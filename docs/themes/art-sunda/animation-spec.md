# Art Sunda — gerak dan interaksi

Bukti dari [HTML demo](https://web.galeriundanganofficial.com/art-sunda/?to=Yogi+dan+Siska), skrip sebaris, data-settings, [CSS halaman](https://web.galeriundanganofficial.com/wp-content/uploads/elementor/css/post-102456.css?ver=1789096759), aturan .animated pada [CSS Elementor](https://web.galeriundanganofficial.com/wp-content/plugins/elementor/assets/css/frontend.min.css?ver=3.27.1) dan [keyframe tombol](https://web.galeriundanganofficial.com/wp-content/plugins/elementor/assets/lib/animations/styles/bounceIn.min.css?ver=3.27.1) beserta empat berkas sejenis. Angka merupakan konfigurasi sumber. Waktu aktual sejak navigasi, ambang masuk viewport dan frame yang tampil masih perlu direkam. Semua waktu dalam ms.

## Urutan dan lapisan

| Pemicu dan elemen sumber | Perubahan | Durasi dan jeda | Pemeriksaan |
|---|---|---|---|
| Muat, #cover z-index 999 | Gulir terkunci, lapisan menutupi konten | Sampai buka | Pastikan tombol dapat difokuskan |
| Masuk layar seluler, 03da418 dan b2209b3 | fadeInUp dan zoomIn pada pembungkus | 1250 dan 2000 | Bandingkan posisi pada 0, 750, 1250 dan 2000 |
| Masuk layar, #tombolbuka 613e930 | bounceIn di dalam pembungkus | 750 | Ukur setiap 150 relatif terhadap awal efek |
| Klik buka | Gulir aktif, permintaan putar, bagian lain ditampilkan. #cover menuju top −100% dan opacity 0 | animate 1500 lalu hide 1500 dalam antrean jQuery | Periksa 0, 375, 750, 1125, 1500 dan 3000 sejak klik. Bedakan hilang visual dan display none |
| Elemen ce36ea5, 286a7a0, 692a90c | zoomIn pada judul, wadah, judul | 1250 per elemen, delay 4000, 4500, 4500 | Verifikasi awal delay terhadap masuk viewport dan klik secara terpisah |
| Gulir ke widget | Efek sesuai tabel ID di bawah | 1250 kecuali kelas lambat dan cepat di atas | Uji sebelum masuk, tengah gerakan, selesai, gulir balik |
| Putar dan jeda | .audioRotate pada ikon memutar 0→360°, kelas dilepas saat jeda | 4000 linear berulang selama aktif | Periksa seperempat putaran tiap 1000 dan kondisi jeda |

Keyframe terverifikasi memakai opacity 0→1. fadeInUp mulai Y +100%, fadeInRight mulai X +100%, fadeInDown mulai Y −100%, semuanya menuju posisi normal. zoomIn mulai skala 0,3, opacity penuh pada 50%, berakhir pada transformasi dasar. bounceIn memakai skala 0,3 → 1,1 → 0,9 → 1,03 → 0,97 → 1 setiap 20%, opacity penuh pada 60%, cubic-bezier(0.215,0.61,0.355,1).

Asumsi untuk pengukuran awal bila tidak disebutkan di atas — satu kali, tanpa jeda atau stagger tambahan, origin tengah, easing CSS ease atau jQuery swing untuk buka, posisi awal cover top 0 dan opacity 1. Belum ada rentang scrub atau paralaks terkonfirmasi. Periksa ulang dengan rekaman. Skrip generik #eltemplate-cover tidak dijadikan acuan karena ID penutup demo adalah #cover.

## Media

- b63d71a menampilkan dua gambar, maju satu, jarak 2 px, tanpa navigasi, autoplay_speed 10, speed 5000, berulang, jeda saat hover/interaksi. Masuk melalui zoomIn.
- 05bb91f memakai coverflow tiga slide, maju satu, jarak 10 px, indikator titik, autoplay_speed 100, speed 4000, berulang, jeda saat hover/interaksi. Ukur sudut, kedalaman, susunan depan-belakang dan easing pada awal, tengah dan akhir perpindahan.
- Latar di belakang teks memiliki satu gambar per daftar dan loop aktif. Konfigurasi durasi slide/transisi fade adalah 2000/4000 untuk 1935e25, 4000/5500 untuk f07f2bc dan 5000/500 untuk f2c3107, 43c8da3, ae3de07. Pada 487f2260 dan 8a40ed7 sumber menetapkan slide_left 2000/4000 dan Ken Burns zoom masuk. Verifikasi apakah satu gambar benar-benar bergerak, serta skala, origin dan pengulangan. Jangan menambahkan efek berdasarkan konfigurasi yang tidak tampak.

## Adaptasi Phase 2

Gunakan transform dan opacity terisolasi pada akar tema. Cocokkan jarak keluar cover dengan tinggi blok acuan. Lepas interaksi penutup saat dibuka, pindah fokus ke judul dan sediakan jalur tanpa animasi jika inisialisasi gagal. Pada reduced motion tampilkan isi langsung sesudah buka, matikan putaran dan perpindahan otomatis, pertahankan navigasi manual. Sinkronkan ikon dengan status pemutaran nyata, tangani penolakan, hormati jeda pengguna saat tab aktif kembali. Bersihkan animasi, listener, timer dan audio saat berpindah undangan.

## Peta ID data-settings

ID hanya untuk menelusuri sumber. Gunakan nama semantik dalam komponen. Tanda — berarti kunci tidak ditetapkan pada tingkat tersebut, sehingga pewarisan perlu diperiksa.

| Dasar | Override seluler | data-id |
|---|---|---|
| none | fadeInUp | 03da418, 5e58eb7, 4b7b5e5, 0a58862, ce5cbb2, 9a34a2f, d0997bd, 0643b09, a7fba67, 29e4380, 55c42ee, 89bd593, 38826be, 363ceff, f952959, 21ebc1d |
| none | zoomIn | b2209b3 |
| bounceIn | bounceIn | 613e930 |
| zoomIn | — | ce36ea5, 286a7a0, 5ee28c0, a983227, b63d71a, 9687b1a, 8d0443d, 14d5625f |
| zoomIn | zoomIn | 692a90c, 04026bc, 203d7d5, 3ea097e, e313282, db13c8e, 2b13c0d, 01f574f |
| none | — | 89eba72, 56578a5, d85c47c, 43063afc |
| fadeInRight | fadeInRight | b02e262, 9f02673, df6d3f1, 591c348, 92ceeaf, f03fa85, a3699c0, 0e754e5, 8d0b54d, 207a90e, 0a9afcc, affe45e |
| — | fadeInUp | a8b5ca3, b2ffc20, 3b4a87e, 67632a0, 948c287, f42befe, de84dcf, 3e412a2, 51bd7c8, 5c40173, 447c38a, a6673b7, 996bae5, 923d98e, 6e2123f, 5bf5a1b, 0c734d4, 435d6c7, cce9def, 02d57de, ee17849, 23c44cc, 3465db85, 1c839560, 3d88f36, b90c3ee, efb847a, d915657, 7330b8b, 58105524 |
| fadeInUp | — | 32ca163, 734c81d, 720d5fc, 56f317b, 4152513, 2a1e508, 4528199 |
| — | zoomIn | 5e6c692, e42abb3 |
| — | fadeInDown | b2f09fb |
| fadeInUp | fadeInUp | 6406246 |
| zoomIn | none | 43f80b1b, 678f991a |

## Implementasi demo

CSS keyframes dan IntersectionObserver pada root tema menangani masuk satu kali. Pembuka bergerak -100% selama 1500 ms dengan ease-in-out, elemen dibuang setelah transisi. Judul hero zoom 1250 ms setelah jeda 4 detik. Widget memakai rise atau zoom 1250 ms. Pita dua salinan bergerak 5 detik per foto. Sorotan tiga foto ditempatkan sebelum galeri, rotasi 12 detik dengan selisih fase 4 detik, perspektif 700 px dan sudut 40° merupakan perkiraan. Kontrol jeda tersedia. Gerak minimal menghilangkan animasi dan sorotan tambahan. Belum mereplikasi semua variasi arah, stagger, indikator dan efek Ken Burns yang belum terkonfirmasi.

## Koreksi gerak pertama · audit ulang

Audit awal memblokir seluruh media sehingga hanya poster terlihat. Setelah memastikan MP4 memiliki satu track video tanpa audio, audit ulang mengizinkan hanya video dekoratif tersebut. Pada 390×844 video diam di 0 sebelum klik, mulai saat buka, mencapai 2,95 detik pada sampel 3 detik dan berhenti di 10,878 detik tanpa loop. Daun menyibak, gunung terlihat, rumah naik dan bagian tengah memutih. Sampul bergerak naik sambil memudar selama 1,5 detik. Judul mulai zoom sekitar 7 detik sejak klik, foto dan nama sekitar 7,5 detik (jeda 4 dan 4,5 detik setelah antrean sampul sekitar 3 detik). Durasi zoom masing-masing 1,25 detik. Nilai ini menggantikan asumsi sebelumnya. Gerak minimal atau media gagal menampilkan latar statis dan isi segera.
