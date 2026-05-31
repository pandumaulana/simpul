# PANDU CMS

**Platform for Advanced Network and Dynamic User-interface**

A multi-tenant news CMS built for Indonesian media networks. One installation, multiple sites — each with its own domain, branding, content, and team.

---

## Architecture

```
NEW ENGINE/
├── haiindonesia/   # Backend — CodeIgniter 4 (PHP)
├── admin-panel/    # Frontend CMS — React + TypeScript
└── database/       # Migrations, seeds, migration tools
```

| Layer | Stack |
|---|---|
| Backend | CodeIgniter 4, PHP 8.1+, MySQL |
| Admin Panel | React 18, TypeScript, TanStack Router, TanStack Query, Tiptap, Tailwind CSS |
| Auth | JWT (stateless, refresh token) |
| Cache | FlatCache (file-based, per-site) |
| Public API | REST, CORS-enabled, no auth required |

---

## Features

### Multi-Tenant
- Unlimited sites on one installation, partitioned by `site_id`
- Per-site: domain, color theme, logo, social links, Google Analytics, AdSense
- Superadmin manages all sites; admin scoped to own site

### Content Types
| Type | Description |
|---|---|
| **Artikel** | Standard news article with rich-text editor (Tiptap) |
| **Galeri Foto** | Photo gallery with lightbox |
| **Video** | YouTube/Vimeo embed |
| **E-Paper** | PDF viewer |
| **Halaman** | Static page (About, Contact, etc.) |

### Admin Panel Pages
- **Dashboard** — stats, pending articles, recent activity
- **Artikel** — list, create, edit (with backdate, auto-save, revision history)
- **Media** — upload, manage images
- **Kategori & Tag** — taxonomy management
- **Komentar** — moderation queue
- **Iklan** — ad slot management with date scheduling
- **Laporan** — analytics by site, author, editor, category
- **Pengguna** — user management (superadmin only)
- **Manajemen Situs** — site CRUD with logo upload
- **Activity Log** — audit trail
- **Akun** — profile, password, social links

### SEO & GEO
- Dynamic `robots.txt`, `llms.txt`, `ai.txt` — per-site domain
- JSON-LD: `NewsArticle`, `VideoObject`, `ImageGallery`, `CollectionPage`, `Person`, `BreadcrumbList`, `Organization`, `WebSite` + `SearchAction`
- Open Graph: `og:locale`, `og:article:*`, `og:image:alt`
- Twitter Card with `twitter:site` and `twitter:creator`
- Speakable schema for AI voice & GEO
- `articleSection`, `inLanguage`, `wordCount`, `isAccessibleForFree`, `keywords`
- Image sitemap (`image:loc` + `image:title`) in all sitemaps
- `lastmod` in sitemap index
- AMP pages
- Author pages with `Person` schema

### Public API (`/api/v1/`)
- `GET /posts` — paginated articles with filters
- `GET /posts/:slug` — single article
- `GET /categories` — all categories
- `GET /tags` — all tags
- `GET /search` — full-text search
- `GET /comments` — approved comments per post
- `POST /comments` — submit comment

### Cron & Queue
- `/cron/publish-scheduled` — auto-publish scheduled articles
- `/cron/force-generate` — regenerate FlatCache
- `/cron/cleanup-logs` — purge old activity logs
- `/queue/process` — async job runner

---

## Getting Started

### Requirements
- PHP 8.1+
- MySQL 8.0+
- Node.js 18+
- Composer

### Backend Setup

```bash
cd haiindonesia
composer install
cp env .env
# Edit .env: database credentials, baseURL, JWT_SECRET
php spark migrate
php spark db:seed DatabaseSeeder
php spark serve
```

### Admin Panel Setup

```bash
cd admin-panel
npm install
cp .env.example .env
# Edit .env: VITE_API_URL=http://localhost:8080
npm run dev
```

### First Login
| Email | Password | Role |
|---|---|---|
| `superadmin@pandu.cms` | `Admin@12345` | Superadmin |

> Change the default password immediately after first login.

---

## Content Workflow

```
Draft → Pending Review → Published
                      ↘ Rejected
```

- **Author** — creates drafts, submits for review
- **Editor** — reviews, approves, schedules, or rejects
- **Superadmin** — full access across all sites

---

## WordPress Migration

A CLI migration script is included:

```bash
# Export from WordPress first (WP CLI)
wp db export wordpress.sql

# Then run the migration
php database/migrate-from-wordpress.php \
  --wp-db=wordpress \
  --target-site-id=1

# Dry run (no writes)
php database/migrate-from-wordpress.php --dry-run

# Migrate step by step
php database/migrate-from-wordpress.php --step=categories
php database/migrate-from-wordpress.php --step=users
php database/migrate-from-wordpress.php --step=posts
```

Migrates: categories, tags, users, media, posts (with Yoast/RankMath SEO meta), post-tag relations.

---

## Directory Structure

```
haiindonesia/
├── app/
│   ├── Controllers/
│   │   ├── Api/Admin/      # JWT-protected admin API
│   │   ├── Api/Public/     # Public REST API v1
│   │   ├── Api/Cron/       # Scheduled job endpoints
│   │   └── ...             # Frontend page controllers
│   ├── Models/
│   ├── Libraries/
│   │   └── FlatCache.php   # File-based page cache
│   └── Views/
│       ├── layouts/
│       ├── partials/
│       └── ...             # Page templates
└── public/
    └── assets/

admin-panel/
└── src/
    ├── api/endpoints/      # Typed API client
    ├── components/         # Shared UI components
    ├── hooks/
    └── pages/              # One folder per feature
```

---

## License

Proprietary — All rights reserved.
