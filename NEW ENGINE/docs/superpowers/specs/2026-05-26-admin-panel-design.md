# ANS React Admin Panel — Design Spec

**Project:** Agentic News Stack (ANS)  
**App:** `manage.haiindonesia.com`  
**Date:** 2026-05-26  
**Status:** Approved

---

## 1. Overview

React SPA untuk manajemen konten multi-tenant ANS. Panel ini digunakan oleh superadmin, admin, editor, author, dan viewer untuk mengelola artikel, media, kategori, tag, dan (Phase 2-3) user, iklan, laporan, gallery, video, e-paper, halaman statis.

**Scope implementasi saat ini: Phase 1 (MVP)**. Route Phase 2-3 dibuat sebagai placeholder `<ComingSoon />` agar arsitektur tidak perlu direfactor nanti.

---

## 2. Tech Stack

| Layer | Pilihan |
|---|---|
| Build tool | Vite 6 |
| Framework | React 18 + TypeScript |
| Routing | TanStack Router v1 (file-based, type-safe) |
| Server state | TanStack Query v5 |
| Client state | Zustand |
| HTTP | Axios (instance dengan interceptor) |
| UI components | shadcn/ui |
| Styling | Tailwind CSS v4 |
| Rich text editor | Tiptap |
| Testing | Vitest + React Testing Library + MSW |

---

## 3. Arsitektur & Routing

### 3.1 Struktur Route

```
/login                        — public, redirect ke /dashboard jika sudah auth
/                             — redirect ke /dashboard

— Phase 1 (implement) —
/dashboard                    — stats overview + recent articles + recent media
/articles                     — tabel daftar artikel dengan filter status
/articles/new                 — form buat artikel baru
/articles/$articleId/edit     — form edit artikel

/media                        — grid media + upload
/categories                   — list kategori + inline CRUD
/tags                         — list tag + inline CRUD

— Phase 2 (placeholder ComingSoon) —
/users                        — manajemen user & role
/users/new
/users/$userId/edit
/ads                          — manajemen iklan
/reports                      — laporan per site/penulis/editor

— Phase 3 (placeholder ComingSoon) —
/gallery                      — kumpulan foto
/videos                       — konten video
/epaper                       — upload PDF edisi koran
/pages                        — halaman statis
```

### 3.2 Route Guard

Setiap route (kecuali `/login`) memiliki `beforeLoad` yang cek apakah user terautentikasi via `authStore`. Jika tidak, redirect ke `/login` dengan `redirect` param untuk kembali setelah login.

```typescript
// Contoh route guard
beforeLoad: ({ location }) => {
  if (!useAuthStore.getState().user) {
    throw redirect({ to: '/login', search: { redirect: location.href } })
  }
}
```

### 3.3 Backend Endpoint Tambahan

Endpoint baru yang dibutuhkan (belum ada di Phase 1 API):

- `GET /api/admin/me` — return user profile dari JWT cookie  
  Response: `{ id, name, email, role, site_ids }`

---

## 4. Layout

### 4.1 Shell Layout

```
┌────────────────────────────────────────────────────────┐
│  Icon Bar (48px)  │  Label Panel (160px)  │  Main Content  │
└────────────────────────────────────────────────────────┘
```

- **Icon Bar**: logo ANS di atas, icon per menu group, user avatar di bawah
- **Label Panel**: collapsible. State (`collapsed: boolean`) disimpan di Zustand + localStorage
- **Main Content**: `<Outlet />` dari TanStack Router, `overflow-y: auto`

### 4.2 Sidebar Menu

```
KONTEN
  📰 Artikel
  🖼  Media
  📁 Kategori
  🏷  Tag

TIPE KONTEN
  🖼  Gallery       [Soon]
  🎬 Video          [Soon]
  📄 E-paper        [Soon]
  📝 Halaman Statis [Soon]

PENGELOLAAN
  👥 User           [Soon]
  📢 Iklan          [Soon]
  📊 Laporan        [Soon]

SISTEM
  ⚙️  Pengaturan
```

Badge `[Soon]` ditampilkan untuk route Phase 2-3. Klik item `[Soon]` tetap navigasi ke route-nya (menampilkan `<ComingSoon />`).

### 4.3 Dark Mode

- Toggle button di bagian bawah sidebar (icon matahari/bulan)
- State disimpan di localStorage key `ans-theme`
- Implementasi: set `class="dark"` pada `<html>`, Tailwind `dark:` variant aktif
- Default: ikuti `prefers-color-scheme` sistem, bisa di-override manual

### 4.4 Color Palette

**Light Mode:**
- Sidebar background: `slate-100` / `slate-50`
- Content background: `white`
- Aksen primer: `#e63946` (merah)
- Text utama: `slate-900`
- Text sekunder: `slate-500`

**Dark Mode:**
- Sidebar background: `slate-800` / `slate-900`
- Content background: `slate-950`
- Aksen primer: `#e63946` (sama)
- Text utama: `slate-100`

---

## 5. Halaman & Komponen

### 5.1 Dashboard (`/dashboard`)

**Phase 1 — Stats Cards:**
```
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│ Total    │  │ Draft    │  │ Pending  │  │ Publish  │
│ Artikel  │  │          │  │ Review   │  │ Bulan ini│
└──────────┘  └──────────┘  └──────────┘  └──────────┘
```

**Recent Articles Table:** 5 artikel terbaru (judul, status, penulis, tanggal) + link "Lihat Semua"

**Recent Media:** 5 thumbnail terakhir yang diupload + link "Lihat Semua"

Phase 3 tambahkan: grafik artikel per bulan, top artikel by traffic.

### 5.2 Manajemen Artikel (`/articles`)

**Filter bar:** tab status (Semua / Draft / Pending / Publish / Archive) + search input + filter kategori + tombol "+ Artikel Baru"

**DataTable columns:**
| Kolom | Keterangan |
|---|---|
| checkbox | bulk select |
| Judul | link ke edit, sub-text kategori |
| Status | `StatusBadge` |
| Penulis | nama author |
| Tanggal | `created_at` atau `published_at` |
| Aksi | Edit / Hapus / Ubah Status (dropdown) |

**Bulk actions:** ubah status massal, hapus massal (hanya role yang diizinkan).

**Pagination:** 20 artikel per halaman.

### 5.3 Editor Artikel (`/articles/new`, `/articles/$id/edit`)

```
┌─ PageHeader ────────────────── [StatusBadge▾] [Simpan Draft] [Submit] ─┐
│                                                                          │
│  ┌─ Editor Area (flex-1) ──────────┐  ┌─ Metadata Sidebar (280px) ───┐ │
│  │  [Input: Judul Artikel]         │  │  Kategori    [Select]        │ │
│  │  ─────────────────────────────  │  │  Tag         [TagInput]      │ │
│  │  Tiptap Toolbar                 │  │  Gambar Utama [Upload]       │ │
│  │  [Rich text area...]            │  │  ─────────────────────────── │ │
│  │                                 │  │  SEO Title   [Input]         │ │
│  │                                 │  │  SEO Desc    [Textarea]      │ │
│  └─────────────────────────────────┘  └──────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

**Tiptap extensions:** Bold, Italic, Heading (H2/H3), BulletList, OrderedList, Image, Link, HardBreak, History (undo/redo).

**Status transitions (role-aware):**
- Author: simpan draft, submit ke pending
- Editor/Admin: approve (pending → publish), reject (pending → draft), archive
- Tombol yang tidak diizinkan role user saat ini disembunyikan (bukan disabled)

**Auto-save:** setiap 30 detik jika ada perubahan dan artikel sudah punya ID (bukan artikel baru yang belum pernah disimpan). Indikator "Tersimpan otomatis" di header.

### 5.4 Manajemen Media (`/media`)

- Grid thumbnail (4 kolom desktop, 2 kolom mobile)
- Upload zone: drag-and-drop atau klik, max 10MB, format JPEG/PNG/WEBP/GIF
- Setiap card: thumbnail, nama file, ukuran, tanggal upload, tombol edit (alt/caption/credit) dan hapus
- Pagination: 24 item per halaman

### 5.5 Kategori & Tag

**Kategori (`/categories`):** Tabel dengan kolom nama, slug, jumlah artikel. Inline create: form row di atas tabel. Edit via modal. Hapus dengan konfirmasi.

**Tag (`/tags`):** Layout sama dengan kategori, tapi lebih compact karena tag biasanya banyak.

### 5.6 Komponen Shared

| Komponen | Deskripsi |
|---|---|
| `StatusBadge` | Chip berwarna: draft=biru, pending=kuning, publish=hijau, archive=abu |
| `DataTable` | Table dengan sort, filter, pagination, bulk checkbox |
| `ConfirmDialog` | Modal konfirmasi destructive action (delete, status change) |
| `PageHeader` | Title + breadcrumb + slot action kanan |
| `ComingSoon` | Placeholder page untuk route Phase 2-3 |
| `TagInput` | Input tag dengan autocomplete + create new |
| `MediaPicker` | Modal pilih gambar dari library atau upload baru |

---

## 6. State Management

### 6.1 Zustand Stores

```typescript
// authStore — persist ke sessionStorage
interface AuthState {
  user: { id: number; name: string; email: string; role: string; siteIds: number[] } | null
  setUser: (user: AuthState['user']) => void
  clearUser: () => void
}

// uiStore — persist ke localStorage
interface UIState {
  sidebarCollapsed: boolean
  setSidebarCollapsed: (v: boolean) => void
  theme: 'light' | 'dark' | 'system'
  setTheme: (t: UIState['theme']) => void
}
```

### 6.2 TanStack Query Patterns

```typescript
// Query keys
['articles', siteId, { status, page, search }]
['article', articleId]
['categories', siteId]
['tags', siteId, search]
['media', siteId, page]
['dashboard-stats', siteId]

// Setelah mutasi, invalidate query terkait:
onSuccess: () => queryClient.invalidateQueries({ queryKey: ['articles', siteId] })
```

### 6.3 Axios Instance

```typescript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,  // kirim cookie HttpOnly
})

// Response interceptor — handle 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true
      try {
        await api.post('/auth/refresh')
        return api(error.config)
      } catch {
        useAuthStore.getState().clearUser()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)
```

---

## 7. Error Handling

| HTTP Status | Penanganan |
|---|---|
| 401 | Auto-refresh token, retry. Jika gagal: logout + redirect `/login` |
| 403 | Toast "Akses ditolak" + kembali ke halaman sebelumnya |
| 422 / 400 | Form error per field dari `response.data.errors` |
| 500 / network | Toast "Terjadi kesalahan, coba lagi" |

TanStack Query: `retry: 1` (satu kali retry untuk request gagal).  
Form validation: **Zod** schema validation di client sebelum submit.

---

## 8. Testing

**Tools:** Vitest + React Testing Library + MSW (Mock Service Worker)

**Focus test Phase 1:**
- `StatusBadge` render warna yang benar per status
- Form artikel: validasi field wajib (judul, kategori)
- Route guard: redirect ke `/login` jika tidak terautentikasi
- Auth interceptor: retry setelah refresh berhasil, logout jika refresh gagal
- DataTable: pagination, filter status

**Tidak ada E2E test di Phase 1** — ditambahkan di Phase 3 menggunakan Playwright.

---

## 9. Struktur File

```
admin-panel/
├── src/
│   ├── api/
│   │   ├── axios.ts           — axios instance + interceptors
│   │   └── endpoints/
│   │       ├── articles.ts
│   │       ├── auth.ts
│   │       ├── categories.ts
│   │       ├── media.ts
│   │       └── tags.ts
│   ├── components/
│   │   ├── ui/                — shadcn/ui components
│   │   ├── shared/
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── DataTable.tsx
│   │   │   ├── ConfirmDialog.tsx
│   │   │   ├── PageHeader.tsx
│   │   │   ├── ComingSoon.tsx
│   │   │   ├── TagInput.tsx
│   │   │   └── MediaPicker.tsx
│   │   └── layout/
│   │       ├── AppLayout.tsx
│   │       ├── Sidebar.tsx
│   │       ├── IconBar.tsx
│   │       └── LabelPanel.tsx
│   ├── hooks/
│   │   ├── useArticles.ts
│   │   ├── useCategories.ts
│   │   ├── useMedia.ts
│   │   └── useTags.ts
│   ├── pages/
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── articles/
│   │   ├── media/
│   │   ├── categories/
│   │   ├── tags/
│   │   └── placeholders/      — Phase 2-3 ComingSoon pages
│   ├── stores/
│   │   ├── authStore.ts
│   │   └── uiStore.ts
│   ├── routes/                — TanStack Router file-based routes
│   └── lib/
│       ├── utils.ts
│       └── validations.ts     — Zod schemas
├── public/
├── index.html
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 10. Environment Variables

```env
VITE_API_URL=https://api.haiindonesia.com
```

---

## 11. Out of Scope (Phase 1)

- Grafik/chart di dashboard
- Scheduled publish
- Revisi artikel (history)
- Notifikasi realtime
- Multi-site switching dari panel
- AI Assist
- Export laporan
