# 🍱 KantinGO

**Pesan makanan kantin kampus lebih cepat — pilih menu, tentukan jam ambil, bayar lewat QRIS, lalu ambil di warung tanpa antre.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Aiven_Free-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)

> 📄 **Catatan:** Dokumen ini disusun sebagai **cheatsheet presentasi UAS** sekaligus panduan teknis yang ramah pemula. Semua informasi mengacu langsung pada kode asli di repositori ini.

---

## 1. Latar Belakang & Tujuan

### Masalah yang Diselesaikan
Saat jam istirahat kampus, kantin selalu penuh. Mahasiswa harus mengantre dua kali (antre pesan + antre bayar), sementara penjual kewalahan mencatat pesanan manual dan menghitung kembalian.

### Target Pengguna
| Peran | Siapa Mereka? | Role di Sistem |
|-------|---------------|----------------|
| 👤 **Pembeli** | Mahasiswa, dosen, atau staf kampus | `customer` |
| 🏪 **Mitra / Warung** | Pemilik stan/warung di dalam kantin | `warung_owner` |
| 🛡️ **Admin** | Pengelola sistem KantinGO | `admin` |

### Solusi KantinGO
KantinGO menghadirkan sistem **pre-order & pick-up** berbasis web:
1. Pembeli memilih menu dari berbagai warung, menentukan jam pengambilan (*pickup time*), dan membayar non-tunai via QRIS.
2. Mitra menerima pesanan yang sudah lunas secara otomatis, menyiapkan makanan, lalu menandai pesanan siap diambil.
3. Admin memverifikasi pendaftaran warung baru dan memantau ringkasan dompet platform.

---

## 2. Fitur Utama

### 👤 Pembeli (`customer`)
- **Registrasi & Verifikasi OTP Email:** Daftar akun baru dan verifikasi kode 6 digit via email.
- **Jelajah Kantin & Warung:** Lihat daftar kantin, warung, kategori, menu populer, dan pencarian.
- **Detail Menu & Add-on:** Pilih varian/tambahan menu (*addon*) serta catatan khusus sebelum masuk keranjang.
- **Keranjang Multi-Warung:** Tambah menu dari satu atau beberapa warung sekaligus dalam satu kali checkout.
- **Checkout & Jadwal Ambil:** Pilih jam pengambilan (sesuai jam buka warung), pakai voucher, dan kirim order aman dari *double-click* (`Idempotency-Key`).
- **Pembayaran QRIS:** Tampilkan QR Code dengan batas waktu 15 menit dan deteksi lunas otomatis (*auto-refresh*).
- **Pantau Status & Konfirmasi Ambil:** Lacak status (`menunggu_pembayaran` → `diproses` → `siap` → `selesai`) dan konfirmasi saat makanan diambil.
- **Poin, Voucher & Ulasan:** Dapatkan poin otomatis setiap pesanan selesai, tukar poin jadi voucher, dan beri rating/ulasan ke warung.
- **Struk & Notifikasi:** Lihat struk digital pesanan dan notifikasi perubahan status pesanan.

### 🏪 Mitra / Warung (`warung_owner`)
- **Pendaftaran Warung:** Daftar sebagai mitra (status awal `pending` menunggu persetujuan admin).
- **Dashboard Statistik:** Pantau ringkasan pendapatan dan pesanan harian/bulanan.
- **Kelola Status Warung:** Buka/tutup warung secara instan (*toggle open*) dan edit profil/jam buka warung.
- **Kelola Menu & Add-on:** Tambah, edit, hapus menu, atur ketersediaan stok, dan kelola opsi tambahan (*addon*).
- **Kelola Pesanan Masuk:** Lihat pesanan yang sudah dibayar dan ubah status dari `diproses` menjadi `siap`.
- **Dompet & Penarikan Dana:** Pantau saldo tertahan (*pending*) dan saldo tersedia (*available*), atur rekening bank, serta ajukan penarikan saldo (*withdrawal*).

### 🛡️ Admin (`admin`)
- **Persetujuan Mitra:** Tinjau daftar warung pendaftar baru, lalu setujui (*approve*) atau tolak (*reject* beserta alasan).
- **Ringkasan Keuangan Platform:** Pantau rekap total saldo dompet seluruh warung dan transaksi platform.

---

## 3. Tech Stack

| Teknologi | Fungsi | Alasan Dipilih |
|-----------|--------|----------------|
| **React 19** | Library JavaScript untuk membangun tampilan antarmuka (UI) interaktif. | Populer, berbasis komponen yang mudah dipakai ulang, dan responsif di mobile maupun desktop. |
| **TypeScript 5.7** | Bahasa pemrograman di atas JavaScript yang punya pengecekan tipe data. | Mencegah error salah tipe data sejak sebelum kode dijalankan (*compile-time*). |
| **Vite 6** | Alat *build* dan *dev server* super cepat untuk frontend. | Waktu *startup* dan *hot reload* jauh lebih cepat dibanding bundler lama. |
| **TailwindCSS 4** | Framework CSS berbasis *utility class* (langsung pakai class seperti `p-4`, `bg-orange-500`). | Desain UI konsisten dan cepat dibuat tanpa menulis banyak file CSS terpisah. |
| **TanStack Query 5** | Library untuk mengambil, menyimpan (*cache*), dan menyinkronkan data dari API. | Mengurangi request berulang dan mempermudah loading/error state. |
| **React Router 7** | Mengatur perpindahan halaman (*routing*) di frontend tanpa reload browser. | Pengalaman terasa seperti aplikasi mobile (*Single Page Application*). |
| **qrcode.react** | Komponen React untuk mengubah teks URL pembayaran menjadi gambar QR Code. | Praktis untuk menampilkan QRIS simulasi langsung di browser. |
| **Laravel 13 (PHP 8.3)** | Framework backend untuk membuat REST API, logika bisnis, dan akses database. | Struktur rapi (MVC + Service + Policy), keamanan bawaan kuat, dan cepat dikembangkan. |
| **Laravel Sanctum** | Sistem autentikasi berbasis API Token (*Bearer Token*). | Ringan, cocok untuk arsitektur frontend-backend terpisah (SPA + REST API). |
| **PostgreSQL (Aiven)** | Sistem basis data relasional (SQL) untuk menyimpan seluruh data aplikasi. | Mendukung transaksi ACID (penting untuk saldo dompet & stok), fitur *partial unique index*, dan **gratis** di-hosting lewat paket Free Tier Aiven. |
| **Vercel** | Platform hosting *serverless* untuk frontend statis dan backend PHP (`vercel-php`). | Gratis untuk proyek kuliah, deploy otomatis dari GitHub, dan mendukung cron job bawaan. |
| **pnpm 12 & Composer 2** | *Package manager* untuk menginstal library JavaScript (`pnpm`) dan PHP (`composer`). | `pnpm` hemat ruang disk dan mendukung monorepo; `composer` standar industri PHP. |

---

## 4. Arsitektur Sistem

KantinGO menggunakan arsitektur **Monorepo** (satu repositori berisi `frontend/` dan `backend/`) yang di-deploy di **Vercel** dan terhubung ke database **PostgreSQL gratis di Aiven**.

```mermaid
flowchart LR
    User["👤 Pembeli / 🏪 Mitra / 🛡️ Admin<br/>(Browser / HP)"]

    subgraph Vercel["☁️ Vercel (Region bom1)"]
        FE["⚛️ Frontend SPA<br/>(React + Vite Static Build)"]
        BE["🐘 Backend REST API<br/>(Laravel 13 via vercel-php)"]
        Cron["⏰ Vercel Cron<br/>(03:00 UTC Harian)"]
    end

    subgraph External["🔌 Layanan Eksternal & Modul"]
        DB[("🐘 PostgreSQL<br/>(Aiven Free Tier)")]
        SMTP["📧 SMTP Server<br/>(Kirim Email OTP)"]
        QRIS["💳 Simulator QRIS<br/>(Internal PaymentGateway)"]
    end

    User -->|"1. Akses Web (HTTPS)"| FE
    FE -->|"2. Request JSON /api/v1/*<br/>(Bearer Token)"| BE
    BE -->|"3. Query SQL (SSL/TLS)"| DB
    BE -->|"4. Kirim Kode OTP"| SMTP
    BE <-->|"5. Buat & Verifikasi QRIS"| QRIS
    Cron -->|"Cleanup user belum verifikasi"| BE
```

**Penjelasan singkat alur:**
1. Semua permintaan halaman web (`/`) dilayani oleh **Frontend React** hasil *build* Vite.
2. Semua permintaan data (`/api/v1/*`) diteruskan oleh `vercel.json` ke entry point PHP serverless `backend/api/index.php`.
3. **Pembayaran QRIS** saat ini memakai `SimulatorPaymentGateway` internal (menghasilkan QR berisi link `/simulasi-bayar/{code}` yang bisa diklik/scan untuk simulasi bayar lunas).
4. **Email OTP** dikirim melalui konfigurasi SMTP (contoh di `.env.example`: `smtp.gmail.com`).

---

## 5. Struktur Folder

```text
KantinGO/
├── package.json                 # Script monorepo root (pnpm dev, build, typecheck)
├── pnpm-workspace.yaml          # Konfigurasi workspace pnpm
├── composer.json                # Konfigurasi Composer di root (untuk build Vercel/PaaS)
├── vercel.json                  # Konfigurasi routing, build, env, dan cron Vercel
├── README.md                    # Dokumentasi & cheatsheet presentasi ini
│
├── frontend/                    # Aplikasi Frontend (React + TypeScript + Vite)
│   ├── index.html               # Entry HTML utama
│   ├── package.json             # Dependensi & script khusus frontend
│   ├── vite.config.ts           # Konfigurasi Vite & TailwindCSS
│   ├── vercel.json              # Rewrite SPA untuk deployment frontend terpisah
│   ├── .env.example             # Template environment variable frontend
│   └── src/
│       ├── main.tsx             # Entry point React & seluruh definisi Route halaman
│       ├── index.css            # Styling global & konfigurasi Tailwind
│       ├── components/          # Komponen UI reusable (AppLayout, MenuCard, WarungCard, RequireAuth, dll.)
│       │   └── partner/         # Layout & navigasi khusus dashboard Mitra
│       ├── context/             # State global (VoucherContext, CartContext)
│       ├── lib/                 # Helper, API client, auth, format, mock data, context user/order/notif
│       │   ├── api.ts           # Semua fungsi pemanggilan endpoint backend
│       │   ├── auth.ts          # Manajemen token Sanctum, role user, dan apiFetch
│       │   ├── cart/            # State keranjang belanja
│       │   ├── orders/          # State daftar pesanan
│       │   ├── notifications/   # State notifikasi
│       │   ├── user/            # State profil user
│       │   └── mock/            # Data dummy lokal (hanya aktif jika VITE_USE_MOCK=true)
│       └── pages/               # Halaman-halaman aplikasi
│           ├── partner/         # Halaman aktif Mitra (PartnerDashboard, PartnerOrders, PartnerMenus, PartnerWallet, PartnerWarung)
│           └── admin/           # Halaman aktif Admin (AdminLayout, AdminPartners, AdminSummary)
│
└── backend/                     # Aplikasi Backend (Laravel 13 REST API)
    ├── api/index.php            # Entry point khusus Vercel Serverless PHP
    ├── Procfile                 # Konfigurasi start command untuk PaaS (Heroku/Railway-style)
    ├── composer.json            # Dependensi PHP & Laravel
    ├── .env.example             # Template environment variable backend
    ├── routes/
    │   └── api.php              # Daftar seluruh endpoint API /api/v1/*
    ├── bootstrap/app.php        # Konfigurasi routing, middleware alias, dan JSON exception handler
    ├── config/                  # Konfigurasi Laravel (database, cors, sanctum, payment, wallet, dll.)
    ├── app/
    │   ├── Contracts/           # Interface PaymentGateway (memudahkan ganti ke Midtrans/Xendit nanti)
    │   ├── Events/              # Event (PaymentPaid, OrderStatusChanged, OrderCompleted)
    │   ├── Listeners/           # Aksi otomatis saat event terjadi (tambah saldo wallet, beri poin, kirim notif)
    │   ├── Http/
    │   │   ├── Controllers/Api/V1/  # Controller API versi 1 (Auth, Order, Payment, Partner*, Admin*, dll.)
    │   │   ├── Middleware/      # Keamanan (RoleMiddleware, EnsureApprovedPartner, SecurityHeaders, AddEtag)
    │   │   ├── Requests/        # Validasi input form/JSON sebelum masuk controller
    │   │   └── Resources/       # Format output JSON agar konsisten
    │   ├── Models/              # Representasi tabel database (Eloquent ORM)
    │   ├── Policies/            # Aturan hak akses per data (misal: user hanya boleh lihat order miliknya)
    │   └── Services/            # Logika bisnis inti (EmailOtpService, SimulatorPaymentGateway, WalletService, AuditLogger, ImageUploadService)
    ├── database/
    │   ├── migrations/          # Skema pembuatan & perubahan tabel database
    │   ├── seeders/             # Data awal demo (UserSeeder, CatalogSeeder, VoucherSeeder, ReviewSeeder)
    │   └── factories/           # Generator data palsu untuk testing
    └── tests/Feature/           # Automated test API (Auth, OrderAndPayment, WalletAndPayout, SecurityAudit, dll.)
```

### Penjelasan Halaman Penting di `frontend/src/pages/`
| File Halaman | Route URL | Fungsi |
|--------------|-----------|--------|
| `Home.tsx` | `/` | Beranda pembeli: daftar kantin, kategori, menu populer, dan warung. |
| `Search.tsx` | `/search`, `/menus` | Pencarian menu dan warung berdasarkan kata kunci/kategori. |
| `Warung.tsx` & `CanteenDetail.tsx` | `/warung`, `/warung/:id` | Menampilkan daftar kantin/warung beserta menu di dalamnya. |
| `MenuDetail.tsx` | `/warung/:warungId/menu/:menuId` | Detail menu, pilihan *add-on*, catatan, dan tombol tambah ke keranjang. |
| `Cart.tsx` | `/cart` | Keranjang belanja (mendukung pengelompokan item per warung). |
| `Checkout.tsx` | `/checkout` | Pilih jam pengambilan (*pickup time*), pasang voucher, dan buat pesanan. |
| `PaymentQris.tsx` | `/payment/qris` | Menampilkan QR Code QRIS, hitung mundur 15 menit, dan cek status lunas otomatis. |
| `SimulasiBayar.tsx` | `/simulasi-bayar/:code` | Halaman simulasi scan QRIS untuk mengonfirmasi pembayaran secara instan. |
| `CheckoutSuccess.tsx` | `/checkout/success` | Halaman konfirmasi setelah pembayaran berhasil. |
| `Status.tsx` & `Receipt.tsx` | `/status`, `/status/:orderId` | Daftar pesanan aktif/riwayat, tombol konfirmasi ambil, dan struk digital. |
| `Review.tsx` | `/review/:orderId` | Form memberi bintang & ulasan setelah pesanan selesai. |
| `Voucher.tsx` & `VoucherSaya.tsx` | `/voucher`, `/voucher/saya` | Tukar poin dengan voucher dan lihat daftar voucher milik pembeli. |
| `Login.tsx`, `Register.tsx`, `VerifyEmail.tsx` | `/login`, `/register`, `/verifikasi-email` | Autentikasi akun dan verifikasi kode OTP 6 digit. |
| `partner/PartnerDashboard.tsx` | `/mitra` | Dashboard utama mitra warung (statistik pesanan & pendapatan). *(Catatan: file `MitraDashboard.tsx` dan `CanteenList.tsx` juga ada di folder `pages/`, namun route aktif memakai `partner/PartnerDashboard.tsx` dan `Warung.tsx`).* |
| `partner/PartnerOrders.tsx` | `/mitra/pesanan` | Daftar pesanan masuk untuk mitra dan tombol ubah status ke `siap`. |
| `partner/PartnerMenus.tsx` | `/mitra/menu` | Tambah, edit, hapus menu dan add-on milik warung. |
| `partner/PartnerWallet.tsx` | `/mitra/dompet` | Cek saldo pending/available, rekap bulanan, simpan rekening bank, dan tarik dana. |
| `admin/AdminPartners.tsx` & `AdminSummary.tsx` | `/admin`, `/admin/summary` | Halaman admin untuk menyetujui/menolak mitra baru dan melihat ringkasan saldo. |

---

## 6. Alur Kerja Utama (Pesan → Bayar → Ambil)

```text
[PEMBELI]                                  [SISTEM / BACKEND]                         [MITRA WARUNG]
1. Pilih menu & addon -> Keranjang
2. Checkout (pilih jam ambil + voucher) -> Buat Order (status: menunggu_pembayaran)
3. Masuk halaman QRIS                   -> Generate kode bayar (expired 15 menit)
4. Scan QR / buka /simulasi-bayar       -> Payment = paid, Order = diproses        -> Pesanan muncul di /mitra/pesanan
                                           Saldo PENDING warung bertambah
                                                                                      5. Masak pesanan -> klik "Siap Diambil"
                                        <- Order = siap + kirim Notifikasi         <- (status berubah jadi siap)
6. Ambil makanan & klik "Konfirmasi"    -> Order = selesai
                                           Saldo PENDING -> AVAILABLE (siap tarik)
                                           Pembeli dapat POIN otomatis
7. Beri ulasan (Review)                 -> Rating warung & menu terupdate
```

**Detail penting di balik layar:**
- **Idempotency-Key:** Saat klik *Checkout*, frontend mengirim header `Idempotency-Key` sehingga jika internet lambat dan tombol terklik 2x, pesanan tidak terbuat ganda.
- **Biaya Layanan:** Setiap transaksi menambahkan `SERVICE_FEE = Rp 1.500` (didefinisikan di `Order::SERVICE_FEE`).
- **Perhitungan Poin:** Pembeli mendapat `floor(total / 1000)` poin (minimal 1 poin) saat pesanan berstatus `selesai`.

---

## 7. Skema Database

Database PostgreSQL memiliki tabel inti berikut (di luar tabel bawaan Laravel seperti `sessions`, `cache`, `jobs`, `personal_access_tokens`):

```mermaid
erDiagram
    users ||--o{ warungs : "memiliki (owner_id)"
    users ||--o{ orders : "memesan"
    users ||--o{ user_vouchers : "mengklaim"
    users ||--o{ point_transactions : "riwayat poin"
    users ||--o{ reviews : "menulis"
    users ||--o{ notifications : "menerima"

    canteens ||--o{ warungs : "berisi"
    warungs ||--o{ menus : "menjual"
    warungs ||--o{ orders : "menerima"
    warungs ||--|| wallets : "memiliki dompet"

    categories ||--o{ menus : "mengelompokkan"
    menus ||--o{ menu_addons : "memiliki opsi"

    orders ||--|{ order_items : "berisi item"
    orders ||--o{ payments : "dibayar lewat"
    orders ||--o| reviews : "diulas pada"
    vouchers ||--o{ user_vouchers : "dimiliki user"
    vouchers ||--o{ orders : "dipakai di"

    wallets ||--o{ wallet_transactions : "mencatat mutasi"
    warungs ||--o| partner_bank_accounts : "rekening tujuan"
    warungs ||--o{ withdrawals : "pengajuan tarik dana"
```

### Ringkasan Fungsi Tabel Utama
| Kelompok | Nama Tabel | Fungsi Singkat |
|----------|------------|----------------|
| **Akun & Keamanan** | `users`, `email_otps`, `audit_logs` | Data pengguna/role, kode OTP verifikasi email, dan log aktivitas sensitif. |
| **Katalog** | `canteens`, `warungs`, `categories`, `menus`, `menu_addons` | Data gedung kantin, stan warung, kategori makanan, menu, dan opsi tambahannya. |
| **Transaksi** | `orders`, `order_items`, `payments` | Header pesanan (mendukung `checkout_group_id` multi-warung), detail item, dan data pembayaran QRIS. |
| **Promo & Loyalitas** | `vouchers`, `user_vouchers`, `point_transactions` | Master voucher, kepemilikan voucher user, serta riwayat penambahan/pemakaian poin. |
| **Dompet Mitra** | `wallets`, `wallet_transactions`, `partner_bank_accounts`, `withdrawals` | Saldo warung (`pending` & `available`), mutasi masuk/keluar, rekening bank, dan pencairan dana. |
| **Interaksi & Media** | `reviews`, `notifications`, `media` | Ulasan pembeli, notifikasi dalam aplikasi, dan penyimpanan metadata gambar. |

---

## 8. Deployment (Vercel + PostgreSQL Aiven Gratis)

Project ini dirancang khusus agar bisa di-hosting **100% gratis** untuk kebutuhan produksi/demo UAS dengan kombinasi **Vercel** (Frontend + Backend Serverless) dan **Aiven Free Tier** (Database PostgreSQL). *(Di repo juga tersedia `backend/Procfile` jika suatu saat ingin memindahkan backend ke PaaS seperti Heroku/Railway.)*

### Mengapa Kombinasi Laravel + PostgreSQL (Aiven) + Vercel?
1. **Aiven Free Tier untuk PostgreSQL:** Aiven menyediakan layanan *Managed PostgreSQL* gratis yang aktif 24/7 dan dapat diakses dari internet dengan koneksi aman (SSL/TLS). Karena itu, konfigurasi [config/database.php](file:///home/athar/Documents/GitHub/KantinGO/backend/config/database.php) dan migrasi Laravel (`2026_11_25_140000`, `2026_12_01_000000`, `2026_12_02_000002`) sudah dilengkapi dukungan khusus driver `pgsql` (termasuk *check constraint* dan *partial unique index* `WHERE status = 'pending'`).
2. **Vercel Menjalankan Frontend & Backend Sekaligus:** Vercel tidak hanya meng-host React statis, tetapi juga menjalankan Laravel secara *serverless* lewat runtime PHP (`vercel-php@0.7.3`) melalui entry point `backend/api/index.php`.
3. **Penyesuaian Serverless di `vercel.json`:**
   - **Routing Monorepo:** Request ke `/api/*` dan `/sanctum/*` diteruskan ke `backend/api/index.php`, sedangkan path lainnya diarahkan ke hasil build React (`frontend/dist/`).
   - **Filesystem Read-Only:** Karena Vercel serverless tidak menyimpan file lokal secara permanen, cache Laravel (`APP_CONFIG_CACHE`, `APP_ROUTES_CACHE`, `VIEW_COMPILED_PATH`, dll.) diarahkan ke `/tmp`.
   - **Session & Cache di Database:** `SESSION_DRIVER=database` dan `CACHE_STORE=database` agar data sesi/cache tersimpan aman di PostgreSQL Aiven, bukan di memory container yang bisa mati kapan saja.
   - **Logging & Hashing:** `LOG_CHANNEL=stderr` agar error PHP/Laravel langsung terlihat di Vercel Logs, serta `HASH_DRIVER=bcrypt` (`BCRYPT_ROUNDS=11`) agar optimal di runtime `vercel-php`.
   - **Vercel Cron Job:** Memanggil `/api/v1/cron/cleanup-unverified` setiap hari pukul `03:00` UTC untuk membersihkan akun yang tidak kunjung verifikasi email.

### Environment Variables yang Dibutuhkan
*(Hanya nama variabel — **jangan pernah** menuliskan nilai asli/rahasia di README atau Git!)*

#### Backend (diatur di Dashboard Vercel / `.env` server)
| Nama Variabel | Fungsi |
|---------------|--------|
| `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL` | Identitas aplikasi, mode `production`, dan kunci enkripsi Laravel. |
| `FRONTEND_URL` | URL frontend produksi (dipakai untuk aturan CORS & link QRIS). |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Koneksi ke database PostgreSQL Aiven (`DB_CONNECTION=pgsql`). |
| `DB_SSLMODE` | Mode SSL koneksi PostgreSQL Aiven (diatur `require` di produksi; default `prefer` di [database.php](file:///home/athar/Documents/GitHub/KantinGO/backend/config/database.php)). |
| `PAYMENT_DRIVER`, `PAYMENT_SIMULATOR_ENABLED` | Pengaturan driver pembayaran (`simulator`) dan izin aktif/tidaknya simulator. |
| `PLATFORM_FEE_PERCENT`, `PAYOUT_MIN_AMOUNT`, `WALLET_ADMIN_FEE` | Pengaturan biaya platform & batas minimal penarikan dana mitra. |
| `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` | Konfigurasi SMTP untuk mengirim email kode OTP. |
| `CRON_SECRET` | Token rahasia untuk mengamankan endpoint cron `/api/v1/cron/cleanup-unverified`. |
| `SEED_PASSWORD` | Password default akun demo saat menjalankan seeder. |

#### Frontend (diatur di Vercel / `frontend/.env`)
| Nama Variabel | Fungsi |
|---------------|--------|
| `VITE_API_URL` | Base URL backend API (misal `/api/v1` jika satu domain di Vercel, atau `http://localhost:8000/api/v1` di lokal). |
| `VITE_USE_MOCK` | `false` untuk pakai backend asli, `true` untuk mode data dummy lokal tanpa backend. |

---

## 9. Cara Menjalankan Lokal

### Prerequisites (Alat yang Harus Terpasang)
- **Git**
- **Node.js** versi >= 22
- **pnpm** versi 12 (`corepack enable && corepack prepare pnpm@12.18.0 --activate`)
- **PHP** versi >= 8.3 (dengan ekstensi `pdo_pgsql` / `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `zip`, `ctype`, `fileinfo`, `tokenizer`)
- **Composer** versi 2
- **PostgreSQL** (disarankan, sama dengan Aiven) atau MariaDB/MySQL lokal via Laragon/Docker

### Langkah Instalasi
1. **Clone repositori & install dependensi root/frontend:**
   ```bash
   git clone https://github.com/athartartar/KantinGO.git
   cd KantinGO
   pnpm install
   ```
2. **Install dependensi backend:**
   ```bash
   cd backend
   composer install
   ```
3. **Siapkan database lokal (PostgreSQL / MariaDB):**
   Buat database baru bernama `kantingo` di PostgreSQL lokal (atau langsung hubungkan ke instance PostgreSQL Aiven).
4. **Konfigurasi environment backend:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Buka `backend/.env`, ubah `DB_CONNECTION=pgsql` (catatan: template `.env.example` masih berisi default `mariadb`, sesuaikan ke `pgsql` + `DB_PORT=5432` untuk PostgreSQL lokal atau port Aiven), isi `DB_USERNAME` & `DB_PASSWORD`, set `APP_ENV=local`, `APP_DEBUG=true`, `PAYMENT_SIMULATOR_ENABLED=true`, dan isi `SEED_PASSWORD=password123` (bebas).
5. **Jalankan migrasi & data awal (seeder):**
   ```bash
   php artisan migrate
   php artisan db:seed
   cd ..
   ```
6. **Konfigurasi environment frontend:**
   ```bash
   cp frontend/.env.example frontend/.env
   ```
   *(Default sudah mengarah ke `http://localhost:8000/api/v1` dan `VITE_USE_MOCK=false`.)*

### Menjalankan Aplikasi
```bash
# Jalankan frontend (port 5173) & backend (port 8000) bersamaan dari root:
pnpm dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8000/api/v1`
- **Health Check:** `http://localhost:8000/api/v1/health`

### Akun Demo (Hasil `db:seed`)
Password semua akun sesuai nilai `SEED_PASSWORD` di `backend/.env`:
| Peran | Email |
|-------|-------|
| 👤 Pembeli | `customer1@kantingo.id` / `customer2@kantingo.id` |
| 🏪 Mitra (Disetujui) | `mitra@kantingo.id` |
| 🏪 Mitra (Menunggu Approval) | `mitra.pending@kantingo.id` |
| 🛡️ Admin | `admin@kantingo.id` |

---

## 10. Catatan Presentasi (Cheatsheet UAS)

### ⏱️ Elevator Pitch (30 Detik)
> *"KantinGO adalah aplikasi web pre-order dan pick-up untuk kantin kampus. Mahasiswa bisa memilih menu dari beberapa warung sekaligus, menentukan jam pengambilan, membayar non-tunai lewat QRIS, lalu tinggal ambil saat makanan sudah siap tanpa antre. Di sisi penjual, mitra warung punya dashboard untuk kelola menu, terima pesanan lunas secara otomatis, dan mencairkan saldo penghasilan mereka."*

### 🎯 5 Poin Kunci yang Harus Disebutkan
1. **Multi-Role System:** Ada 3 peran dengan hak akses terpisah — Pembeli (`customer`), Mitra Warung (`warung_owner`), dan Admin (`admin`).
2. **Checkout Multi-Warung & Idempotency:** Satu kali checkout bisa membeli dari beberapa warung sekaligus (`checkout_group_id`) dan aman dari klik ganda berkat `Idempotency-Key`.
3. **Escrow / Wallet Bertahap:** Uang pembayaran masuk ke saldo `pending` mitra dulu saat lunas, dan baru berpindah ke saldo `available` (bisa ditarik) setelah pembeli mengonfirmasi pesanan diambil.
4. **Keamanan Berlapis:** Password di-hash (`argon2id`/`bcrypt`), verifikasi OTP email, token Sanctum kedaluwarsa 12 jam, rate limiting login, hingga *audit log*.
5. **Arsitektur Modern & Serverless:** Frontend React 19 + TypeScript berkomunikasi dengan REST API Laravel 13, di-deploy di Vercel dengan database PostgreSQL gratis di Aiven.

### ⚖️ Kelebihan & Keterbatasan Project
| Kelebihan | Keterbatasan |
|-----------|--------------|
| Alur bisnis lengkap dari pesan, bayar, dompet mitra, poin, hingga ulasan. | Pembayaran QRIS masih menggunakan **simulator internal** (belum terhubung ke Midtrans/Xendit asli). |
| Keamanan API sangat diperhatikan (Policy, Rate Limit, Timing-attack protection, Audit Log). | Update status masih menggunakan *polling* berkala (`useAutoRefresh`), belum memakai WebSocket/real-time push. |
| Sudah memiliki *automated feature tests* di `backend/tests/Feature/`. | Upload media/gambar di environment serverless Vercel bersifat *ephemeral* jika memakai disk lokal (perlu object storage seperti S3 untuk skala produksi besar). |

---

## 11. FAQ Dosen (Simulasi Tanya Jawab Penguji)

1. **Kenapa memilih React dibanding Blade bawaan Laravel?**
   > Karena kami ingin memisahkan tampilan (*frontend*) dan logika/data (*backend*) lewat REST API. Dengan React + Vite, perpindahan halaman terasa cepat tanpa reload (SPA) dan API Laravel yang sama siap dipakai jika nanti ingin dibuatkan aplikasi mobile (Android/iOS).

2. **Bagaimana keamanan login dan proteksi datanya?**
   > Kami memakai **Laravel Sanctum** dengan *Bearer Token* yang punya masa berlaku 12 jam dan hak akses sesuai role (*abilities*). Password di-hash, registrasi wajib verifikasi OTP email, endpoint auth dibatasi dengan *rate limiter* agar tidak kena *brute-force*, dan setiap akses data dicek lewat Laravel Policy (pembeli A tidak bisa mengintip order pembeli B).

3. **Bagaimana alur pembayaran QRIS bekerja? Apakah sudah uang asli?**
   > Belum uang asli — kami mengimplementasikan *interface* `PaymentGateway` dengan `SimulatorPaymentGateway`. Saat checkout, backend membuat kode pembayaran berlaku 15 menit dan frontend merendernya jadi QR Code (`qrcode.react`). Saat link QR dibuka, status otomatis berubah `paid` dan memicu event ke order & dompet mitra. Ke depannya, tinggal membuat class baru (misal `MidtransPaymentGateway`) tanpa mengubah controller.

4. **Bagaimana jika pembeli tidak sengaja klik tombol Bayar / Checkout dua kali?**
   > Frontend mengirim header `Idempotency-Key` unik setiap transaksi. Di backend (`OrderController@store`), jika key tersebut sudah pernah diproses untuk user yang sama, sistem mengembalikan order yang sudah ada (HTTP 200) alih-alih membuat pesanan kembar.

5. **Bagaimana cara mencegah kecurangan saldo di dompet mitra?**
   > Kami menggunakan transaksi database (`DB::transaction`) dengan *pessimistic locking* (`lockForUpdate()`) saat memproses pembayaran dan penarikan dana. Selain itu, dana hasil penjualan masuk ke saldo `pending` terlebih dahulu dan baru menjadi `available` setelah pesanan berstatus `selesai`.

6. **Bagaimana cara aplikasi menangani jika ada user memesan dari 2 warung berbeda sekaligus?**
   > Backend secara otomatis memecah keranjang menjadi 2 record `orders` (satu per warung) yang diikat dengan satu `checkout_group_id` yang sama, sehingga pembeli cukup melakukan **satu kali pembayaran QRIS** untuk total gabungan kedua warung tersebut.

7. **Kenapa memakai PostgreSQL di Aiven dan hosting di Vercel?**
   > Aiven menyediakan paket **Free Tier untuk PostgreSQL** yang aktif 24/7 dan mendukung koneksi SSL (`DB_SSLMODE=require`), sehingga kami tidak perlu biaya sewa VPS. Di sisi lain, Vercel bisa menjalankan **Frontend React** sekaligus **Backend Laravel (serverless via `vercel-php`)** dari satu monorepo GitHub secara gratis. Di Laravel sendiri, migrasi kami sudah mendukung fitur khusus PostgreSQL seperti *partial unique index* untuk mencegah double payment.

8. **Apakah aplikasi ini sudah diuji?**
   > Ya, di backend tersedia *Feature Tests* (`backend/tests/Feature/`) yang menguji autentikasi, OTP, alur order & pembayaran, dompet & penarikan dana, hak akses mitra/admin, serta audit keamanan.

---

## 12. Glosarium

| Istilah | Arti Sederhana |
|---------|----------------|
| **API (REST API)** | Jembatan komunikasi berbasis HTTP/JSON antara tampilan depan (Frontend) dan server (Backend). |
| **Bearer Token / Sanctum** | "Kunci digital" yang dikirim di header setiap request agar server tahu siapa user yang sedang login. |
| **CORS** | Aturan keamanan browser yang mengizinkan frontend (misal port 5173) mengakses backend (misal port 8000). |
| **Cron Job** | Tugas terjadwal otomatis di server (di KantinGO berjalan jam 03:00 UTC untuk hapus akun belum verifikasi). |
| **Eloquent ORM** | Fitur Laravel untuk berinteraksi dengan tabel database menggunakan kode PHP, tanpa banyak menulis query SQL mentah. |
| **Idempotency Key** | Kode unik per transaksi agar request yang terkirim berulang kali hanya diproses satu kali. |
| **Migration & Seeder** | *Migration* = cetak biru struktur tabel database; *Seeder* = skrip pengisi data awal/demo ke database. |
| **Monorepo** | Pola penyimpanan di mana kode frontend dan backend diletakkan dalam satu repositori Git yang sama. |
| **OTP (One-Time Password)** | Kode verifikasi sekali pakai (6 digit) yang dikirim ke email saat mendaftar. |
| **Polling (`useAutoRefresh`)** | Teknik di frontend untuk mengecek data terbaru ke server secara berkala setiap beberapa detik. |
| **QRIS** | Standar kode QR pembayaran nasional Indonesia (di project ini disimulasikan secara internal). |
| **SPA (Single Page Application)** | Aplikasi web yang memuat satu halaman HTML utama lalu mengganti isinya secara dinamis lewat JavaScript tanpa reload penuh. |
