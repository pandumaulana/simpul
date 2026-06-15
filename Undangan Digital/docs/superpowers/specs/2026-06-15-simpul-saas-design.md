# SIMPUL — SaaS Undangan Digital: Product Requirements Document

**Tanggal:** 2026-06-15
**Status:** Draft — Disetujui untuk implementasi
**Stack:** Laravel 11 API + React 18 Frontend

---

## 1. Overview & Problem Statement

### Produk
SIMPUL adalah platform SaaS undangan digital berbasis web yang ditujukan untuk pasar Indonesia.

### Masalah
Undangan acara fisik (pernikahan, khitanan, ulang tahun) mahal untuk dicetak dan dikirim, lambat dalam distribusi, dan tidak bisa diukur. Solusi digital yang ada (Canva, website builder umum) tidak spesifik untuk konteks undangan Indonesia — tidak ada hitung mundur akad/resepsi, amplop digital, RSVP terintegrasi, maupun notifikasi WhatsApp ke tamu.

### Solusi
Platform SaaS dua sisi:
- **B2C (Individu):** Buat undangan cantik dalam menit, sebar via link WhatsApp, terima RSVP dan amplop digital
- **B2B (Organizer):** Kelola banyak undangan klien sekaligus dari satu dashboard, dengan white-label opsional

### Target Pasar
Indonesia. Segmen utama: pasangan yang akan menikah usia 22–35 tahun, middle class urban, familiar dengan WhatsApp. Segmen sekunder: wedding organizer, event planner, EO khitanan/ulang tahun.

### Ukuran Peluang
±2 juta pernikahan/tahun di Indonesia. Asumsi penetrasi awal 0,1% = 2.000 pelanggan berbayar pada tahun pertama.

---

## 2. Target Users & Personas

### Persona 1 — Salma (Individu/B2C)
- Usia 26, calon pengantin, tinggal di Bandung
- Budget terbatas, tidak mau repot cetak undangan
- Familiar WhatsApp, Instagram, Canva
- **Kebutuhan:** Undangan cantik, sebar via WA, tahu siapa yang konfirmasi hadir, terima transfer digital
- **Journey:** Paket Free → upgrade ke Pro menjelang hari H

### Persona 2 — Rizky (Wedding Organizer/B2B)
- Usia 32, punya WO dengan 5–10 klien aktif per bulan
- Butuh kelola banyak undangan sekaligus tanpa login-logout
- Ingin branding sendiri (logo WO-nya, bukan logo SIMPUL)
- **Kebutuhan:** Multi-project dashboard, white-label, laporan RSVP per klien
- **Journey:** Langsung paket Organizer (bulanan)

### Persona 3 — Admin SIMPUL (Internal)
- Verifikasi pembayaran transfer manual
- Aktivasi/nonaktifkan akun & paket
- Pantau metrik platform secara keseluruhan

### Jobs-to-be-done Utama
1. *"Saya mau sebar undangan ke 300 orang via WA tanpa cetak"*
2. *"Saya mau tahu siapa yang sudah konfirmasi hadir"*
3. *"Saya mau terima amplop digital dari tamu yang jauh"*
4. *"Saya mau kelola 8 undangan klien dari satu tempat"*

---

## 3. Fitur & Scope

### Paket & Limit

| Fitur | Free | Pro (Rp 99K/acara) | Organizer (Rp 299K/bulan) |
|-------|------|--------------------|--------------------------|
| Undangan aktif | 1 | Unlimited | Unlimited |
| Jumlah tamu RSVP | 50 | Unlimited | Unlimited |
| Template | 3 basic | Semua template | Semua template |
| Amplop digital | ✗ | ✓ | ✓ |
| Notifikasi WA ke tamu | ✗ | ✓ (link blast) | ✓ |
| Custom slug URL | ✗ | ✓ | ✓ |
| White-label (logo sendiri) | ✗ | ✗ | ✓ |
| Multi-klien dashboard | ✗ | ✗ | ✓ |
| Laporan & export CSV | ✗ | ✓ | ✓ |

### Pembayaran
Transfer manual ke rekening Mandiri a.n. Pandu Maulana — No. Rek. 9000034978875. Konfirmasi via upload bukti transfer + verifikasi manual admin.

### Prioritas Fitur MVP

**P0 — Harus ada di launch:**
- Auth (register / login / forgot password)
- Editor undangan (basis dari prototype SIMPUL yang sudah ada)
- Tampilan tamu via link unik (`simpul.id/u/{slug}`)
- RSVP form + buku tamu
- Dashboard host (metrik, daftar tamu)
- Upload foto (galeri)
- Amplop digital (rekening bank + QRIS statis)
- Sistem upgrade + konfirmasi transfer manual
- Admin panel (verifikasi bayar, kelola user & paket)

**P1 — Segera setelah launch:**
- Blast link undangan via WhatsApp (generate pesan + link, user kirim sendiri)
- Notifikasi WA ke host saat ada RSVP baru (via Fonnte)
- Hitung mundur real-time
- Background musik
- Custom slug URL

**P2 — Post-MVP:**
- Template marketplace
- Subdomain white-label organizer
- Export PDF buku tamu
- Statistik views per tamu (tracking per link unik)
- Multi-bahasa (EN)

**Di luar scope MVP:**
- Mobile app native
- Payment gateway otomatis (Midtrans)
- Video undangan
- Live streaming terintegrasi

---

## 4. Arsitektur Sistem

```
┌─────────────────────────────────────────────────────┐
│                   CLIENT LAYER                       │
│  React SPA (SIMPUL Frontend)                        │
│  • Landing page  • Editor  • Dashboard  • Undangan  │
└──────────────────────┬──────────────────────────────┘
                       │ REST API (JSON)
┌──────────────────────▼──────────────────────────────┐
│                  API LAYER (Laravel 11)              │
│  • Auth (Sanctum)    • Invitation CRUD               │
│  • RSVP              • Media upload                  │
│  • Payment confirm   • Queue jobs                    │
└──────┬───────────────┬───────────────────────────────┘
       │               │
┌──────▼──────┐  ┌─────▼──────────────────────────────┐
│   MySQL 8   │  │         SERVICES EKSTERNAL          │
│  • users    │  │  • Fonnte (notifikasi WhatsApp)     │
│  • invites  │  │  • Local disk / Cloudflare R2 (foto)│
│  • guests   │  │  • SMTP / Mailgun (email)           │
│  • payments │  └────────────────────────────────────┘
└─────────────┘
       │
┌──────▼──────────────────────────────────────────────┐
│         ADMIN PANEL (Laravel Filament v3)            │
│  • Verifikasi pembayaran  • Kelola user & paket      │
└─────────────────────────────────────────────────────┘
```

### Keputusan Arsitektur Kunci
- **Laravel Sanctum** untuk auth SPA — token-based, cocok untuk React frontend
- **Laravel Queue (database driver)** untuk notifikasi WA async — tidak membutuhkan Redis pada MVP
- **Storage foto:** local disk di VPS terlebih dahulu, path migrasi ke Cloudflare R2 saat skala
- **Admin panel: Laravel Filament v3** — gratis, cepat dibangun, sudah include tabel + form manajemen
- **Slug undangan:** `simpul.id/u/{slug}` — slug unik per undangan, bisa custom di paket Pro
- **Multi-tenant organizer:** satu akun bisa punya banyak "project" (undangan klien), bukan subdomain terpisah untuk MVP
- **Deploy:** VPS tunggal Nginx + PHP-FPM + MySQL, React sebagai static files diserve Nginx, Laravel di `/api/*`

---

## 5. Data Model

```sql
users
  id, name, email, password
  role: ENUM(individual, organizer, admin)
  plan: ENUM(free, pro, organizer)
  plan_expires_at
  timestamps

invitations
  id, user_id (FK → users)
  slug VARCHAR UNIQUE
  title, type: ENUM(pernikahan, khitanan, ultah, wisuda, lainnya)
  data JSON          -- konten editor: nama, tanggal, acara, quote, dll
  theme JSON         -- palette, font, radius, density
  blocks JSON        -- urutan & visibilitas section
  status: ENUM(draft, active, archived)
  music_url
  cover_text
  timestamps

guests
  id, invitation_id (FK → invitations)
  name, phone, email
  rsvp_status: ENUM(pending, hadir, tidak_hadir)
  pax INT            -- jumlah orang yang hadir
  message TEXT       -- pesan buku tamu
  opened_at          -- tracking pertama kali buka undangan
  timestamps

digital_envelopes
  id, invitation_id (FK → invitations)
  bank_name, account_number, account_name
  qris_image_url
  timestamps

payments
  id, user_id (FK → users)
  plan: ENUM(pro, organizer)
  amount INT
  bank_from, transfer_proof_url
  status: ENUM(pending, confirmed, rejected)
  confirmed_at, confirmed_by (FK → users admin)
  timestamps

wa_notifications
  id, invitation_id, guest_id
  type: ENUM(rsvp_confirm, blast_invite, host_rsvp_alert)
  status: ENUM(pending, sent, failed)
  sent_at
  timestamps

organizer_clients          -- hanya untuk role organizer
  id, organizer_id (FK → users)
  client_name, client_email, client_phone
  timestamps
```

### Keputusan Desain Data
- Konten undangan disimpan sebagai **JSON column** (`data`, `theme`, `blocks`) — fleksibel untuk berbagai tipe acara tanpa migrasi schema tiap tambah field baru
- `guests` terpisah dari `users` — tamu tidak perlu punya akun SIMPUL
- `payments` menyimpan foto bukti transfer untuk verifikasi manual admin, akses terbatas hanya admin

---

## 6. User Flows

### Flow 1 — Individu Buat Undangan (Free → Upgrade)
```
Landing page
  → Register / Login
  → Dashboard → "Buat Undangan Baru"
  → Pilih tipe acara (Pernikahan / Khitanan / Ulang Tahun / dll)
  → Pilih template
  → Editor: isi konten, atur tema, susun blok
  → Preview tampilan tamu
  → Publish → dapat link: simpul.id/u/nama-acara
  → [Paket Free] Hit limit 50 tamu
  → Notif "Upgrade ke Pro untuk unlimited"
  → Halaman upgrade → isi form → upload bukti transfer
  → Tunggu konfirmasi admin (target: < 2 jam)
  → Email/WA notif "Akun Pro aktif ✓"
  → Fitur Pro terbuka: amplop digital, blast WA, export CSV
```

### Flow 2 — Tamu Buka Undangan
```
Terima link WA dari pengantin
  → Buka simpul.id/u/salma-arif?to=Budi
  → Cover undangan muncul (menampilkan nama tamu dari query param)
  → Tap "Buka Undangan" → cover slide up dengan animasi
  → Scroll: mempelai → hitung mundur → acara → galeri → lokasi
  → RSVP form → isi nama, konfirmasi hadir/tidak, pesan
  → Submit → "Terima kasih, Budi! Sampai jumpa 12 Sep 🎉"
  → [Opsional] Tap amplop digital → tampil rekening & QRIS
```

### Flow 3 — Organizer Kelola Klien
```
Register sebagai Organizer → upgrade paket
  → Dashboard → Tab "Klien"
  → "Tambah Klien" → isi nama, kontak klien
  → "Buat Undangan untuk Klien ini"
  → Editor (sama seperti individu)
  → Publish → link dikirim ke klien
  → Dashboard organizer: semua undangan klien dalam satu view
    (status, RSVP count, total views)
```

### Flow 4 — Admin Konfirmasi Pembayaran
```
User upload bukti transfer
  → Admin dapat notifikasi email
  → Login admin panel (Filament)
  → Tab "Pembayaran Pending"
  → Lihat detail: nama user, paket, nominal, foto bukti
  → Konfirmasi atau Tolak
  → Sistem otomatis aktifkan paket user + set expires_at
  → User dapat email "Paket Pro aktif ✓"
```

---

## 7. Tech Stack

| Layer | Teknologi | Alasan |
|-------|-----------|--------|
| Frontend | React 18 + Vite | Lanjutan prototype SIMPUL, bundler ringan |
| Routing | React Router v6 | SPA routing standar |
| Styling | CSS Variables + Tailwind | Theming sudah pakai CSS vars dari prototype |
| State management | Zustand | Ringan, cocok untuk editor state kompleks |
| Backend | Laravel 11 | Ekosistem familiar, queue & auth bawaan |
| Auth | Laravel Sanctum | Token SPA, battle-tested |
| Database | MySQL 8 | Sesuai VPS existing |
| Admin panel | Laravel Filament v3 | Cepat dibangun, gratis, fitur lengkap |
| Queue | Laravel Queue (DB driver) | Tidak perlu Redis untuk MVP |
| Storage | Local disk → Cloudflare R2 | Mulai simple, migrate saat butuh |
| WA Notifikasi | Fonnte API | Murah, mudah, provider Indonesia |
| Email | SMTP (Gmail/Mailgun) | Notif aktivasi & konfirmasi bayar |
| Deploy | VPS Nginx + PHP-FPM | Sama seperti pola PANDU CMS |

---

## 8. Non-Functional Requirements

### Performance
- Halaman undangan tamu load < 2 detik (critical — tamu buka dari WA mobile)
- Editor auto-save setiap 30 detik ke backend
- Gambar dikompresi otomatis saat upload (max 1MB setelah kompresi)

### Availability
- Target uptime 99% — VPS single node cukup untuk MVP
- Backup database harian via mysqldump ke storage terpisah

### Security
- Setiap undangan hanya bisa diedit oleh pemiliknya (policy check di setiap request)
- Upload file: validasi tipe (jpg/png/webp) + max 5MB per file
- Rate limiting pada endpoint RSVP (max 10 req/menit per IP) untuk cegah spam
- Foto bukti transfer tersimpan di path private, tidak bisa diakses publik
- HTTPS wajib (Let's Encrypt via Certbot)

### Skalabilitas Target MVP
- 500 undangan aktif, 10.000 tamu — VPS 4 core / 8GB RAM cukup
- Jika melebihi: pisah queue worker ke proses terpisah, pertimbangkan Redis

---

## 9. Roadmap Rilis

| Fase | Durasi Estimasi | Deliverable |
|------|----------------|-------------|
| **Phase 1** | 3–4 minggu | Auth, editor (dari prototype), tampilan tamu, RSVP, dashboard host |
| **Phase 2** | 2 minggu | Amplop digital, sistem upgrade, admin panel, konfirmasi bayar |
| **Phase 3** | 2 minggu | Blast WA (link generator), notif WA host via Fonnte, custom slug, export CSV |
| **Launch Beta** | — | Soft launch, onboard 50 user pertama |
| **Phase 4** | Ongoing | Template baru, statistik views, feedback loop dari user beta |

---

*PRD ini menjadi acuan implementasi SIMPUL SaaS. Setiap perubahan scope yang signifikan harus didiskusikan dan didokumentasikan di sini sebelum diimplementasikan.*
