# Donation Feature "Dukung Kami" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add donation capability to PANDU CMS — visitors can donate via Midtrans Snap on article pages, admins see a reporting page in the panel.

**Architecture:** CI4 backend handles order creation (returns snap_token) and Midtrans webhook (updates payment status). Admin panel has a read-only donations list page. The `donation_enabled` column on `sites` table (already added) controls per-website visibility on the public frontend.

**Tech Stack:** CodeIgniter 4, Midtrans PHP SDK (`midtrans/midtrans-php`), React + TanStack Query, TypeScript

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `haiindonesia/composer.json` | Modify | Add midtrans/midtrans-php dependency |
| `haiindonesia/app/Config/Midtrans.php` | Create | Server key, client key, production flag |
| `haiindonesia/app/Models/DonationModel.php` | Create | donations table ORM |
| `haiindonesia/app/Controllers/Api/DonationController.php` | Create | create(), notify(), index() |
| `haiindonesia/app/Config/Routes.php` | Modify | Add public + admin donation routes |
| `admin-panel/src/api/endpoints/donations.ts` | Create | donationsApi.list() |
| `admin-panel/src/api/index.ts` | Modify | Export donationsApi + types |
| `admin-panel/src/pages/donations/DonationsPage.tsx` | Create | Read-only donation table with filters |
| `admin-panel/src/routes/_auth/donations/index.tsx` | Create | TanStack route file |
| `admin-panel/src/components/layout/LabelPanel.tsx` | Modify | Add "Donasi" entry to PENGELOLAAN group |

---

## Task 1: Install Midtrans PHP SDK + create Config

**Files:**
- Modify: `haiindonesia/composer.json`
- Create: `haiindonesia/app/Config/Midtrans.php`

- [ ] **Step 1: Add midtrans to composer.json**

Edit `haiindonesia/composer.json` — add to `require`:
```json
"require": {
    "php": "^8.1",
    "codeigniter4/framework": "^4.0",
    "firebase/php-jwt": "^6.10",
    "midtrans/midtrans-php": "^2.5"
},
```

- [ ] **Step 2: Run composer install on the server**

SSH into VPS and run inside the project directory:
```bash
cd "/var/www/panducms/NEW ENGINE/haiindonesia"
composer require midtrans/midtrans-php
```

Expected: `./composer.lock has been updated` and `vendor/midtrans/` directory exists.

- [ ] **Step 3: Create `app/Config/Midtrans.php`**

```php
<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

class Midtrans extends BaseConfig
{
    public string $serverKey   = '';
    public string $clientKey   = '';
    public bool   $isProduction = false;

    public function __construct()
    {
        parent::__construct();
        $this->serverKey    = env('MIDTRANS_SERVER_KEY', '');
        $this->clientKey    = env('MIDTRANS_CLIENT_KEY', '');
        $this->isProduction = (bool) env('MIDTRANS_PRODUCTION', false);
    }
}
```

- [ ] **Step 4: Add env vars to `.env` on the server**

On VPS, edit `/var/www/panducms/NEW ENGINE/haiindonesia/.env` and append:
```
MIDTRANS_SERVER_KEY = SB-Mid-server-XXXXXXXXXXXXXXXXXXXXXXXX
MIDTRANS_CLIENT_KEY = SB-Mid-client-XXXXXXXXXXXXXXXXXXXXXXXX
MIDTRANS_PRODUCTION = false
```

Replace with actual Midtrans Sandbox keys from https://dashboard.sandbox.midtrans.com/settings/config_info

- [ ] **Step 5: Commit**

```bash
git add haiindonesia/composer.json haiindonesia/app/Config/Midtrans.php
git commit -m "feat: add Midtrans PHP SDK and Config"
```

---

## Task 2: Create donations table

**Files:**
- Modify: `database/migrations/001_create_all_tables.sql` (already updated — has `donation_enabled` on sites)

- [ ] **Step 1: Add donations table to migration SQL**

Append to the end of `database/migrations/001_create_all_tables.sql` (before the last line if any):

```sql
-- -------------------------------------------------------------
-- donations
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `donations` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`      INT UNSIGNED NOT NULL,
  `article_id`   INT UNSIGNED NULL,
  `order_id`     VARCHAR(100) NOT NULL,
  `donor_name`   VARCHAR(150) NULL,
  `donor_email`  VARCHAR(200) NULL,
  `amount`       INT UNSIGNED NOT NULL,
  `message`      TEXT NULL,
  `status`       ENUM('pending','settlement','expire','cancel','deny') NOT NULL DEFAULT 'pending',
  `snap_token`   VARCHAR(255) NULL,
  `payment_type` VARCHAR(50) NULL,
  `paid_at`      DATETIME NULL,
  `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uidx_order_id` (`order_id`),
  INDEX `idx_site_id` (`site_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- [ ] **Step 2: Run on the server (existing database)**

SSH into VPS and run:
```bash
mysql -u root -p panducms_db -e "
CREATE TABLE IF NOT EXISTS donations (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  site_id      INT UNSIGNED NOT NULL,
  article_id   INT UNSIGNED NULL,
  order_id     VARCHAR(100) NOT NULL,
  donor_name   VARCHAR(150) NULL,
  donor_email  VARCHAR(200) NULL,
  amount       INT UNSIGNED NOT NULL,
  message      TEXT NULL,
  status       ENUM('pending','settlement','expire','cancel','deny') NOT NULL DEFAULT 'pending',
  snap_token   VARCHAR(255) NULL,
  payment_type VARCHAR(50) NULL,
  paid_at      DATETIME NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE INDEX uidx_order_id (order_id),
  INDEX idx_site_id (site_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"
```

Also run the `donation_enabled` column add if not done yet:
```bash
mysql -u root -p panducms_db -e "ALTER TABLE sites ADD COLUMN IF NOT EXISTS donation_enabled TINYINT(1) NOT NULL DEFAULT 0 AFTER site_adsense_id;"
```

- [ ] **Step 3: Verify table exists**

```bash
mysql -u root -p panducms_db -e "DESCRIBE donations;"
```

Expected: shows all columns including `order_id`, `status`, `snap_token`.

- [ ] **Step 4: Commit**

```bash
git add database/migrations/001_create_all_tables.sql
git commit -m "feat: add donations table to migration SQL"
```

---

## Task 3: DonationModel

**Files:**
- Create: `haiindonesia/app/Models/DonationModel.php`

- [ ] **Step 1: Create the model**

```php
<?php

namespace App\Models;

use CodeIgniter\Model;

class DonationModel extends Model
{
    protected $table      = 'donations';
    protected $primaryKey = 'id';
    protected $returnType = 'array';
    protected $useTimestamps = true;

    protected $allowedFields = [
        'site_id', 'article_id', 'order_id', 'donor_name', 'donor_email',
        'amount', 'message', 'status', 'snap_token', 'payment_type', 'paid_at',
    ];

    public function listForAdmin(array $filters = [], int $page = 1, int $perPage = 20): array
    {
        $db = $this->db;
        $builder = $db->table('donations d')
            ->select('d.*, p.title AS article_title')
            ->join('posts p', 'p.post_id = d.article_id', 'left');

        if (!empty($filters['site_id'])) {
            $builder->where('d.site_id', (int) $filters['site_id']);
        }
        if (!empty($filters['status'])) {
            $builder->where('d.status', $filters['status']);
        }
        if (!empty($filters['date_from'])) {
            $builder->where('d.created_at >=', $filters['date_from'] . ' 00:00:00');
        }
        if (!empty($filters['date_to'])) {
            $builder->where('d.created_at <=', $filters['date_to'] . ' 23:59:59');
        }

        $total = (clone $builder)->countAllResults(false);

        $rows = $builder
            ->orderBy('d.created_at', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()
            ->getResultArray();

        return [
            'data'       => $rows,
            'total'      => $total,
            'page'       => $page,
            'per_page'   => $perPage,
            'last_page'  => (int) ceil($total / $perPage),
        ];
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add haiindonesia/app/Models/DonationModel.php
git commit -m "feat: add DonationModel"
```

---

## Task 4: DonationController

**Files:**
- Create: `haiindonesia/app/Controllers/Api/DonationController.php`

- [ ] **Step 1: Create the controller**

```php
<?php

namespace App\Controllers\Api;

use App\Models\DonationModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class DonationController extends ResourceController
{
    protected $format = 'json';

    /** POST /api/public/donations/create — no auth */
    public function create(): ResponseInterface
    {
        $body = $this->request->getJSON(true) ?? [];

        $amount = isset($body['amount']) ? (int) $body['amount'] : 0;
        if ($amount < 1000 || $amount > 10_000_000) {
            return $this->respond(['error' => 'invalid_amount'], 422);
        }

        $siteId = isset($body['site_id']) ? (int) $body['site_id'] : 0;
        if ($siteId < 1) {
            return $this->respond(['error' => 'site_id_required'], 422);
        }

        $orderId = sprintf('DONATE-%d-%d-%s', $siteId, time(), substr(bin2hex(random_bytes(4)), 0, 6));

        $cfg = config('Midtrans');
        \Midtrans\Config::$serverKey    = $cfg->serverKey;
        \Midtrans\Config::$isProduction = $cfg->isProduction;
        \Midtrans\Config::$isSanitized  = true;
        \Midtrans\Config::$is3ds        = true;

        $params = [
            'transaction_details' => [
                'order_id'     => $orderId,
                'gross_amount' => $amount,
            ],
            'item_details' => [[
                'id'       => 'DONATION',
                'price'    => $amount,
                'quantity' => 1,
                'name'     => 'Donasi Dukung Kami',
            ]],
        ];

        if (!empty($body['donor_name']) || !empty($body['donor_email'])) {
            $params['customer_details'] = array_filter([
                'first_name' => $body['donor_name'] ?? null,
                'email'      => $body['donor_email'] ?? null,
            ]);
        }

        try {
            $snapToken = \Midtrans\Snap::getSnapToken($params);
        } catch (\Exception $e) {
            log_message('error', 'Midtrans error: ' . $e->getMessage());
            return $this->respond(['error' => 'payment_gateway_error'], 500);
        }

        $model = new DonationModel();
        $model->insert([
            'site_id'     => $siteId,
            'article_id'  => !empty($body['article_id']) ? (int) $body['article_id'] : null,
            'order_id'    => $orderId,
            'donor_name'  => $body['donor_name'] ?? null,
            'donor_email' => $body['donor_email'] ?? null,
            'amount'      => $amount,
            'message'     => $body['message'] ?? null,
            'status'      => 'pending',
            'snap_token'  => $snapToken,
        ]);

        return $this->respond(['snap_token' => $snapToken, 'order_id' => $orderId], 201);
    }

    /** POST /api/public/donations/notify — Midtrans webhook, no auth */
    public function notify(): ResponseInterface
    {
        $body = $this->request->getJSON(true) ?? [];

        $orderId     = $body['order_id']     ?? '';
        $statusCode  = $body['status_code']  ?? '';
        $grossAmount = $body['gross_amount'] ?? '';

        $cfg = config('Midtrans');
        $expected = hash('sha512', $orderId . $statusCode . $grossAmount . $cfg->serverKey);
        if (($body['signature_key'] ?? '') !== $expected) {
            return $this->respond(['error' => 'invalid_signature'], 403);
        }

        $transactionStatus = $body['transaction_status'] ?? '';
        $fraudStatus       = $body['fraud_status'] ?? '';

        $status = match (true) {
            $transactionStatus === 'capture' && $fraudStatus === 'accept' => 'settlement',
            $transactionStatus === 'settlement'                           => 'settlement',
            $transactionStatus === 'cancel'                               => 'cancel',
            $transactionStatus === 'deny'                                 => 'deny',
            $transactionStatus === 'expire'                               => 'expire',
            default                                                        => 'pending',
        };

        $model = new DonationModel();
        $row   = $model->where('order_id', $orderId)->first();
        if (!$row) {
            return $this->respond(['error' => 'order_not_found'], 404);
        }

        $update = [
            'status'       => $status,
            'payment_type' => $body['payment_type'] ?? null,
        ];
        if ($status === 'settlement') {
            $update['paid_at'] = date('Y-m-d H:i:s');
        }
        $model->update($row['id'], $update);

        return $this->respond(['ok' => true]);
    }

    /** GET /api/admin/donations — JWT protected */
    public function index(): ResponseInterface
    {
        $role   = $_SERVER['ANS_ROLE']     ?? 'viewer';
        $siteId = $_SERVER['ANS_SITE_IDS'] ?? [0];

        $filters = [];

        if ($role === 'superadmin') {
            if ($this->request->getGet('site_id')) {
                $filters['site_id'] = (int) $this->request->getGet('site_id');
            }
        } else {
            $filters['site_id'] = (int) ($siteId[0] ?? 0);
        }

        if ($this->request->getGet('status')) {
            $allowed = ['pending', 'settlement', 'expire', 'cancel', 'deny'];
            if (in_array($this->request->getGet('status'), $allowed, true)) {
                $filters['status'] = $this->request->getGet('status');
            }
        }
        if ($this->request->getGet('date_from')) $filters['date_from'] = $this->request->getGet('date_from');
        if ($this->request->getGet('date_to'))   $filters['date_to']   = $this->request->getGet('date_to');

        $page    = max(1, (int) ($this->request->getGet('page')     ?? 1));
        $perPage = min(100, max(10, (int) ($this->request->getGet('per_page') ?? 20)));

        $model  = new DonationModel();
        $result = $model->listForAdmin($filters, $page, $perPage);

        return $this->respond($result);
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add haiindonesia/app/Controllers/Api/DonationController.php
git commit -m "feat: add DonationController with create, notify, index"
```

---

## Task 5: Add routes

**Files:**
- Modify: `haiindonesia/app/Config/Routes.php`

- [ ] **Step 1: Add public donation routes**

Inside `$routes->group('api/v1', ...)` block, after the existing `post('comments', ...)` line, add:

```php
    $routes->post('donations/create', 'Api\DonationController::create');
    $routes->post('donations/notify', 'Api\DonationController::notify');
```

- [ ] **Step 2: Add admin donation route**

Inside `$routes->group('admin', ['filter' => 'jwt'], ...)` block, add after the Dashboard route:

```php
    // Donations
    $routes->get('donations', 'Api\DonationController::index');
```

- [ ] **Step 3: Commit**

```bash
git add haiindonesia/app/Config/Routes.php
git commit -m "feat: add donation routes (public create/notify, admin index)"
```

---

## Task 6: Admin panel — donations API client

**Files:**
- Create: `admin-panel/src/api/endpoints/donations.ts`
- Modify: `admin-panel/src/api/index.ts`

- [ ] **Step 1: Create `donations.ts`**

```ts
import { api } from '../axios'

export interface Donation {
  id: number
  site_id: number
  article_id: number | null
  order_id: string
  donor_name: string | null
  donor_email: string | null
  amount: number
  message: string | null
  status: 'pending' | 'settlement' | 'expire' | 'cancel' | 'deny'
  payment_type: string | null
  paid_at: string | null
  created_at: string
  article_title: string | null
}

export interface DonationListResponse {
  data: Donation[]
  total: number
  page: number
  per_page: number
  last_page: number
}

export interface DonationListParams {
  site_id?: number
  status?: string
  date_from?: string
  date_to?: string
  page?: number
  per_page?: number
}

export const donationsApi = {
  list: (params?: DonationListParams) =>
    api.get<DonationListResponse>('/admin/donations', { params }).then((r) => r.data),
}
```

- [ ] **Step 2: Export from `index.ts`**

Add to `admin-panel/src/api/index.ts`:

```ts
export { donationsApi } from './endpoints/donations'
export type { Donation, DonationListResponse, DonationListParams } from './endpoints/donations'
```

- [ ] **Step 3: Commit**

```bash
git add admin-panel/src/api/endpoints/donations.ts admin-panel/src/api/index.ts
git commit -m "feat: add donationsApi client"
```

---

## Task 7: DonationsPage component

**Files:**
- Create: `admin-panel/src/pages/donations/DonationsPage.tsx`

- [ ] **Step 1: Create the page**

```tsx
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { donationsApi, type Donation } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Input } from '@/components/ui/input'

const STATUS_LABEL: Record<string, string> = {
  settlement: 'Lunas',
  pending:    'Pending',
  expire:     'Kadaluarsa',
  cancel:     'Dibatalkan',
  deny:       'Ditolak',
}

const STATUS_COLOR: Record<string, string> = {
  settlement: '#15803d',
  pending:    '#d97706',
  expire:     '#94a3b8',
  cancel:     '#94a3b8',
  deny:       '#dc2626',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 10,
        background: (STATUS_COLOR[status] ?? '#94a3b8') + '20',
        color: STATUS_COLOR[status] ?? '#94a3b8',
      }}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
}

export function DonationsPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['donations', page, status, dateFrom, dateTo],
    queryFn: () =>
      donationsApi.list({
        page,
        per_page: 20,
        status:    status    || undefined,
        date_from: dateFrom  || undefined,
        date_to:   dateTo    || undefined,
      }),
  })

  const donations: Donation[] = data?.data ?? []
  const lastPage = data?.last_page ?? 1
  const total    = data?.total ?? 0

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Donasi" subtitle="Laporan donasi masuk per website" />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1) }}
            style={{
              height: 32, padding: '0 10px', borderRadius: 6, fontSize: 13,
              border: '1px solid var(--sidebar-border)',
              background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
            }}
          >
            <option value="">Semua Status</option>
            <option value="settlement">Lunas</option>
            <option value="pending">Pending</option>
            <option value="expire">Kadaluarsa</option>
            <option value="cancel">Dibatalkan</option>
            <option value="deny">Ditolak</option>
          </select>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
            style={{ height: 32, fontSize: 13, width: 150 }}
            placeholder="Dari tanggal"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
            style={{ height: 32, fontSize: 13, width: 150 }}
            placeholder="Sampai tanggal"
          />
          <span style={{ fontSize: 13, color: 'var(--sidebar-text)' }}>
            {total} donasi
          </span>
        </div>

        {/* Table */}
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--sidebar-border)', background: 'var(--sidebar-label-bg)' }}>
                {['Tanggal', 'Nama', 'Email', 'Nominal', 'Status', 'Metode', 'Artikel', 'Pesan'].map((h) => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, fontSize: 11, color: 'var(--sidebar-text)', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} style={{ padding: '32px 14px', textAlign: 'center', color: 'var(--sidebar-text)' }}>
                    Memuat...
                  </td>
                </tr>
              ) : donations.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '32px 14px', textAlign: 'center', color: 'var(--sidebar-text)' }}>
                    Belum ada donasi
                  </td>
                </tr>
              ) : donations.map((d) => (
                <tr key={d.id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                  <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: 'var(--sidebar-text)' }}>
                    {new Date(d.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text-active)' }}>
                    {d.donor_name ?? <span style={{ color: 'var(--sidebar-text)', fontStyle: 'italic' }}>Anonim</span>}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)' }}>
                    {d.donor_email ?? '—'}
                  </td>
                  <td style={{ padding: '10px 14px', fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--sidebar-text-active)' }}>
                    {formatRupiah(d.amount)}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <StatusBadge status={d.status} />
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', textTransform: 'capitalize' }}>
                    {d.payment_type ? d.payment_type.replace(/_/g, ' ') : '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.article_title ?? '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.message ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {lastPage > 1 && (
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{ padding: '4px 12px', fontSize: 13, borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.4 : 1 }}
            >
              ←
            </button>
            <span style={{ fontSize: 13, padding: '4px 8px', color: 'var(--sidebar-text)' }}>
              {page} / {lastPage}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              disabled={page === lastPage}
              style={{ padding: '4px 12px', fontSize: 13, borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', cursor: page === lastPage ? 'not-allowed' : 'pointer', opacity: page === lastPage ? 0.4 : 1 }}
            >
              →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add admin-panel/src/pages/donations/DonationsPage.tsx
git commit -m "feat: add DonationsPage read-only reporting table"
```

---

## Task 8: Route file + sidebar entry

**Files:**
- Create: `admin-panel/src/routes/_auth/donations/index.tsx`
- Modify: `admin-panel/src/components/layout/LabelPanel.tsx`

- [ ] **Step 1: Create route file**

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { DonationsPage } from '@/pages/donations/DonationsPage'

export const Route = createFileRoute('/_auth/donations/')({
  component: DonationsPage,
})
```

- [ ] **Step 2: Add "Donasi" to sidebar PENGELOLAAN group**

In `LabelPanel.tsx`, find the `PENGELOLAAN` group items array and add the Donasi entry after `'/reports'`:

```ts
{ to: '/donations', icon: '💝', label: 'Donasi' },
```

The full PENGELOLAAN items array becomes:
```ts
items: [
  { to: '/users', icon: '👥', label: 'User' },
  { to: '/iklan', icon: '📢', label: 'Iklan' },
  { to: '/comments', icon: '💬', label: 'Komentar' },
  { to: '/reports', icon: '📊', label: 'Laporan' },
  { to: '/donations', icon: '💝', label: 'Donasi' },
  { to: '/activity-log', icon: '📋', label: 'Audit Log' },
],
```

- [ ] **Step 3: Commit**

```bash
git add admin-panel/src/routes/_auth/donations/index.tsx admin-panel/src/components/layout/LabelPanel.tsx
git commit -m "feat: add donations route and sidebar entry"
```

---

## Task 9: Build + deploy

- [ ] **Step 1: Build admin panel**

```bash
cd "/Users/panduarc/NEW ENGINE/admin-panel"
npm run build
```

Expected: `✓ built in ...` with no TS errors.

- [ ] **Step 2: Upload dist to server**

```bash
rsync -avz --delete "/Users/panduarc/NEW ENGINE/admin-panel/dist/" root@31.97.223.56:"/var/www/panducms/NEW ENGINE/admin-panel/dist/"
```

- [ ] **Step 3: Push backend changes to server**

```bash
# On server — pull latest git
cd "/var/www/panducms/NEW ENGINE"
git pull origin main
```

- [ ] **Step 4: Restart PHP-FPM to clear opcache**

```bash
sudo systemctl restart php8.3-fpm
```

- [ ] **Step 5: Smoke test**

Test the create endpoint (replace SITE_ID with real site_id):
```bash
curl -X POST https://bogorhujan.com/api/v1/donations/create \
  -H "Content-Type: application/json" \
  -d '{"site_id": 1, "amount": 10000, "donor_name": "Test"}'
```

Expected: `{"snap_token": "...", "order_id": "DONATE-1-..."}` with HTTP 201.

Test the admin list endpoint (replace TOKEN with valid JWT):
```bash
curl https://cms.panduarc.cloud/api/admin/donations \
  -H "Authorization: Bearer TOKEN"
```

Expected: `{"data": [], "total": 0, "page": 1, ...}` with HTTP 200.

---

## Notes

- **Public frontend** (bogorhujan.com theme) needs separate changes to show the "Dukung Kami" button and open Snap popup — not in this plan. The backend endpoints are ready; frontend implementation depends on the public theme structure.
- **Midtrans keys**: Use Sandbox keys for testing, flip `MIDTRANS_PRODUCTION=true` and use Production keys when going live.
- **Webhook URL** to register in Midtrans dashboard: `https://bogorhujan.com/api/v1/donations/notify`
