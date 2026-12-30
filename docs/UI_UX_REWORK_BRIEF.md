# UI/UX Rework Brief — Home dan Dashboard

## Tujuan

Rapikan halaman home/catalog dan dashboard agar terasa seperti produk wedding invitation yang premium, tenang, konsisten, dan mudah dipakai. UI tidak boleh terasa seperti kumpulan card/form yang ditempel acak.

Prioritas: pengguna selalu tahu sedang berada di mana; satu tindakan utama terlihat jelas; informasi dikelompokkan; mobile-first; dashboard memiliki bahasa visual brand yang hangat dan elegan.

## Prinsip visual bersama

- Satu container utama, maksimum 1180–1240px, dengan padding konsisten.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px.
- Batasi radius, border, shadow, dan warna aksen. Jangan memberi setiap card gaya berbeda.
- Maksimal dua jenis font UI. Heading boleh serif display; body/control sans-serif.
- Warna dasar ivory/cream, teks coklat gelap, aksen terracotta/gold; kontras WCAG AA.
- Hierarki tombol: primary, secondary, ghost, danger.
- Icon harus membantu dan memiliki accessible name.
- Hindari gradient berlebihan, emoji sebagai icon utama, dan teks uppercase panjang.
- Dashboard memakai transition 150–220ms; tanpa animasi dekoratif berat.

## Home/catalog

Header sederhana (logo, navigasi, CTA), hero satu pesan utama dengan satu CTA utama, value strip pendek, katalog tema dengan filter jelas, tiga langkah cara kerja, CTA penutup, dan footer ringkas.

Mobile wajib satu kolom, CTA mudah dijangkau, filter menjadi horizontal scroll/bottom sheet, dan tidak boleh horizontal overflow. Preview tema harus memiliki rasio/tinggi konsisten. Art Sunda boleh ditonjolkan sebagai tema unggulan, tetapi jangan mengklaim tema yang belum tersedia.

## Dashboard shell

- Desktop memakai sidebar tetap: brand, Ringkasan, Undangan, Tamu, Pengaturan, account area.
- Mobile memakai top bar/drawer yang ringkas; jangan memaksa sidebar desktop menyempit.
- Item aktif memiliki indikator selain perubahan warna.
- Main content memakai satu container dan alignment konsisten.

## Dashboard home

Urutan: greeting/workspace context, satu CTA “Buat undangan”, maksimal tiga/empat KPI, daftar undangan terbaru, lalu empty state bila belum ada data. Jangan menampilkan semua detail sekaligus.

## Invitation list

Page title, deskripsi, dan CTA berada sejajar. Search/filter/status berada dalam satu toolbar responsif. Desktop boleh tabel; mobile berubah menjadi list/card. Row hanya memuat judul, slug, status, waktu update, dan menu aksi. Aksi destructive dipisahkan dan dikonfirmasi.

## Invitation editor

Header menampilkan judul, status, save state, Preview, Publish. Kelompokkan form menjadi Dasar, Pasangan, Acara, Media, Cerita, Hadiah, RSVP. Gunakan section navigation bila panjang. Sediakan helper text, validasi inline, loading, success, error. Upload media memiliki batas file, preview, alt text, dan posisi.

## Guest management

Header memiliki invitation selector dan CTA “Tambah tamu”. List menampilkan nama, batas hadir, status RSVP, status token, dan aksi. Link personal ditampilkan dalam dialog setelah dibuat dengan tombol Copy link. Revoke/regenerate memakai confirmation dialog. Jangan tampilkan token hash.

## Komponen dan state wajib

Gunakan komponen reusable untuk Button, Input, Select, Textarea, Card, Badge, Dialog, Alert/Toast, EmptyState, Table/List, dan Skeleton bila sudah ada. Setiap komponen relevan harus memiliki hover, focus-visible, disabled, loading, dan error state. Submit tidak boleh diam-diam gagal.

## Acceptance criteria

- Tidak ada card tanpa grouping atau alignment acak.
- Semua halaman memiliki max-width, spacing, dan hierarchy konsisten.
- Mobile 360x800 tidak overflow horizontal.
- Desktop 1440x900 tidak terlalu kosong/padat.
- Primary CTA ditemukan kurang dari tiga detik.
- Status dibedakan tanpa hanya mengandalkan warna.
- Tidak ada console error, broken image, atau hydration warning.
- Ambil screenshot review `/`, `/dashboard`, `/dashboard/invitations`, `/dashboard/invitations/[id]`, `/dashboard/guests` pada 390x844 dan 1440x900.

## Batasan

Pertahankan SvelteKit, TypeScript, CSS scoped, dan route yang ada. Jangan mengubah visual Art Sunda public invitation secara sembarangan. Jangan menghapus fungsi, memakai screenshot/iframe sebagai UI, atau menambah library UI besar tanpa approval.

Agent wajib melaporkan file berubah, keputusan visual, viewport yang diuji, hasil `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, dan known deviations.
