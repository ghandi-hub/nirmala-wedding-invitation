# Art Sunda · acuan visual

[Demo yang diaudit](https://web.galeriundanganofficial.com/art-sunda/?to=Yogi+dan+Siska#) pada 30 Desember 2026. Chrome desktop headless, DPR 1, ukuran dalam piksel CSS dibulatkan, posisi dari kiri atas. Lihat [indeks tangkapan](qa.md). Pengukuran DOM setelah menunggu 7,5 detik sejak DOMContentLoaded. Emulasi lebar layar belum menguji perangkat fisik.

## Sampul

| Layar | x / lebar blok judul | y pengantar / pasangan | y tamu | x / y tombol | lebar tombol |
|---|---|---|---|---|---|
|360×800|61 / 238|242 / 263|431|111 / 500|139|
|390×844|61 / 268|252 / 273|441|126 / 510|139|
|430×932|61 / 308|271 / 292|460|146 / 529|139|
|768×1024|240 / 288|300 / 319|529|301 / 609|167|
|1440×900|576 / 288|273 / 292|502|637 / 582|167|

Kolom tengah maksimum 450 px, ruang luar putih di layar lebar. Latar krem berkabut, rumah adat di bawah, pepohonan emas mengapit sisi, motif geometris dan anggrek di atas, bunga berwarna rapat di kaki. Di atasnya panel transparan bersudut bulat. Pada 390 px, perkiraan panel x50–340 y50–307, foto horizontal berbatas putih x61–329 y61–247. Pertahankan kedua wajah di tengah atas saat memotong gambar. Sapaan, nama tamu, lokasi generik lalu tombol amplop tersusun rata tengah.

CSS terukur Playfair Display dengan cadangan sans-serif, teks #564438, tombol berlatar #564438 dengan teks #fff. Ukuran pengantar/pasangan/sapaan/tamu/lokasi/tombol 15/23/16/18/16/14 px pada tiga ponsel dan 15/30/15/22/18/14 pada dua layar besar. Tinggi tombol 34 px di 390 dan 44 px di 1440. Usulan memperluas area sentuh menjadi minimal 44 px tanpa memperbesar bidang warna. Izinkan sampul bergulir bila teks membungkus.

## Setelah dibuka

Rentang berikut adalah posisi gulir sampel pada 390×844, bukan batas elemen. Beberapa bagian masih beranimasi.

| Gulir | Susunan dari atas ke bawah |
|---|---|
|0–1920|Rumah dan gunung dengan ornamen tepi, panel salam, dua profil berurutan dengan potret vertikal melengkung, nama kursif, keterangan keluarga dan tombol Instagram.|
|2560–3200|Pita foto horizontal, hitung mundur empat unit putih di bidang cokelat, kutipan dan tautan kalender. Pengantar acara di atas foto gelap.|
|3840–4480|Kartu akad lalu resepsi berbentuk oval memanjang dengan garis tepi, gunungan, pembatas hati, tanggal, waktu, pin dan tombol peta.|
|5120–5760|Live Streaming dengan foto tengah dan sisi miring, lalu galeri putih tiga kolom.|
|6400–7680|Tiga kartu cerita berfoto tegak berurutan di atas lanskap. Garis dan simpul hati di kiri.|
|8320–8960|Kartu hadiah, dua blok rekening dengan tombol salin, alamat kado dan tombol salin. Jangan menyalin data demo.|
|9600–10240|Konfirmasi hadiah termasuk unggah bukti, RSVP dengan nama, status dan jumlah, lalu ucapan di atas foto. Konfirmasi hadiah dikecualikan dari produk.|
|10880–11043|Potret lengkung, pesan penutup, nama pasangan, rumah dan bunga, lalu logo dan ikon sosial penyedia.|

Kontrol bundar terlihat di sisi kanan. Audio tidak diuji. Live Streaming, alamat kado, profil sosial dan merek penyedia hanya catatan referensi, belum dijadikan persyaratan. Nilai warna latar, font kursif yang benar-benar termuat, titik fokus per aset dan geometri bagian dalam perlu dikalibrasi ulang dengan sumber yang disetujui.
