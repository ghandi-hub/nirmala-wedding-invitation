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
