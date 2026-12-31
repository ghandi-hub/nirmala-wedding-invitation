# Instruksi Agent — Rework Home dan Dashboard dengan daisyUI

## Role dan batasan

Anda adalah UI/UX lead dan SvelteKit frontend implementer. Rework hanya berlaku untuk halaman non-undangan:

- home/catalog (`/` dan `/themes/*` bila relevan)
- login
- seluruh dashboard dan editor
- guest management
- halaman error/loading terkait area tersebut

Jangan mengubah tampilan undangan publik Art Sunda atau komponen theme renderer, kecuali perubahan teknis diperlukan agar route tetap berjalan.

Gunakan daisyUI sebagai component vocabulary di atas Tailwind CSS. Situs resmi daisyUI mendeskripsikannya sebagai plugin Tailwind dengan semantic component classes seperti `btn`, `card`, `input`, dan semantic colors; komponen bersifat pure CSS tanpa dependency JavaScript tambahan. Gunakan versi stabil yang kompatibel dengan repository, jangan menambahkan versi prerelease.

## Baca sebelum bekerja

1. `AGENTS.md`
2. `README.md`, `TASKS.md`
3. `docs/UI_UX_REWORK_BRIEF.md`
4. Dokumen arsitektur dan theme docs
5. `git status`, `package.json`, konfigurasi Tailwind/Vite/SvelteKit, dan seluruh route non-theme

## Target visual

Gunakan gaya daisyUI yang minimal dan elegan, bukan demo component yang ramai.

- Base: `base-100`, `base-200`, `base-content`.
- Aksen: semantic `primary`, `secondary`, `accent` yang hangat dan konsisten.
- Feedback: `info`, `success`, `warning`, `error`.
- Pilih satu tema daisyUI dasar atau custom theme ringan; dokumentasikan keputusan.
- Dashboard harus terasa seperti admin product modern: whitespace cukup, typography jelas, satu primary CTA per konteks.
- Home/catalog harus terasa seperti storefront/editorial product: hero terarah, katalog rapi, CTA tidak berlebihan.
- Jangan mencampur class warna random atau membuat setiap card memiliki style berbeda.

## Instalasi dan integrasi

- Cek apakah Tailwind sudah ada. Jika belum, pasang integrasi resmi yang kompatibel dengan SvelteKit yang telah disetujui project.
- Tambahkan daisyUI sebagai dependency versi stabil dan lockfile.
- Konfigurasi plugin melalui file Tailwind/Vite yang benar untuk stack existing.
- Jangan memasukkan daisyUI ke CSS theme Art Sunda jika tidak dibutuhkan.
- Pertahankan SSR, strict TypeScript, dan server/browser boundaries.
- Hindari JS tambahan untuk komponen yang dapat dibuat dengan class daisyUI; gunakan Svelte state hanya untuk interaksi yang memang diperlukan.

## Komponen yang harus dipakai

Prioritaskan class/component resmi daisyUI:

- `navbar`, `drawer`, `menu`, `breadcrumbs`
- `btn`, `btn-primary`, `btn-outline`, `btn-ghost`, `btn-error`
- `card`, `stat`, `badge`, `alert`
- `input`, `select`, `textarea`, `file-input`, `toggle`
- `table`, `tabs`, `pagination`
- `modal`/`dialog` yang accessible, `dropdown`, `tooltip` bila diperlukan
- `skeleton`, `loading`, `toast`/alert untuk state

Buat wrapper reusable di `src/lib/components/ui` bila pola dipakai minimal dua halaman. Jangan membuat abstraksi hanya untuk satu elemen.

## Struktur halaman

### Home/catalog

1. `navbar` sederhana: brand, navigasi ringkas, satu CTA.
2. Hero satu kolom di mobile dan dua kolom di desktop: headline, supporting copy, CTA, preview visual.
3. Value strip maksimal tiga item.
4. Theme catalog dengan toolbar filter/search dan grid preview konsisten.
5. Cara kerja maksimal tiga langkah.
6. CTA penutup dan footer.

Gunakan `card` dengan tinggi/rasio preview konsisten. Jangan menampilkan tema yang belum tersedia sebagai produk siap pakai.

### Dashboard shell

- Desktop: `drawer`/sidebar dengan `menu`, brand di atas, account di bawah.
- Mobile: `navbar` dengan tombol drawer.
- Main content satu `max-w-*` container dan padding konsisten.
- Navigasi aktif memakai `menu-active` atau indikator setara, bukan warna saja.
- Fokus keyboard dan aria-label wajib.

### Dashboard overview

Urutan: greeting/context, satu CTA “Buat undangan”, maksimal 3–4 `stat`, daftar undangan terbaru, empty state. Jangan menjejalkan detail editor ke overview.

### Invitation list

Gunakan `card`/toolbar untuk title, search/filter, dan CTA. Gunakan `table` di desktop dan list/card di mobile. Row hanya memuat title, slug, status `badge`, updated time, dan dropdown aksi.

### Invitation editor

Gunakan `tabs` atau section navigation untuk Dasar, Pasangan, Acara, Media, Cerita, Hadiah, RSVP. Header editor memuat status badge, save state, Preview, dan Publish. Form memakai `fieldset`, `label`, `input`, `textarea`, `select`, inline validation, loading, success, dan error.

### Guest management

Invitation selector, CTA Tambah tamu, table/list responsive, badge status RSVP/token, dan modal untuk create/revoke/regenerate/copy link. Token hash tidak pernah ditampilkan.

## Accessibility dan UX states

- Semua input punya label dan error message yang terhubung.
- Semua modal/drawer dapat dibuka, ditutup, dan dinavigasi keyboard.
- Gunakan `focus-visible` yang jelas.
- Jangan menyampaikan status hanya dengan warna; gunakan teks/icon.
- Sediakan loading/skeleton, empty state, success alert, error alert, disabled state.
- Pastikan motion minimal dan menghormati `prefers-reduced-motion`.
- Tidak boleh ada horizontal overflow pada 360x800.

## Acceptance criteria

- Semua halaman non-undangan menggunakan visual system daisyUI yang konsisten.
- Home dan dashboard tidak lagi tampak seperti kumpulan form/card acak.
- Primary CTA dapat ditemukan dalam kurang dari tiga detik.
- Desktop 1440x900 dan mobile 390x844 terlihat seimbang.
- `/`, `/login`, `/dashboard`, `/dashboard/invitations`, `/dashboard/invitations/[id]`, `/dashboard/guests` memiliki screenshot review.
- Tidak ada console error, hydration warning, broken image, atau overflow.
- Tampilan undangan Art Sunda tidak berubah secara visual.
- Functionality auth, upload, guest, publish, preview tetap lulus.

## Quality gate dan laporan

Jalankan:

```bash
pnpm check
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

Update `TASKS.md` dan `docs/UI_UX_REWORK_BRIEF.md`. Buat commit kecil. Laporan harus berisi file berubah, keputusan theme daisyUI, screenshot viewport, command/test result, dan known deviations. Jangan deploy atau push remote.

## Keputusan implementasi (Phase 5, selesai)

- Theme: custom `kembang` (light only, `prefersdark: false`) di `src/lib/styles/app.css` lewat `@plugin 'daisyui/theme'`. Token memakai nama variabel daisyUI 5: `--color-*`, `--radius-*`, `--size-*`, `--border`, `--depth`, `--noise`. Palet: base ivory oklch, primary terracotta, secondary sage, accent gold.
- Tanpa preflight global: `app.css` hanya import `tailwindcss/theme` diterapkan + `tailwindcss/utilities`. Reset ter-scope `.ui-app` (box-sizing, font, link) dan `body:has(.ui-app)` agar halaman undangan publik Art Sunda tidak tersentuh.
- Bundle: CSS layout client `0.*.css` ~117,7 kB berisi daisyUI + utility; `Theme.*.css` Art Sunda tetap terpisah tanpa class daisyUI.
- Guard runtime: `tests/e2e/daisyui-runtime.spec.ts` memeriksa token theme ter-resolve, computed style `.btn`/`.card`, response stylesheet, navbar/drawer, navigasi client-side, dan tidak ada link biru default.

## Known deviations

- Body tetap `Times New Roman` pada halaman undangan publik karena preflight global sengaja tidak dipakai untuk isolasi Art Sunda; theme Art Sunda mengatur font sendiri pada root thema.
- `tests/e2e/media-upload.spec.ts` gagal di lingkungan ini karena MinIO di 127.0.0.1:9000 tidak berjalan (bukan kegagalan UI rework).

## Refinement pasca-audit d1a2bb8

### Root cause kontras (bug nyata)

Token theme sudah benar, tetapi `@layer base` kita memuat `:where(.ui-app) a { color: inherit }` dan tidak ada pernyataan urutan layer. Blok base muncul sesudah output plugin daisyUI, sehingga `inherit` menang atas `.btn-primary { color: var(--btn-fg) }` dan `.menu a.active`, hasilnya teks primary gelap di atas terracotta dan menu aktif gelap di atas coklat.

Perbaikan:

1. `app.css` menambahkan `@layer theme, base, daisyui, components, utilities;` agar urutan layer eksplisit.
2. Reset `color: inherit` dihapus dari `:where(.ui-app) a` (hanya `text-decoration: inherit` yang tetap).
3. Anchor polos yang sebelumnya mengandalkan inherit diberi utility `text-base-content` eksplisit: nav home, brand sidebar, baris undangan di overview, kartu undangan mobile, dan item menu non-aktif.

### Hasil contrast check (WCAG 2.1, warna hasil render)

| Elemen | Foreground | Background | Rasio | Ambang |
| --- | --- | --- | --- | --- |
| `.btn.btn-primary` | oklch(98.5% 0.012 78) rgb(255,249,241) | oklch(52% 0.115 45) rgb(158,80,43) | 5.52:1 | AA 4.5:1 |
| `.menu a.active` sidebar | oklch(96% 0.012 78) rgb(246,241,233) | oklch(34% 0.018 62) rgb(63,54,47) | 10.49:1 | AA 4.5:1 |

Sebelum perbaikan keduanya memakai `oklch(0.28 0.021 62)` di kedua peran (sekitar 1.4:1 untuk tombol primary dan 1.2:1 untuk menu aktif), jadi gagal total.

### Refinement visual

1. Dashboard sidebar: label grup "Menu", subjudul ruang kerja, baris menu 45px (naik dari 37px), dan kartu "Alur kerja singkat" yang dijangkar ke bawah. Ruang kosong antara menu dan footer turun dari 332px ke 195px di 900px tinggi. Tidak ada item navigasi baru.
2. Home hero: padding desktop `py-20` (80px) menjadi `4.25rem` (68px), rasio pratinjau hero `4/3` menjadi `16/10`. Tinggi hero turun dari 637px ke 555px (12.9%).
3. Katalog satu tema: dirender sebagai kartu lebar `card lg:card-side` (lebar 1024px) dengan deskripsi, bukan satu sel grid 1/3 yang menyisakan dua kolom kosong. Grid 3 kolom tetap dipakai bila tema lebih dari satu.

### Guard tambahan

`tests/e2e/daisyui-runtime.spec.ts` bertambah 3 test: rasio kontras tombol primary, rasio kontras menu aktif, dan tinggi hero plus lebar kartu katalog satu tema.
