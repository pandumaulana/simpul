# Donation Feature — "Dukung Kami" — Design Spec

**Date:** 2026-06-04  
**Project:** PANDU CMS — bogorhujan.com  
**Status:** Approved

---

## Overview

Add a donation/appreciation button ("Dukung Kami") that appears on public article pages next to the author/editor byline. Visitors can donate without logging in. Payments go to the website's account via Midtrans Snap (supports bank transfer, e-wallet, credit card). Donation reporting is admin-only, accessible in the admin panel.

---

## Architecture

### Public Side (bogorhujan.com frontend — not in admin-panel repo)
- **Byline area**: "Dukung Kami" button rendered next to author name on each article
- **Donation modal**: Opens inline (no page navigation) with fields: Name, Email (both optional), Amount (preset buttons: Rp10k, Rp25k, Rp50k + custom), Message (optional)
- **Midtrans Snap**: On submit, frontend calls CI4 endpoint to create order → receives `snap_token` → opens `window.snap.pay(snap_token)` popup
- **Post-payment**: Success/pending/error callbacks handled inside Snap popup; no redirect needed

### Backend — CodeIgniter 4 (`haiindonesia/`)
Two new endpoints under `/api/public/donations/`:

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/public/donations/create` | None | Create Midtrans order, return snap_token |
| POST | `/api/public/donations/notify` | Midtrans signature | Midtrans server-to-server webhook (payment status update) |

One admin endpoint:

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | `/api/admin/donations` | JWT | List donations with filters |

### Admin Panel (React — this repo)
- New page `/donations` in sidebar (admin/superadmin only)
- Table: Date, Donor name, Email, Amount, Status (pending/settlement/expire/cancel), Article title, Message
- Filters: status, date range
- No create/edit/delete — read-only reporting

---

## Database

New table `donations` (added to CI4 migrations):

```sql
CREATE TABLE donations (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  site_id        INT UNSIGNED NOT NULL,
  article_id     INT UNSIGNED NULL,          -- nullable: site-level donations possible
  order_id       VARCHAR(100) NOT NULL UNIQUE, -- e.g. "DONATE-{site_id}-{timestamp}-{random}"
  donor_name     VARCHAR(150) NULL,
  donor_email    VARCHAR(200) NULL,
  amount         INT UNSIGNED NOT NULL,       -- in IDR, e.g. 25000
  message        TEXT NULL,
  status         ENUM('pending','settlement','expire','cancel','deny') DEFAULT 'pending',
  snap_token     VARCHAR(255) NULL,
  payment_type   VARCHAR(50) NULL,           -- filled by webhook: bank_transfer, gopay, etc.
  paid_at        DATETIME NULL,
  created_at     DATETIME NOT NULL,
  updated_at     DATETIME NOT NULL,
  INDEX idx_site_id (site_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);
```

---

## CI4 Implementation

### DonationController (`app/Controllers/Api/DonationController.php`)

**`create()` — POST /api/public/donations/create**
- Input: `{ article_id?, donor_name?, donor_email?, amount, message?, site_id }`
- Validates: amount is integer 1000–10000000
- Generates unique `order_id`
- Calls Midtrans `\Midtrans\Snap::getSnapToken($params)` with order_id, amount, optional customer details
- Inserts row into `donations` with status `pending`, stores `snap_token`
- Returns: `{ snap_token, order_id }`

**`notify()` — POST /api/public/donations/notify**
- Midtrans server-to-server webhook (no JWT, uses Midtrans signature verification)
- Verifies SHA512 signature: `hash('sha512', order_id + status_code + gross_amount + server_key)`
- Updates `donations` row: sets `status`, `payment_type`, `paid_at` (if settlement)
- Returns HTTP 200

**`index()` — GET /api/admin/donations (JWT protected)**
- Query params: `site_id`, `status`, `date_from`, `date_to`, `page`, `per_page`
- Returns paginated list with article title joined

### Midtrans Config (`app/Config/Midtrans.php`)
```php
public string $serverKey    = '';  // from .env MIDTRANS_SERVER_KEY
public string $clientKey    = '';  // from .env MIDTRANS_CLIENT_KEY
public bool   $isProduction = false; // from .env MIDTRANS_PRODUCTION
```

### Routes addition
```php
$routes->group('public', static function ($routes) {
    $routes->post('donations/create', 'Api\DonationController::create');
    $routes->post('donations/notify', 'Api\DonationController::notify');
});
// inside existing jwt-protected admin group:
$routes->get('donations', 'Api\DonationController::index');
```

---

## Admin Panel Implementation

### New page: `src/pages/donations/DonationsPage.tsx`
- Added to sidebar under Media (icon: Heart or HandCoins)
- Table columns: Tanggal, Nama Donatur, Email, Nominal, Status, Artikel, Pesan
- Status badge: settlement=green, pending=yellow, expire/cancel/deny=red
- Filter bar: Status dropdown, Date range inputs
- Pagination

### API client: `src/api/donations.ts`
```ts
export const donationsApi = {
  list: (params) => axios.get('/admin/donations', { params }),
}
```

### Sidebar entry (superadmin + admin roles)
Added to sidebar nav config.

---

## Public Frontend (bogorhujan.com — separate repo, not admin-panel)

The CI4 backend serves the public site. Changes needed in the public theme/view:

1. Load Midtrans Snap JS: `<script src="https://app.sandbox.midtrans.com/snap/snap.js" data-client-key="..."></script>`
2. Byline template: add `<button class="btn-donate">Dukung Kami</button>` next to author name
3. Modal HTML (hidden by default), shown on button click
4. JS: on form submit → fetch `/api/public/donations/create` → call `window.snap.pay(snap_token)`

---

## Security

- Webhook signature verified server-side (prevents fake payment notifications)
- Amount validated server-side (min Rp1.000, max Rp10.000.000)
- No auth required for public donation create — rate limiting via Midtrans order_id uniqueness
- Donor PII (name, email) stored only if provided (optional fields)
- Admin endpoint protected by existing JWT middleware

---

## Out of Scope

- Recurring/subscription donations
- Per-author payout splitting
- Public donor leaderboard
- Email receipts (can be added later via Midtrans notification email settings)
