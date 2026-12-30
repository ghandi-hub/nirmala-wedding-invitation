# Art Sunda — asal dan kesiapan aset

Pemilik mengizinkan reproduksi desain, aset visual dan gerak Art Sunda sesuai AGENTS.md. [Demo](https://web.galeriundanganofficial.com/art-sunda/?to=Yogi+dan+Siska) dan [CSS halaman](https://web.galeriundanganofficial.com/wp-content/uploads/elementor/css/post-102456.css?ver=1789096759) memuat rujukan berikut. Jalur sumber relatif terhadap https://web.galeriundanganofficial.com/wp-content/uploads/ dan hanya untuk audit. Tujuan relatif terhadap static/themes/art-sunda/ adalah usulan. Belum ada paket lokal, pemeriksaan integritas atau persetujuan akhir per berkas.

| Sumber teramati | Tujuan atau tindakan | Kebutuhan |
|---|---|---|
| 2025/10/CVR-SUNDA.jpg | images/cover.jpg | Prioritas cover, verifikasi posisi dan crop |
| 2025/08/wayang-johan-610x1024.png, 2025/09/jawa-988x1024.png, 2025/10/bunga-minang.png | ornaments/ dengan nama asal | Dekorasi, pertahankan transparansi, cek varian asli |
| 2025/02/background-8.jpg, 2025/10/SUNDA-1.jpg, SUNDA-8.jpg, SUNDA-11.jpg (dua terakhir di direktori Oktober yang sama) | backgrounds/ | Konfirmasi pemakaian per breakpoint |
| 2026/01/SUNDA-12.jpg, 2026/02/SUNDA-REV-1.jpg dan 2026/02/SUNDA-REV-2.jpg | backgrounds/ | Latar statis atau slideshow, cek lapisan |
| 2025/10/SUNDA-2.jpg hingga SUNDA-10.jpg, x-SUNDA-7.jpg dan xxSUNDA-8.jpg | Pisahkan dekorasi dari media undangan di penyimpanan pemilik | Referensi gambar HTML dan galeri, sebagian juga dipakai untuk latar. Gunakan fixture fiktif untuk foto personal |
| 2025/02/Logokuw.png dan varian cropped-cropped-Logoku-update-3 | Kecualikan sampai identitas merek disetujui | Logo dan ikon situs |
| CSS font-family | fonts/ setelah verifikasi lisensi web dan bobot | charlotte, alice, Abhaya Libre, Cormorant Infant, Cormorant, Lora, Pinyon Script, Playfair Display, Poppins, Roboto. Deklarasi belum membuktikan font berhasil dimuat |
| Elemen #song | Tidak diambil. Gunakan audio dari pemilik dengan hak sesuai atau karya orisinal/domain publik yang memenuhi aturan proyek | Opsional, sembunyikan kontrol jika kosong |

## Sebelum integrasi

1. Minta ekspor template dan paket visual asli, berkas font beserta lisensi, pilihan merek dan audio bila diinginkan. Cocokkan nama dengan peran aktual termasuk ikon dan varian responsif. Catat pengganti yang disetujui.
2. Untuk setiap berkas simpan ID, versi tema, pemberi izin, tanggal dan bukti izin, asal, jalur lokal, ukuran, dimensi, jenis, hash integritas, derivatif dan status wajib/opsional. Tahan aset yang haknya belum jelas. Pisahkan media privat dari direktori publik.
3. Optimalkan varian WebP/AVIF setelah perbandingan crop. Prioritaskan cover, muat galeri saat mendekati layar. Uji tanpa koneksi ke situs referensi, periksa gambar gagal, fallback font, dan bagian opsional kosong.

## Integrasi Phase 2 · Art Sunda 1.0.0

Aset lokal di static/themes/art-sunda/. Izin visual dari pemilik dalam AGENTS.md, audit 30 Desember 2026. Pemetaan aktual menggantikan jalur usulan di atas. Tidak ada foto pribadi, audio, logo penyedia atau tautan runtime ke demo sumber.

| Sumber relatif dari uploads/ | Hasil | Peran |
|---|---|---|
| 2026/02/SUNDA-REV-2.jpg | cover.webp | Sampul wajib dan latar lembut |
| 2026/02/SUNDA-REV-1.jpg | land.webp | Lanskap utama wajib |
| 2025/09/jawa-988x1024.png | wayang.png | Gunungan emas opsional |
| 2025/10/bunga-minang.png | flowers.webp | Ornamen foto opsional |
| ImageGen bawaan, lembar 3×3 | photo-1.jpg hingga photo-9.jpg | Foto fiktif khusus demo, 412×412 per potongan. Jangan gunakan sebagai foto pelanggan. |

Font lokal via paket @fontsource/playfair-display Latin 500 dan 700 serta @fontsource/pinyon-script Latin 400 dengan lisensi OFL dari paket. Pinyon Script menggantikan sebagian tipografi kursif sumber. Prompt ImageGen berikut menghasilkan lembar foto fiktif.

> Create a single photographic contact sheet, perfectly square 3 x 3 grid, nine equally sized square photos flush edge to edge, no margins, no borders, no text. Indonesian Sundanese engagement editorial photography, same fictional adult couple age 28 throughout, warm dark brown tailored beskap jacket with batik head wrap groom, ivory hijab bride with traditional elegant champagne kebaya, gold embroidery, muted grey warm studio cyclorama, large burgundy and dusty blue floral arrangement. Professional soft natural lighting. Top left couple standing facing camera together waist up with some headroom, top middle solo bride, top right solo groom. Middle and bottom rows varied romantic couple poses sitting standing, bouquet, rings detail, side by side, smiles looking at each other, formal and tasteful. Consistent faces, outfits. Exactly 9 equal tiles.

Ukuran hasil dan SHA-256 dapat diverifikasi lewat [inventaris berkas](assets.json).

Video latar dekoratif dari 2026/02/SUNDA-REV-1.mp4 di direktori uploads sumber, izin visual Art Sunda. Satu track video H.264 tanpa audio, 1080×1920, 10,88 detik. Derivatif lokal opening.mp4 540×960 dengan faststart, opsional dengan land.webp sebagai cadangan. Font judul pembukaan dari @fontsource/cormorant-infant Latin 700 (OFL).
