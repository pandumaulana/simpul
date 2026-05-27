# Site Frontend Design — Agentic News Stack

**Tanggal:** 2026-05-27  
**Status:** Approved (visual companion iteration)  
**Phase:** Phase 1 — Site Frontend (reader-facing)

---

## 1. Gambaran Umum

Site frontend adalah aplikasi CI4 multi-tenant yang melayani semua subdomain pembaca berita dari satu codebase. Setiap request dikenali berdasarkan `SERVER_NAME`, di-map ke `site_id` dari tabel `sites`, lalu data diambil dari flat JSON cache (fallback ke DB).

Desain visual berbasis theme `simple-mobile-news` — mobile-first, Plus Jakarta Sans, Bootstrap 5.3 shims via custom `style.css`, dark mode via `data-bs-theme`.

---

## 2. Arsitektur & Alur Data

```
Request (haiindonesia.com atau news.haiindonesia.com)
    ↓
CI4 Router → BaseController::resolveSite()
    ↓ SERVER_NAME lookup di tabel sites
    ↓ set $this->site (site_id, site_name, site_color, social links, dll)
    ↓
Controller (Home / Category / Single / Search)
    ↓
CacheService::read('home.json')
    ↓ file exists? → return JSON
    ↓ file missing? → query DB → write JSON → return data
    ↓
View (PHP template) → HTML response
```

**Flat cache path:**
```
/flat-cache/{domain}/home.json
/flat-cache/{domain}/ads.json
/flat-cache/{domain}/single-content/{slug}.json
/flat-cache/network.json          ← shared, semua site
```

---

## 3. Multi-Tenancy

`BaseController` me-resolve site dari `SERVER_NAME` sekali per request dan menyimpannya sebagai property. Semua controller extends `BaseController`. Data site tersedia di semua view via `$site`.

```php
// BaseController.php
protected array $site = [];

protected function resolveSite(): void {
    $host = $_SERVER['SERVER_NAME'];
    // Cek cache runtime (array statis) dulu sebelum query DB
    $this->site = SiteModel::findByDomain($host);
    if (!$this->site) show_404();
}
```

CSS variable `--kabar-primary` di-override inline di `<head>` menggunakan `$site['site_color']`, sehingga setiap site punya warna primer uniknya.

---

## 4. Halaman & Routes

| Route | Controller@method | Cache |
|---|---|---|
| `/` | `Home@index` | `home.json` |
| `/{kategori}` | `Category@index` | `category-{slug}.json` |
| `/{kategori}/{slug}` | `Single@index` | `single-content/{slug}.json` |
| `/search` | `Search@index` | No cache (query live) |
| `/tag/{slug}` | `Tag@index` | `tag-{slug}.json` |
| `/page/{slug}` | `Page@index` | `page-{slug}.json` |

---

## 5. Layout & Komponen UI

### App Bar (semua halaman)

Urutan kiri ke kanan:
1. **Menu button** — hamburger, buka offcanvas nav
2. **Brand logo** — teks dinamis dari `$site['site_name']`, warna dari `$site['site_color']`
3. **Search bar** — width 240px, hanya desktop (md+)
4. **Spacer** — `flex: 1` mendorong item berikutnya ke kanan
5. **Jaringan button** — dropdown 5-kolom, popup muncul centered relative to `.appbar-row`, data dari `/flat-cache/network.json`
6. **Social media icons** — hanya desktop (lg+), dari `$site['social_links']`
7. **Dark mode toggle** — persisten via `localStorage`

### Jaringan Popup

- Posisi: `position: absolute; left: 50%; transform: translateX(-50%)` relative ke `.appbar-row`
- Layout: grid 5 kolom, nama portal saja (no icon, no URL)
- Site aktif ditandai highlight
- Data: dibaca dari `/flat-cache/network.json` (generate ulang saat site baru ditambahkan)

### Category Pills

- Horizontal scroll (swipeable mobile)
- Pills diambil dari `$site['categories']` (top-level aktif)
- Pill aktif ditandai `is-active` class

### Homepage Layout

- **Ticker bar** — breaking news / headline terbaru
- **Hero carousel** — 4 artikel headline, swipe mobile, autoplay 6 detik, thumbnail strip
- **Featured section** — grid 2-3 kolom artikel unggulan
- **Main feed** — latest articles, lazy-load / pagination
- **Sidebar** (desktop ≥ 992px) — most read, ads, widget

### Single Article

- Header: kategori, judul, excerpt, author, tanggal, share buttons
- Featured image (lazy load)
- Article body dari konten richtext
- Ads: in_content setelah paragraf 3 dan 7
- Related articles (same category)
- Sidebar: most read, ads

### Category / Tag Page

- Header dengan nama & deskripsi kategori
- Article grid, pagination
- Sidebar

### Search Page

- Search input, live DB query (no cache)
- Results grid

---

## 6. Iklan

Posisi iklan diambil dari `/flat-cache/{domain}/ads.json`. Komponen view `<?= $this->include('partials/ad', ['position' => 'sidebar_top']) ?>` render HTML iklan atau script Adsense. Jika tidak ada iklan aktif untuk posisi tersebut, komponen tidak render apapun.

---

## 7. SEO

Setiap halaman menggunakan `<head>` partial yang di-populate dari data halaman:

- `<title>` — judul artikel / kategori / site name
- `<meta name="description">` — excerpt / deskripsi kategori
- Open Graph tags (og:title, og:image, og:description, og:url)
- Twitter Card
- `<link rel="canonical">`
- Schema.org JSON-LD:
  - Homepage: `NewsMediaOrganization`
  - Single: `NewsArticle`
  - Category: `CollectionPage`

---

## 8. Performance

- **Flat JSON cache** — semua halaman utama baca dari file, tidak ada query DB per request (kecuali miss)
- **Lazy images** — `loading="lazy"` pada semua gambar di bawah fold
- **CSS inline di `<head>`** — tidak ada render-blocking CDN; `style.css` di-compile dari `style.scss`
- **JS minimal** — satu file `main.js` vanilla (dark mode, offcanvas, carousel, search overlay)
- **No SPA** — server-rendered HTML, TTFB target ≤ 180ms

---

## 9. Struktur File CI4

```
haiindonesia/
├── app/
│   ├── Controllers/
│   │   ├── BaseController.php     ← resolveSite(), $site, $cacheService
│   │   ├── Home.php
│   │   ├── Category.php
│   │   ├── Single.php
│   │   ├── Search.php
│   │   ├── Tag.php
│   │   └── Page.php
│   ├── Models/
│   │   ├── SiteModel.php
│   │   ├── PostModel.php
│   │   ├── CategoryModel.php
│   │   └── TagModel.php
│   ├── Services/
│   │   └── CacheService.php       ← read/write flat JSON, resolve path
│   └── Views/
│       ├── layouts/
│       │   └── main.php           ← <html>, <head>, <body> wrapper
│       ├── partials/
│       │   ├── appbar.php
│       │   ├── offcanvas.php
│       │   ├── footer.php
│       │   ├── ad.php
│       │   └── seo-head.php
│       ├── home.php
│       ├── category.php
│       ├── single.php
│       ├── search.php
│       └── page.php
├── public/
│   └── assets/
│       ├── css/style.css          ← compiled dari Themes/simple-mobile-news
│       ├── js/main.js
│       └── img/
└── flat-cache/                    ← simlink atau path dari config
    └── network.json
```

---

## 10. Batas Scope

Yang **masuk** scope implementasi ini:
- Semua halaman reader-facing (Home, Category, Single, Search, Tag, Page)
- App bar, offcanvas nav, footer, semua komponen UI
- Multi-tenancy (resolveSite, dynamic color/logo)
- Flat cache read + DB fallback
- SEO head partials
- Jaringan popup dari `network.json`
- Dark mode

Yang **tidak masuk** scope ini (fase berikutnya):
- AMP pages
- Sitemap XML / RSS feed
- Queue-driven JSON regenerasi (sudah ada di API backend)
- Google Indexing API notify
