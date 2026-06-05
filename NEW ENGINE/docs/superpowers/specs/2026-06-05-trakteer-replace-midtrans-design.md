# Spec: Ganti Midtrans Donasi → Trakteer

**Date:** 2026-06-05
**Status:** Approved

## Latar Belakang

Fitur donasi sebelumnya menggunakan Midtrans Snap (payment gateway). Midtrans mensyaratkan website memiliki produk/jasa yang bisa dipesan, sehingga tidak cocok untuk portal berita seperti bogorhujan. Diganti ke Trakteer yang merupakan platform donasi kreator Indonesia tanpa persyaratan tersebut.

## Scope

- Hapus semua kode Midtrans (controller, model, config, composer dependency, routes)
- Hapus admin panel donations reporting page
- Ganti `donation_enabled` (boolean) → `trakteer_url` (string) di site settings
- Tambah tombol "Dukung Kami" di byline artikel `single.php` yang link ke Trakteer URL per site

## Database Migration

Satu migration baru:
- `DROP TABLE donations`
- `ALTER TABLE sites DROP COLUMN donation_enabled`
- `ALTER TABLE sites ADD COLUMN trakteer_url VARCHAR(255) NULL DEFAULT NULL`

## Backend (haiindonesia)

### File yang dihapus
- `app/Controllers/Api/DonationController.php`
- `app/Config/Midtrans.php`
- `app/Models/DonationModel.php`

### File yang dimodifikasi

**`app/Config/Routes.php`** — hapus 3 route:
```php
$routes->post('donations/create', ...)
$routes->post('donations/notify', ...)
$routes->get('donations', ...)         // admin route
```

**`composer.json`** — hapus dependency:
```json
"midtrans/midtrans-php": "^2.5"
```
Jalankan `composer update` setelahnya.

**`app/Models/SiteModel.php`** — di `$allowedFields`, ganti `'donation_enabled'` → `'trakteer_url'`

**`app/Controllers/Api/Admin/SitesController.php`** — di method `create` dan `update`:
- Ganti `donation_enabled` (cast to int bool) → `trakteer_url` (simpan string, strip whitespace, boleh null/empty)

**`app/Views/single.php`** — di `article-byline` div, setelah blok editor_name, tambahkan:
```php
<?php if (!empty($site['trakteer_url'])): ?>
<span class="dot" aria-hidden="true">·</span>
<a href="<?= esc($site['trakteer_url']) ?>"
   target="_blank"
   rel="noopener noreferrer"
   class="article-byline-trakteer">Dukung Kami</a>
<?php endif ?>
```
Tombol hanya render jika `trakteer_url` diisi di site settings. Variabel `$site` selalu tersedia di semua views via `BaseController::render()`.

## Admin Panel

### File yang dihapus
- `src/api/endpoints/donations.ts`
- `src/pages/donations/DonationsPage.tsx`
- `src/routes/_auth/donations/index.tsx`

### File yang dimodifikasi

**`src/api/endpoints/sites.ts`** — di interface `Site`:
- Hapus `donation_enabled: boolean`
- Tambah `trakteer_url: string | null`

**`src/pages/sites/SiteFormPage.tsx`**:
- Default form state: ganti `donation_enabled: false` → `trakteer_url: ''`
- Data load: ganti `donation_enabled: !!siteData.donation_enabled` → `trakteer_url: siteData.trakteer_url ?? ''`
- UI: ganti toggle switch "Fitur Donasi" → input teks label "URL Trakteer", placeholder `https://trakteer.id/username`
- Submit payload: ganti `donation_enabled` → `trakteer_url` (kirim string, empty string = tidak aktif)

**`src/components/layout/LabelPanel.tsx`** — hapus entry:
```ts
{ to: '/donations', icon: '💝', label: 'Donasi' }
```

**`src/routeTree.gen.ts`** — akan di-regenerate otomatis dengan `npm run generate` (TanStack Router) setelah route file dihapus.

## Public Site — Tampilan Byline

```
[Avatar] Nama Author  ·  2 jam lalu  ·  Editor: Budi  ·  Dukung Kami
```

- Link "Dukung Kami" hanya tampil jika site memiliki `trakteer_url` yang diisi
- `target="_blank" rel="noopener noreferrer"` — buka tab baru
- Styling menggunakan class `article-byline-trakteer` — bisa di-style seperti inline link biasa

## Out of Scope

- Styling khusus tombol "Dukung Kami" (mengikuti style link byline yang sudah ada)
- Trakteer embed widget (script JS) — tidak digunakan, cukup link biasa
- Halaman donasi dedicated di public site
- Tracking/analytics donasi (semua di dashboard Trakteer)
