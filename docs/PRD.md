# PRD · platform undangan pernikahan Indonesia

Ruang lingkup mengikuti [AGENTS.md](../AGENTS.md). Rencana pelaksanaan menunggu persetujuan. Tujuan MVP adalah agar admin dapat menerbitkan undangan yang dapat disunting dan tamu dapat merespons dari ponsel. Art Sunda menjadi tema pertama. Bahasa publik id-ID.

| Pengguna | Alur utama | Bukti penerimaan |
|---|---|---|
| Pengunjung | Telusuri katalog per kategori dan buka demo | Hanya tema yang disetujui terlihat, demo memakai data fiktif dan tidak mencatat respons |
| Pemilik/admin | Masuk, buat draft, pilih tema, edit pasangan, acara, foto, cerita, hadiah dan penutup, lihat pratinjau lalu terbitkan | Draft tertutup, hasil pratinjau dan publik memakai renderer sama, perubahan tema mempertahankan konten, kegagalan simpan terlihat |
| Admin | Kelola daftar tamu, buat tautan personal, tinjau RSVP, moderasi ucapan, tarik publikasi atau arsipkan | Ringkasan sesuai jumlah hadir terbaru, ucapan menunggu persetujuan, akses lintas workspace ditolak, tautan publik berhenti bekerja setelah publikasi ditarik |
| Tamu | Buka tautan, baca sapaan, buka sampul, kendalikan audio bila tersedia, lihat profil, hitung mundur, jadwal akad/resepsi dan acara tambahan, peta dan kalender | Nama di URL hanya teks, waktu mengikuti zona acara, hitung mundur berhenti di nol, tidak ada audio sebelum interaksi |
| Tamu | Lihat galeri dan cerita, salin rekening opsional, kirim RSVP dengan token dan ucapan, baca penutup | Bagian kosong disembunyikan, tidak ada transfer, status salin dan kirim akurat, pengiriman ulang tidak menggandakan jumlah |

Usulan aturan terbit memerlukan dua profil, minimal satu acara valid dengan zona waktu dan lokasi, slug unik serta tema dan aset wajib yang siap. Tolak publikasi dengan pesan per bidang jika syarat gagal. Metadata berbagi memakai judul dan gambar publik tanpa identitas tamu. Usulan hapus melalui arsip agar data dapat dipulihkan.

## Batas dan mutu

Tidak termasuk layanan mandiri pelanggan, langganan, pembayaran, komisi, verifikasi hadiah, unggah bukti, pengiriman WhatsApp otomatis, otomatisasi domain, impor data nyata atau tema lain tanpa izin. [Inventaris](themes/inventory.md) membedakan temuan katalog dan fitur produk.

Rilis memerlukan isolasi workspace dan seluruh pemeriksaan [rencana kerja](../TASKS.md), navigasi keyboard dan sentuh, gerak minimal, penanganan jaringan gagal serta persetujuan visual manual. Target persentil ke-75 bila data lapangan tersedia adalah LCP ≤2,5 detik, CLS ≤0,1 dan INP ≤200 ms. Jangan menyimpulkan hasil lapangan dari lab.
