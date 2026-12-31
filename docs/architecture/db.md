# Rancangan PostgreSQL

## Akun Google

Migrasi 0010 menambahkan `users.google_subject` unik untuk identitas Google yang terverifikasi. Akun Google boleh memiliki `password_hash` kosong (NULL). Setiap akun wajib punya setidaknya satu metode masuk. Email tetap unik, tanpa penautan otomatis ke akun lokal. Pendaftaran membuat pengguna, workspace, keanggotaan owner dan sesi dalam satu transaksi.

Fondasi Phase 1 diterapkan dalam [migrasi awal](../../drizzle/0000_foundation.sql). Aturan transaksi editor dan respons berikut menjadi target fase aplikasi. PostgreSQL menjadi sumber kebenaran untuk konten, kepemilikan, sesi, dan status publikasi. Berkas disimpan di object storage privat. Kode renderer dan skema pengaturan versi tema tetap di registry aplikasi.

## Konvensi

- Gunakan `id uuid` sebagai primary key kecuali disebutkan lain. Kolom wajib memakai `NOT NULL`. Tanda `?` di bawah berarti boleh null. Teks wajib tidak boleh kosong setelah trim. Semua waktu absolut termasuk `created_at` dan `updated_at` bertipe `timestamptz`. Nomor rekening disimpan sebagai teks agar nol awal terjaga.
- Semua referensi memakai foreign key (FK). Hapus induk dibatasi dengan RESTRICT untuk konten bisnis. Cabut sesi dan akses pratinjau ketika hak pengguna berubah. Penghapusan undangan dari dashboard diusulkan berupa arsip dengan `deleted_at`, slug tetap dicadangkan agar tautan lama tidak berpindah pemilik. Kebijakan pemusnahan permanen perlu persetujuan pemilik sebelum produksi.
- Batasi panjang dan validasi struktur di server dengan Zod. Gunakan CHECK untuk rentang, status, dan konsistensi dalam satu baris. Invarian lintas baris diperiksa melalui FK, UNIQUE, dan transaksi. Lihat [aturan constraint PostgreSQL](https://www.postgresql.org/docs/current/ddl-constraints.html).

## Identitas dan akses

| Tabel | Kolom inti dan aturan |
| --- | --- |
| users | email_normalized UNIQUE, password_hash, disabled_at? |
| workspaces | name |
| memberships | PK (workspace_id, user_id), role dalam owner atau admin. Keduanya boleh mengelola undangan dalam ruang kerjanya. Pengaturan anggota dibatasi untuk owner. |
| sessions | user_id, token_hash UNIQUE, expires_at, revoked_at?. Masa berlaku harus berakhir setelah waktu pembuatan. |
| preview_grants | workspace_id, invitation_id, session_id, token_hash UNIQUE, expires_at, revoked_at?. FK gabungan ke invitations dan FK ke sessions. |

Server hanya menyimpan hash dari token acak berentropi tinggi. Setiap akses dashboard harus menyertakan keanggotaan aktif melalui sesi yang valid dan workspace sumber daya. Periksa ulang pada setiap mutasi dan pembacaan media privat. Pratinjau juga memerlukan grant yang masih berlaku untuk sesi dan undangan tersebut. Usulan umur grant 15 menit, dibatasi umur sesi. Pratinjau hanya baca. Jangan menyimpan token mentah dalam log atau menaruh data personal dalam cache bersama.

## Tema dan undangan

| Tabel | Kolom inti dan aturan |
| --- | --- |
| themes | slug UNIQUE, enabled boolean. Hanya slug yang disetujui di registry. |
| theme_versions | theme_id, version, selectable boolean, UNIQUE (theme_id, version). Versi yang masih dirujuk harus tetap dapat dirender. |
| invitations | workspace_id, slug UNIQUE, title, closing_text?, theme_version_id, status dalam draft atau published, published_at?, deleted_at?, rsvp_enabled boolean, wishes_enabled boolean, revision integer positif. UNIQUE (workspace_id, id). |
| invitation_theme_settings | PK (invitation_id, theme_version_id), settings jsonb berupa objek yang divalidasi dengan skema versi terkait. Jika baris belum ada, gunakan default manifest. |
| invitation_partners | invitation_id, position dalam 1 atau 2, display_name, full_name?, profile?, family_text?. UNIQUE (invitation_id, position). |
| invitation_events | invitation_id, kind dalam akad, resepsi, other, title, starts_at, ends_at?, time_zone default Asia/Jakarta, venue, address, map_url?. Akhir acara harus lebih lambat dari awal jika diisi. |
| invitation_stories | invitation_id, position, title, body, occurred_on? bertipe date. UNIQUE (invitation_id, position). |
| gift_accounts | invitation_id, position, provider, account_name, account_number, visible boolean default false. UNIQUE (invitation_id, position). Hanya tampil dan salin. |

Slug berupa huruf kecil ASCII, angka, dan tanda hubung antarsegmen, panjang usulan 1–80. CHECK memastikan published memiliki published_at dan tidak diarsipkan, sedangkan draft memiliki published_at null. Saat membatalkan publikasi atau mengarsipkan, kosongkan published_at dan ubah status ke draft. Bacaan publik selalu memfilter status published dan deleted_at null.

Konversi input waktu lokal dengan zona IANA yang tervalidasi, tolak waktu ambigu tanpa pilihan offset. Simpan nama zona per acara karena [timestamptz tidak menyimpan zona asal](https://www.postgresql.org/docs/current/datatype-datetime.html). Urutkan acara berdasarkan starts_at lalu id. Usulan hitung mundur menargetkan acara pertama, berhenti di nol.

## Media dan tamu

Semua tabel di bawah memiliki invitation_id wajib. Masing-masing media_assets, invitation_partners, invitation_stories dan guests memiliki UNIQUE (invitation_id, id) untuk target FK gabungan.

| Tabel | Kolom inti dan aturan |
| --- | --- |
| media_assets | object_key UNIQUE, mime_type, size_bytes positif, width?, height?, status dalam pending, ready, rejected. Hanya ready yang boleh ditampilkan. |
| invitation_media | asset_id, role dalam cover, profile, gallery, story, audio, social, position, alt_text?, partner_id?, story_id?. FK gabungan dengan invitation_id untuk aset dan pemilik profil atau cerita. CHECK mewajibkan partner_id hanya untuk profile dan story_id hanya untuk story. UNIQUE (invitation_id, role, position). Indeks unik parsial untuk satu cover, audio dan social per undangan dan satu profile per pasangan individu. |
| guests | display_name, token_hash UNIQUE, revoked_at?, max_attendees integer positif. Untuk menerbitkan ulang tautan tanpa menyimpan token asli, rotasi token dan nyatakan tautan lama tidak berlaku. |
| rsvps | guest_id, attending boolean, attendee_count integer, UNIQUE (invitation_id, guest_id), FK gabungan ke guests. Jika hadir jumlah positif, jika absen nol. |
| rsvp_requests | guest_id, request_id uuid, attending, attendee_count, accepted_at. PK (invitation_id, guest_id, request_id), FK gabungan ke guests. Catatan hasil untuk pengulangan permintaan. |
| wishes | guest_id?, display_name, body, status dalam pending, approved, rejected dengan default pending, moderated_by? FK users, moderated_at?. FK gabungan ke guests bila terisi. Hanya approved tersedia di publik. |

Gunakan indeks B-tree pada FK yang belum tercakup awalan indeks lain, terutama memberships (user_id, workspace_id), sessions (user_id), invitations (workspace_id, status), invitation_events (invitation_id, starts_at), wishes (invitation_id, status, created_at), serta expires_at pada sesi dan grant untuk pembersihan. Hindari duplikasi indeks UNIQUE. Tinjau rencana kueri dengan data uji sebelum menambah indeks.

## Transaksi dan pengujian

1. **Editor dan publikasi.** Periksa keanggotaan, kunci baris undangan dan cocokkan revision. Tolak konflik dengan 409. Simpan perubahan terkait secara atomik dan naikkan revision. Sebelum publikasi pastikan dua profil, minimal satu acara, tema valid dan media wajib siap. Ganti tema dengan mengubah referensi versi dan pengaturan tujuan saja. Beri tahu editor jika fitur tidak didukung. Jangan menghapus data bersama.
2. **RSVP.** Parameter to hanya untuk tampilan. Dalam satu transaksi, kunci undangan untuk baca bersama lalu baris tamu untuk pembaruan, periksa publikasi, fitur, token aktif dan batas jumlah. Untuk request_id yang sudah ada, kembalikan hasil sebelumnya jika payload sama atau 409 jika berbeda. Permintaan baru mencatat hasil dan [melakukan upsert](https://www.postgresql.org/docs/current/sql-insert.html) berdasarkan pasangan undangan dan tamu. Respons sukses hanya setelah commit. Uji klik ganda, retry lama setelah perubahan baru, dua penulis serentak, pencabutan token dan pembatalan publikasi.
3. **Media.** Daftarkan pending, unggah privat, periksa ukuran, signature dan metadata, lalu tandai ready. Jika gagal, tolak dan rekonsiliasi objek yatim. Transaksi SQL tidak meliputi object storage.
4. **Migrasi.** Phase 1 mendefinisikan skema Drizzle bertahap sesuai modul aktif. Urutan dependensi ialah identitas dan tema, undangan dan konten, lalu akses pratinjau, media dan interaksi. Hasilkan SQL dengan Drizzle Kit, tinjau perubahan dan indeks, simpan di `drizzle/`, uji pada PostgreSQL kosong dan dari versi sebelumnya. Gunakan satu proses migrasi, koneksi privat, pool terbatas, kueri berparameter. Jangan menulis ulang migrasi terpakai. Perubahan destruktif memerlukan persetujuan dan verifikasi pemulihan cadangan.
5. **Fixture terisolasi.** Siapkan dua workspace dengan admin berbeda, slug fiktif tetap, undangan draft, terbit dan arsip, acara lintas zona, akun hadiah dummy, serta ucapan dengan tiga status. Uji FK lintas undangan, akses lintas workspace, grant kedaluwarsa, penolakan draft, rollback saat editor gagal dan pergantian tema tanpa kehilangan data. Tolak seed bila target bukan basis data lokal atau pengujian yang diizinkan.

# Penyimpanan Studio Editor

`invitations.studio_draft` menyimpan dokumen editor lengkap, termasuk isian yang belum lengkap atau belum digunakan oleh Art Sunda. Saat disimpan, data yang siap ditampilkan diproyeksikan ke tabel pasangan, acara, cerita, hadiah, dan relasi media dalam satu transaksi dengan pemeriksaan revisi dan keanggotaan workspace. Dokumen draft tetap menjadi sumber isian editor saat dibuka kembali.

`media_assets.original_name` menyimpan nama berkas untuk daftar musik. Berkas tetap disimpan di MinIO. Aset yang belum terhubung ke undangan terbit hanya dapat dibaca anggota workspace pemilik.

