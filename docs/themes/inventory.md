# Inventaris katalog dan persetujuan tema

Audit baca-saja pada 30 Desember 2026 terhadap [Galeri Undangan Official](https://galeriundanganofficial.com/). Respons HTML publik HTTP 200. **75 kartu undangan** ditemukan dalam tiga kategori. Panel keempat berisi materi Story IG. Jumlah kartu tidak mengukur jumlah desain unik, demo aktif, atau tema yang boleh digunakan.

## Tema yang diizinkan

| Nama dan ID | Kategori | Demo acuan | Aset | Audit | Implementasi | Persetujuan |
| --- | --- | --- | --- | --- | --- | --- |
| Art Sunda · `art-sunda` | Art Adat, kartu 37 | [Lihat pertama](https://web.galeriundanganofficial.com/art-sunda/?to=Yogi+dan+Siska#) | Visual dan gerak diizinkan pemilik. Paket sumber belum ada di folder proyek saat audit awal. Audio terpisah. | Kartu dan target cocok. Rincian di [referensi](art-sunda/reference.md), [gerak](art-sunda/animation-spec.md), [aset](art-sunda/assets.md) dan [QA](art-sunda/qa.md). | Renderer 1.0.0 tersedia dalam demo lokal | Phase 2 dijalankan. Penerimaan visual belum dilakukan. |
| Art Sunda Blue · `art-sunda-blue` | Art Adat | Permintaan pemilik | Ilustrasi danau dan video orisinal | [Spesifikasi](art-sunda-blue.md) | Renderer mandiri 1.0.0 | Menunggu tinjauan pemilik |

Kartu Art Sunda menampilkan pratinjau, bonus templat IG, angka 350 K dan Rp149.000. Tautan pertama menuju demo yang ditentukan pemilik. Tautan kedua berlabel sama menuju `/art-sunda-2026/` dalam bagian RSVPKIT. Kartu sebelumnya, Sunda Maroon, mengarah ke `/art-sunda-merah-2/`. Keduanya di luar izin implementasi yang diterima.

## Cakupan pengamatan

| Panel | Unit teramati | Rincian menurut urutan katalog |
| --- | ---: | --- |
| Art Adat | 40 kartu | Jawa 13, Palembang 3, Banjar 1, Batak termasuk Karo 5, Mandailing 1, Chinese 3, Bali 1, Minang 3, Toraja 1, Melayu 2, Lampung 2, Sunda 2, Bugis 2, Aceh 1 |
| Art Non Adat | 13 kartu | Islamic, Sakura, Soft, Asia, Flow, Lovely, Kyra, Devola, Garden, Pink Castle, Melody, Silva, Castle 2 |
| Tema Exclusive | 22 kartu | Saci, Monoch, Loly, Moran, Maca, Tera, Zan, Dona, Gold, Maroon, Yora, Desma, Alwi, Tumb, Tar, Yur, Fizan, Ratna, Kusuma, Tanpa Foto, Elegan Class, Elegan Titanic |
| Story IG | 39 judul | Ada label berulang. Tidak ada tautan dalam panel. Dihitung terpisah dari undangan. |

Nama dikelompokkan atau dipendekkan untuk pencarian. Semua entri selain Art Sunda hanya dicatat dari katalog. Aset dan demo individualnya belum diaudit, belum disetujui, belum diimplementasikan, serta belum masuk registri.

## Cara memeriksa ulang

1. Baca halaman utama dan cocokkan urutan empat pilihan kategori dengan anak langsung `.eae-cs-content-wrapper > div` pada HTML. Penghitungan meliputi panel yang tersembunyi pada pemuatan awal.
2. Pada tiga panel undangan, hitung satu kartu per tautan Order di kolom judul desain. Cocokkan jumlah tautan panel dengan 160, 52 dan 84. Sebanyak 73 kartu punya empat tautan masing-masing, sedangkan Elegan Class dan Elegan Titanic hanya punya dua. Di panel keempat hitung elemen `h2`.
3. Periksa tujuan tautan Lihat pada kartu yang dipilih. Jangan membuka tautan pemesanan atau dasbor pihak ketiga. Audit struktur ini tidak menguji transaksi, klaim promosi, perilaku tab interaktif, atau ketersediaan seluruh demo.

## Implikasi untuk produk

Gunakan kategori, gambar pratinjau, nama dan tombol demo dengan label yang membedakan varian. Tampilkan hanya kategori yang memiliki tema terdaftar dan disetujui. Gunakan data registri dan aset lokal. Harga, pemesanan WhatsApp, layanan RSVPKIT, fotobooth dan materi Story IG tidak menjadi dependensi MVP. RSVP akan memakai layanan bersama aplikasi sendiri.
| Sekar Arum · `anselma` | Romantis | Referensi [Ansel & Varo](https://anselvaro.katsudoto.id/554904?mode=DREAMBOARD) | Ilustrasi dan bingkai lokal | [Audit](anselma.md) | Renderer 1.0.0 | Menunggu tinjauan pemilik |

| Larasati · `larasati` | Art Adat | [Kinanti & Adimas](https://kinantiadimas.katsudoto.id/968513) | Aset lokal atas izin pemilik | [Audit](larasati/reference.md) | 1.0.0 | Menunggu tinjauan |
