# Trakteer Replace Midtrans Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganti payment gateway Midtrans dengan Trakteer link — hapus semua kode donasi lama, tambah field `trakteer_url` per site, dan tampilkan tombol "Dukung Kami" di byline artikel.

**Architecture:** Trakteer tidak butuh backend integration — cukup simpan URL Trakteer per site di tabel `sites`, lalu render link di byline artikel. Semua kode Midtrans (controller, model, config, composer dep, routes) dihapus. Admin panel donations page dihapus, diganti field teks di Site Settings form.

**Tech Stack:** PHP/CodeIgniter 4 (backend), React/TypeScript + TanStack Router (admin panel), MySQL (database), Vite + TanStackRouterVite plugin (auto-generates routeTree.gen.ts on build)

---

## File Map

**Dihapus:**
- `haiindonesia/app/Controllers/Api/DonationController.php`
- `haiindonesia/app/Config/Midtrans.php`
- `haiindonesia/app/Models/DonationModel.php`
- `admin-panel/src/api/endpoints/donations.ts`
- `admin-panel/src/pages/donations/DonationsPage.tsx`
- `admin-panel/src/routes/_auth/donations/index.tsx`

**Dimodifikasi:**
- `database/migrations/001_create_all_tables.sql` — update skema site + hapus donations table
- `haiindonesia/app/Config/Routes.php` — hapus 3 donation routes
- `haiindonesia/composer.json` — hapus midtrans/midtrans-php
- `haiindonesia/app/Models/SiteModel.php` — ganti donation_enabled → trakteer_url
- `haiindonesia/app/Controllers/Api/Admin/SitesController.php` — ganti handling donation_enabled → trakteer_url
- `haiindonesia/app/Views/single.php` — tambah tombol Dukung Kami di byline
- `admin-panel/src/api/index.ts` — hapus donations exports
- `admin-panel/src/api/endpoints/sites.ts` — ganti donation_enabled → trakteer_url
- `admin-panel/src/pages/sites/SiteFormPage.tsx` — ganti toggle → input teks trakteer_url
- `admin-panel/src/components/layout/LabelPanel.tsx` — hapus sidebar entry Donasi

**Auto-regenerated:**
- `admin-panel/src/routeTree.gen.ts` — regenerated oleh TanStackRouterVite saat `npm run build`

---

## Task 1: Database — Migration SQL

**Files:**
- Modify: `database/migrations/001_create_all_tables.sql:33` (sites table)
- Create: `database/migrations/002_trakteer_replace_donations.sql`

- [ ] **Step 1: Buat migration file untuk database yang sudah berjalan**

Buat file `database/migrations/002_trakteer_replace_donations.sql`:

```sql
-- Migration 002: Replace Midtrans donations with Trakteer URL
-- Run this on existing databases.

-- 1. Drop donations table
DROP TABLE IF EXISTS `donations`;

-- 2. Replace donation_enabled column with trakteer_url
ALTER TABLE `sites`
  DROP COLUMN `donation_enabled`,
  ADD COLUMN `trakteer_url` VARCHAR(255) NULL DEFAULT NULL
    COMMENT 'URL Trakteer per site untuk tombol Dukung Kami'
    AFTER `site_adsense_id`;
```

- [ ] **Step 2: Update 001_create_all_tables.sql untuk fresh install**

Di `database/migrations/001_create_all_tables.sql` baris 33, ganti:
```sql
  `donation_enabled` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Toggle fitur Dukung Kami per website',
```
Menjadi:
```sql
  `trakteer_url` VARCHAR(255) NULL DEFAULT NULL COMMENT 'URL Trakteer per site untuk tombol Dukung Kami',
```

Cari dan hapus seluruh blok donations table (baris 395–417):
```sql
-- 16. donations
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `donations` (
  ...
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- [ ] **Step 3: Jalankan migration di database**

```bash
mysql -u root -p nama_database < "database/migrations/002_trakteer_replace_donations.sql"
```

Verifikasi:
```sql
SHOW TABLES LIKE 'donations';        -- harus: empty result
SHOW COLUMNS FROM sites LIKE 'trakteer_url';  -- harus: ada kolom trakteer_url VARCHAR(255)
SHOW COLUMNS FROM sites LIKE 'donation_enabled';  -- harus: empty result
```

- [ ] **Step 4: Commit**

```bash
git add database/migrations/002_trakteer_replace_donations.sql database/migrations/001_create_all_tables.sql
git commit -m "db: replace donation_enabled+donations table with trakteer_url"
```

---

## Task 2: Backend — Hapus File Midtrans + Routes + Composer

**Files:**
- Delete: `haiindonesia/app/Controllers/Api/DonationController.php`
- Delete: `haiindonesia/app/Config/Midtrans.php`
- Delete: `haiindonesia/app/Models/DonationModel.php`
- Modify: `haiindonesia/app/Config/Routes.php:105-106,126-127`
- Modify: `haiindonesia/composer.json`

- [ ] **Step 1: Hapus 3 file Midtrans/donasi**

```bash
rm "haiindonesia/app/Controllers/Api/DonationController.php"
rm "haiindonesia/app/Config/Midtrans.php"
rm "haiindonesia/app/Models/DonationModel.php"
```

- [ ] **Step 2: Hapus donation routes dari Routes.php**

Di `haiindonesia/app/Config/Routes.php`, hapus blok admin route (baris 105–106):
```php
    // Donations
    $routes->get('donations', 'Api\DonationController::index');
```

Hapus juga 2 public API routes (baris 126–127):
```php
    $routes->post('donations/create', 'Api\DonationController::create');
    $routes->post('donations/notify', 'Api\DonationController::notify');
```

- [ ] **Step 3: Hapus midtrans dari composer.json**

Di `haiindonesia/composer.json`, hapus baris:
```json
"midtrans/midtrans-php": "^2.5",
```

- [ ] **Step 4: Jalankan composer update**

```bash
cd haiindonesia && composer update
```

Expected: `midtrans/midtrans-php` dihapus dari vendor. Tidak ada error.

- [ ] **Step 5: Verifikasi PHP tidak ada error**

```bash
cd haiindonesia && php spark routes 2>&1 | grep -i "donation\|error"
```

Expected: tidak ada baris donation, tidak ada error.

- [ ] **Step 6: Commit**

```bash
git add haiindonesia/app/Controllers/Api/DonationController.php \
        haiindonesia/app/Config/Midtrans.php \
        haiindonesia/app/Models/DonationModel.php \
        haiindonesia/app/Config/Routes.php \
        haiindonesia/composer.json \
        haiindonesia/composer.lock
git commit -m "feat: remove Midtrans donation files, routes, and composer dependency"
```

---

## Task 3: Backend — Update SiteModel + SitesController

**Files:**
- Modify: `haiindonesia/app/Models/SiteModel.php:20`
- Modify: `haiindonesia/app/Controllers/Api/Admin/SitesController.php:98,136-138`

- [ ] **Step 1: Update SiteModel allowedFields**

Di `haiindonesia/app/Models/SiteModel.php` baris 20, ganti:
```php
        'site_adsense_id', 'site_status', 'donation_enabled',
```
Menjadi:
```php
        'site_adsense_id', 'site_status', 'trakteer_url',
```

- [ ] **Step 2: Update SitesController create()**

Di `haiindonesia/app/Controllers/Api/Admin/SitesController.php` baris 98, ganti:
```php
            'donation_enabled' => isset($body['donation_enabled']) ? (int) (bool) $body['donation_enabled'] : 0,
```
Menjadi:
```php
            'trakteer_url' => !empty($body['trakteer_url']) ? trim((string) $body['trakteer_url']) : null,
```

- [ ] **Step 3: Update SitesController update()**

Di baris 136–138, ganti:
```php
        if (array_key_exists('donation_enabled', $body)) {
            $data['donation_enabled'] = (int) (bool) $body['donation_enabled'];
        }
```
Menjadi:
```php
        if (array_key_exists('trakteer_url', $body)) {
            $data['trakteer_url'] = !empty($body['trakteer_url']) ? trim((string) $body['trakteer_url']) : null;
        }
```

- [ ] **Step 4: Verifikasi sintaks PHP**

```bash
cd haiindonesia && php -l app/Models/SiteModel.php && php -l app/Controllers/Api/Admin/SitesController.php
```

Expected: `No syntax errors detected` di kedua file.

- [ ] **Step 5: Commit**

```bash
git add haiindonesia/app/Models/SiteModel.php \
        haiindonesia/app/Controllers/Api/Admin/SitesController.php
git commit -m "feat: replace donation_enabled with trakteer_url in SiteModel and SitesController"
```

---

## Task 4: Public View — Tombol "Dukung Kami" di Byline Artikel

**Files:**
- Modify: `haiindonesia/app/Views/single.php:34-37`

- [ ] **Step 1: Tambah tombol Trakteer di byline setelah blok editor_name**

Di `haiindonesia/app/Views/single.php`, cari blok (baris 34–37):
```php
                <?php if (!empty($post['editor_name'])): ?>
                <span class="dot" aria-hidden="true">·</span>
                <span>Editor: <?= esc($post['editor_name']) ?></span>
                <?php endif ?>
```

Ganti menjadi:
```php
                <?php if (!empty($post['editor_name'])): ?>
                <span class="dot" aria-hidden="true">·</span>
                <span>Editor: <?= esc($post['editor_name']) ?></span>
                <?php endif ?>
                <?php if (!empty($site['trakteer_url'])): ?>
                <span class="dot" aria-hidden="true">·</span>
                <a href="<?= esc($site['trakteer_url']) ?>"
                   target="_blank"
                   rel="noopener noreferrer"
                   class="article-byline-trakteer">Dukung Kami</a>
                <?php endif ?>
```

- [ ] **Step 2: Verifikasi sintaks PHP**

```bash
cd haiindonesia && php -l app/Views/single.php
```

Expected: `No syntax errors detected`

- [ ] **Step 3: Commit**

```bash
git add haiindonesia/app/Views/single.php
git commit -m "feat: add Trakteer 'Dukung Kami' button to article byline"
```

---

## Task 5: Admin Panel — Hapus Donations Files + Sidebar

**Files:**
- Delete: `admin-panel/src/api/endpoints/donations.ts`
- Delete: `admin-panel/src/pages/donations/DonationsPage.tsx`
- Delete: `admin-panel/src/routes/_auth/donations/index.tsx`
- Modify: `admin-panel/src/api/index.ts:31-32`
- Modify: `admin-panel/src/components/layout/LabelPanel.tsx:37`

- [ ] **Step 1: Hapus 3 file donations**

```bash
rm "admin-panel/src/api/endpoints/donations.ts"
rm "admin-panel/src/pages/donations/DonationsPage.tsx"
rm "admin-panel/src/routes/_auth/donations/index.tsx"
rmdir "admin-panel/src/routes/_auth/donations" 2>/dev/null || true
rmdir "admin-panel/src/pages/donations" 2>/dev/null || true
```

- [ ] **Step 2: Hapus donations exports dari api/index.ts**

Di `admin-panel/src/api/index.ts`, hapus 2 baris terakhir:
```ts
export { donationsApi } from './endpoints/donations'
export type { Donation, DonationListResponse, DonationListParams } from './endpoints/donations'
```

- [ ] **Step 3: Hapus entry Donasi dari sidebar**

Di `admin-panel/src/components/layout/LabelPanel.tsx` baris 37, hapus:
```ts
      { to: '/donations', icon: '💝', label: 'Donasi' },
```

- [ ] **Step 4: Commit**

```bash
git add admin-panel/src/api/endpoints/donations.ts \
        admin-panel/src/pages/donations/DonationsPage.tsx \
        admin-panel/src/routes/_auth/donations/index.tsx \
        admin-panel/src/api/index.ts \
        admin-panel/src/components/layout/LabelPanel.tsx
git commit -m "feat: remove donations admin page and sidebar entry"
```

---

## Task 6: Admin Panel — Update Site Form (donation_enabled → trakteer_url)

**Files:**
- Modify: `admin-panel/src/api/endpoints/sites.ts:28`
- Modify: `admin-panel/src/pages/sites/SiteFormPage.tsx:77,110,399-440`

- [ ] **Step 1: Update Site interface di sites.ts**

Di `admin-panel/src/api/endpoints/sites.ts` baris 28, ganti:
```ts
  donation_enabled: boolean
```
Menjadi:
```ts
  trakteer_url: string | null
```

- [ ] **Step 2: Update default form state di SiteFormPage.tsx**

Baris 77, ganti:
```ts
    donation_enabled: false,
```
Menjadi:
```ts
    trakteer_url: '',
```

- [ ] **Step 3: Update form load dari siteData**

Baris 110, ganti:
```ts
        donation_enabled: !!siteData.donation_enabled,
```
Menjadi:
```ts
        trakteer_url: siteData.trakteer_url ?? '',
```

- [ ] **Step 4: Ganti toggle dengan input teks di UI**

Cari dan ganti seluruh blok `<Section title="Fitur">` (baris 399–440):
```tsx
        <Section title="Fitur">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>Fitur Donasi "Dukung Kami"</div>
              <div style={{ fontSize: 12, color: 'var(--sidebar-text)', marginTop: 2 }}>
                Tampilkan tombol donasi di halaman artikel website ini
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!!form.donation_enabled}
              onClick={() => set('donation_enabled', !form.donation_enabled)}
              style={{
                position: 'relative',
                width: 44,
                height: 24,
                borderRadius: 12,
                border: 'none',
                cursor: 'pointer',
                background: form.donation_enabled ? '#22c55e' : 'var(--sidebar-border)',
                transition: 'background 0.2s',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  left: form.donation_enabled ? 23 : 3,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#fff',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                  transition: 'left 0.2s',
                  display: 'block',
                }}
              />
            </button>
          </div>
        </Section>
```

Ganti menjadi:
```tsx
        <Section title="Fitur Donasi">
          <Field label="URL Trakteer" id="trakteer_url">
            <Input
              id="trakteer_url"
              value={form.trakteer_url ?? ''}
              onChange={(e) => set('trakteer_url', e.target.value)}
              placeholder="https://trakteer.id/username"
            />
          </Field>
          <div style={{ fontSize: 12, color: 'var(--sidebar-text)', marginTop: -4 }}>
            Kosongkan untuk menonaktifkan tombol "Dukung Kami" di artikel
          </div>
        </Section>
```

- [ ] **Step 5: Build admin panel untuk verifikasi TypeScript + regenerate routeTree**

```bash
cd "admin-panel" && npm run build 2>&1 | tail -20
```

Expected: build sukses tanpa TypeScript error. `routeTree.gen.ts` ter-regenerate tanpa entry donations.

Jika ada error TypeScript, cari referensi `donation_enabled` atau `donationsApi` yang tersisa:
```bash
grep -rn "donation_enabled\|donationsApi\|DonationController\|donations" admin-panel/src/ --include="*.ts" --include="*.tsx"
```

- [ ] **Step 6: Commit**

```bash
git add admin-panel/src/api/endpoints/sites.ts \
        admin-panel/src/pages/sites/SiteFormPage.tsx \
        admin-panel/src/routeTree.gen.ts
git commit -m "feat: replace donation toggle with trakteer_url input in site settings form"
```

---

## Verifikasi Akhir

- [ ] Buka admin panel → Site Settings → edit salah satu site → isi URL Trakteer → Save
- [ ] Buka halaman artikel di frontend → byline harus tampil "· Dukung Kami" yang link ke Trakteer
- [ ] Hapus URL Trakteer dari site → byline tidak tampilkan "Dukung Kami"
- [ ] Sidebar admin panel tidak ada entry "Donasi"
- [ ] `php spark routes` di backend tidak ada route donation
