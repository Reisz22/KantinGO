# 🍱 KantinGO

**Aplikasi web pre-order dan pick-up makanan kantin — pilih menu, tentukan jam ambil, bayar lewat QRIS, lalu ambil di warung tanpa antre.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Aiven_Free-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)

---

## Daftar Isi

- [1. Latar Belakang & Tujuan](#1-latar-belakang--tujuan)
- [2. Fitur Utama](#2-fitur-utama)
- [3. Alasan Pemilihan Teknologi](#3-alasan-pemilihan-teknologi)
- [4. Arsitektur Sistem](#4-arsitektur-sistem)
- [5. Fitur Teknis](#5-fitur-teknis)
  - [Fitur Teknis Backend](#fitur-teknis-backend)
  - [Fitur Teknis Frontend](#fitur-teknis-frontend)
- [6. Struktur Folder](#6-struktur-folder)
- [7. Alur Kerja Utama](#7-alur-kerja-utama)
- [8. Skema Database](#8-skema-database)
- [9. Deployment (Vercel + PostgreSQL Aiven)](#9-deployment-vercel--postgresql-aiven)
- [10. Cara Menjalankan Lokal](#10-cara-menjalankan-lokal)
- [11. Tanya Jawab Teknis](#11-tanya-jawab-teknis)
- [12. Glosarium](#12-glosarium)

---

## 1. Latar Belakang & Tujuan

### Masalah yang Diselesaikan
- **Antrean menumpuk saat jam istirahat:** Pembeli harus mengantre dua kali (antre memesan lalu antre membayar).
- **Pencatatan manual rawan keliru:** Pemilik warung kesulitan mencatat pesanan ramai sekaligus menghitung kembalian tunai.

### Target Pengguna & Solusi
| Peran | Pengguna | Role Sistem | Solusi yang Disediakan |
|-------|----------|-------------|------------------------|
| 👤 **Pembeli** | Pelanggan kantin | `customer` | Pesan menu dari banyak warung sekaligus, pilih jam ambil, dan bayar non-tunai lewat QRIS. |
| 🏪 **Mitra / Warung** | Pemilik stan kantin | `warung_owner` | Terima pesanan yang sudah lunas otomatis, kelola menu/status buka, dan tarik saldo penghasilan. |
| 🛡️ **Admin** | Pengelola platform | `admin` | Verifikasi pendaftaran warung baru dan pantau ringkasan saldo seluruh platform. |

---

## 2. Fitur Utama

### 👤 Pembeli (`customer`)
- **Registrasi & Verifikasi OTP:** Daftar akun dan verifikasi kode 6 digit via email.
- **Jelajah Kantin & Warung:** Lihat daftar kantin, warung, kategori, menu populer, dan pencarian.
- **Detail Menu & Add-on:** Pilih varian/tambahan (*addon*) serta catatan khusus sebelum masuk keranjang.
- **Keranjang Multi-Warung:** Gabungkan menu dari beberapa warung dalam satu kali checkout.
- **Checkout & Jadwal Ambil:** Tentukan jam pengambilan, pakai voucher, dan kirim pesanan dengan proteksi klik ganda (`Idempotency-Key`).
- **Pembayaran QRIS:** Tampilkan QR Code (batas waktu 15 menit) dengan pembaruan status otomatis.
- **Pantau Status & Konfirmasi Ambil:** Lacak status (`menunggu_pembayaran` → `diproses` → `siap` → `selesai`) dan konfirmasi saat makanan diambil.
- **Poin, Voucher & Ulasan:** Dapatkan poin otomatis saat pesanan selesai, tukar jadi voucher, dan beri rating/ulasan.
- **Struk & Notifikasi:** Lihat struk digital dan notifikasi perubahan status pesanan.

### 🏪 Mitra / Warung (`warung_owner`)
- **Pendaftaran Warung:** Daftar sebagai mitra (status awal `pending` menunggu persetujuan admin).
- **Dashboard Statistik:** Pantau ringkasan jumlah pesanan dan pendapatan.
- **Kelola Status Warung:** Buka/tutup warung secara instan (*toggle open*) dan ubah profil/jam buka.
- **Kelola Menu & Add-on:** Tambah, edit, hapus menu, atur ketersediaan, serta kelola opsi tambahan.
- **Kelola Pesanan Masuk:** Lihat pesanan lunas dan ubah status dari `diproses` menjadi `siap`.
- **Dompet & Penarikan Dana:** Pantau saldo tertahan (*pending*) dan saldo siap tarik (*available*), simpan rekening bank, serta ajukan pencairan.

### 🛡️ Admin (`admin`)
- **Persetujuan Mitra:** Setujui (*approve*) atau tolak (*reject* dengan alasan) pendaftaran warung baru.
- **Ringkasan Keuangan Platform:** Pantau rekap total saldo dompet seluruh warung dan transaksi.

---

## 3. Alasan Pemilihan Teknologi

Project ini dikembangkan sebagai aplikasi web (HTML/JavaScript) dengan backend berbasis PHP. Berikut alasan teknis dan praktis pemilihan setiap teknologi beserta trade-off-nya:

| Teknologi | Fungsi di Project | Alasan Dipilih (Bukti di Kode) | Alternatif yang Tidak Dipilih & Kenapa |
|-----------|-------------------|--------------------------------|----------------------------------------|
| **React 19** | Library untuk membangun tampilan antarmuka (UI) interaktif. | Tampilan dipecah jadi komponen kecil yang bisa dipakai ulang (seperti `MenuCard.tsx` dan `WarungCard.tsx`). State keranjang dan pesanan juga dikelola rapi lewat Context (`CartContext`, `OrderContext`). | **HTML/JS Vanilla atau Blade Laravel:** Sulit merawat state keranjang multi-warung yang interaktif jika memakai manipulasi DOM manual atau reload halaman penuh. |
| **TypeScript 5.7** | Bahasa di atas JavaScript dengan pengecekan tipe data. | Bentuk data API didefinisikan jelas di `frontend/src/lib/types.ts` sehingga kesalahan nama field langsung ketahuan sebelum aplikasi dijalankan. | **JavaScript biasa:** Rentan bug `undefined` saat struktur respons JSON dari API berubah. |
| **Vite 6** | *Build tool* dan *dev server* frontend. | Proses *hot reload* saat pengembangan sangat cepat dan menghasilkan berkas statis ringkas (`frontend/dist/`) untuk Vercel (`frontend/vite.config.ts`). | **Create React App / Webpack:** Sudah usang dan waktu build jauh lebih lambat. |
| **TailwindCSS 4** | Framework CSS berbasis *utility class*. | Penataan layout responsif (mobile & desktop) dilakukan langsung di komponen JSX tanpa menumpuk file CSS terpisah (`frontend/src/index.css`). | **Bootstrap / CSS murni:** Kurang fleksibel untuk kustomisasi komponen mobile-first dan berisiko membuat file CSS membengkak. |
| **TanStack Query 5** | Pengelola *fetching* dan *caching* data API. | Mengatur state *loading*, *error*, dan sinkronisasi ulang data dari backend secara terstruktur (`QueryClientProvider` di `frontend/src/main.tsx`). | **`fetch` manual di setiap halaman:** Harus menulis ulang logika loading, error, dan cache di setiap komponen. |
| **React Router 7** | Pengatur perpindahan halaman di sisi browser (*SPA routing*). | Mendukung rute bersarang untuk pembeli, mitra (`/mitra/*`), dan admin (`/admin/*`) lengkap dengan penjaga rute `RequireAuth.tsx`. | **Multi-page reload tradisional:** Perpindahan antar halaman terasa lambat karena browser harus memuat ulang seluruh aset. |
| **Laravel 13 (PHP 8.3)** | Framework backend untuk REST API dan logika bisnis. | Menyediakan **Migration** (`backend/database/migrations/`), **Eloquent ORM** (`backend/app/Models/`), **FormRequest** validasi (`backend/app/Http/Requests/`), **Sanctum** token, dan **Middleware/Policy** keamanan secara bawaan. | **PHP Native:** Rawan *SQL Injection* jika lupa *prepared statement*, banyak kode berulang untuk routing/validasi, dan sulit dirawat saat fitur bertambah. |
| **PostgreSQL** | Basis data relasional (SQL) untuk menyimpan seluruh data. | Mendukung transaksi **ACID** (`DB::transaction` + `lockForUpdate` di `OrderController.php`) serta fitur *partial unique index* dan *check constraint* di file migrasi (`2026_12_01_000000_add_unique_pending_payment_per_order_index.php`). | **NoSQL (MongoDB) / SQLite produksi:** Data transaksi keuangan, saldo dompet, dan relasi antar tabel lebih aman dijaga konsistensinya oleh database SQL relasional. |
| **Aiven (Free Tier)** | Layanan cloud untuk meng-hosting database PostgreSQL. | Menyediakan **Managed PostgreSQL gratis** yang aktif 24/7 dengan koneksi SSL (`DB_SSLMODE` di `backend/config/database.php`). **Trade-off:** Kapasitas CPU, RAM, dan koneksi serentak terbatas di paket gratis, namun cukup untuk skala proyek kantin/demo. | **Database lokal / VPS berbayar:** Database lokal tidak bisa diakses dari internet, sedangkan VPS berbayar menambah biaya operasional. |
| **Vercel** | Platform hosting *serverless* untuk Frontend dan Backend PHP. | Satu konfigurasi `vercel.json` langsung men-deploy frontend statis (`@vercel/static-build`), backend PHP (`vercel-php@0.7.3`), dan Cron Job harian secara gratis. **Trade-off:** Filesystem bersifat *read-only* (kecuali `/tmp`) dan ada batas waktu eksekusi per request serverless. | **Shared hosting cPanel / VPS manual:** Deployment tidak otomatis dari GitHub dan membutuhkan konfigurasi server manual. |

### Kenapa Kombinasi Ini Cocok untuk KantinGO?
Kombinasi **React + Laravel + PostgreSQL (Aiven) + Vercel** memisahkan tampilan dan logika bisnis secara bersih lewat REST API, sehingga API yang sama siap dipakai jika nanti dikembangkan ke aplikasi mobile. Keamanan dan integritas transaksi kantin (saldo dompet, stok, dan anti-double-order) dijaga oleh fitur bawaan Laravel dan PostgreSQL. Di sisi infrastruktur, Vercel dan Aiven Free Tier memungkinkan seluruh sistem berjalan online secara gratis tanpa biaya sewa server.

---

## 4. Arsitektur Sistem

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
    BE -->|"3. Query SQL (SSL)"| DB
    BE -->|"4. Kirim Kode OTP"| SMTP
    BE <-->|"5. Buat & Verifikasi QRIS"| QRIS
    Cron -->|"Cleanup user belum verifikasi"| BE
```

---

## 5. Fitur Teknis

### Fitur Teknis Backend

| Fitur | Fungsinya (Analogi Sederhana) | Diterapkan di Mana | Manfaat untuk KantinGO |
|-------|-------------------------------|--------------------|------------------------|
| **Rate Limiting (Throttle)** | Membatasi jumlah permintaan per menit, seperti satpam yang menahan orang yang mengetuk pintu berkali-kali. | `backend/app/Providers/AppServiceProvider.php`, `backend/routes/api.php` | Mencegah spam & *brute-force*: API umum maks **60 req/menit**, endpoint auth maks **5 req/menit** per IP+email, baca simulasi bayar **20 req/menit**, bayar simulasi **10 req/menit**. |
| **Validasi Input (`FormRequest`)** | Pemeriksaan format data sebelum masuk ke logika inti, seperti memeriksa kelengkapan formulir di loket. | `backend/app/Http/Requests/` (Auth, Order, Partner, Admin, Review, Voucher) | Menolak data tidak valid/berbahaya lebih awal dengan respons HTTP `422` yang rapi. |
| **Autentikasi Token (Sanctum)** | Memberikan "kartu akses digital" sementara setelah login berhasil. | `backend/app/Http/Controllers/Api/V1/AuthController.php`, `backend/config/sanctum.php` | Setiap request API terverifikasi tanpa session cookie lintas domain; token punya masa berlaku **12 jam** dan hak akses sesuai role (*abilities*). |
| **Middleware & Policy (RBAC)** | Penjaga gerbang yang memeriksa jabatan pengguna dan kepemilikan data. | `RoleMiddleware.php`, `EnsureApprovedPartner.php`, `backend/app/Policies/` | Memastikan pembeli tidak bisa membuka data warung/order milik orang lain, dan mitra berstatus `pending` tidak bisa mengakses dashboard `/mitra`. |
| **Hash Password & Anti-Timing Attack** | Mengacak password sebelum disimpan agar tidak bisa dibaca manusia, serta menyamakan waktu cek saat email tidak ditemukan. | `AuthController.php` (`DUMMY_BCRYPT_HASH`, `DUMMY_ARGON2ID_HASH`), `vercel.json` | Password aman meski database bocor (`bcrypt` 11 rounds di Vercel / `argon2id` di `.env.example`) dan penyerang tidak bisa menebak email terdaftar dari jeda respons. |
| **Verifikasi Email OTP** | Mengirim kode angka acak sekali pakai ke email pendaftar. | `backend/app/Services/Auth/EmailOtpService.php`, `backend/app/Mail/EmailOtpMail.php` | Memastikan email valid dengan kode **6 digit** (berlaku **10 menit**, maks **5x salah**, jeda kirim ulang **60 detik**, maks **5x/jam**). |
| **Security Headers & CORS** | Aturan keamanan browser agar halaman tidak disisipkan di iframe situs lain atau diakses domain asing. | `backend/app/Http/Middleware/SecurityHeaders.php`, `backend/config/cors.php` | Menambah `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` untuk data sensitif, dan hanya mengizinkan `FRONTEND_URL`. |
| **Session & Cache Driver Database** | Menyimpan data sementara di database alih-alih di file lokal server. | `vercel.json`, `backend/config/session.php`, `backend/config/cache.php` | Wajib untuk Vercel serverless yang container-nya bisa mati/berganti kapan saja (`SESSION_DRIVER=database`, `CACHE_STORE=database`). |
| **Partial Unique Index & Check Constraint** | Aturan ketat langsung di tingkat database PostgreSQL agar data tidak melanggar logika bisnis. | `2026_11_25_140000_*.php`, `2026_12_01_000000_*.php`, `2026_12_02_000002_*.php` | Mencegah satu pesanan memiliki lebih dari satu pembayaran berstatus `pending` secara bersamaan (*race condition*). |
| **Transaksi DB & Pessimistic Locking** | Mengunci baris data sementara saat sedang dihitung agar tidak diubah proses lain di waktu yang sama. | `OrderController.php`, `PaymentController.php`, `WalletService.php` (`lockForUpdate()`) | Menjaga saldo dompet mitra dan status pesanan tetap akurat saat banyak transaksi terjadi bersamaan. |
| **Idempotency Key** | Memberi cap nomor unik pada setiap aksi checkout agar klik ganda tidak diproses dua kali. | `OrderController.php` (`Idempotency-Key` header, maks 100 karakter) | Jika jaringan lambat dan pembeli menekan tombol Checkout 2x, sistem mengembalikan order yang sudah dibuat (HTTP `200`). |
| **Event & Listener + Eloquent Relations** | Sistem "pengumuman internal": saat satu kejadian selesai, bagian lain otomatis bereaksi. | `backend/app/Events/`, `backend/app/Listeners/`, `backend/app/Models/` | Saat `PaymentPaid` terjadi, saldo `pending` mitra otomatis bertambah; saat `OrderCompleted`, poin pembeli otomatis dihitung. |
| **Cron Job (Scheduled Cleanup)** | Petugas kebersihan otomatis yang berjalan terjadwal setiap hari. | `vercel.json` (`crons`), `CronController.php` (`CRON_SECRET`) | Menghapus OTP kedaluwarsa dan akun yang belum verifikasi email lebih dari **24 jam** setiap pukul `03:00` UTC. |
| **Upload & Kompresi Gambar ke DB** | Memeriksa keaslian file gambar, mengecilkan ukurannya, lalu menyimpannya ke tabel database. | `ImageUploadService.php`, `MediaController.php`, tabel `media` | Validasi maks **5 MB** (JPEG/PNG/WebP), dikompres ke maks **600px** & **200 KB**, lalu disimpan di tabel `media` agar tidak hilang di filesystem serverless Vercel. |
| **Audit Log & Global Error Handling** | Buku catatan aktivitas penting dan penangkap error agar selalu mengembalikan JSON yang rapi. | `AuditLogger.php`, `backend/bootstrap/app.php` | Mencatat aksi sensitif (login, verifikasi, pembayaran, ubah status) di tabel `audit_logs` dan mencegah pesan error mentah bocor ke pengguna. |
| **ETag & Public Cache** | Memberi "stempel versi" pada data API agar browser tidak mengunduh ulang data yang belum berubah. | `AddEtag.php`, `PublicCacheControl.php`, `backend/routes/api.php` | Menghemat kuota dan mempercepat respons endpoint daftar pesanan, notifikasi, serta katalog publik. |

### Fitur Teknis Frontend

| Fitur | Fungsinya (Analogi Sederhana) | Diterapkan di Mana | Manfaat untuk KantinGO |
|-------|-------------------------------|--------------------|------------------------|
| **SPA Routing** | Mengganti isi halaman di layar tanpa memuat ulang seluruh halaman web. | `frontend/src/main.tsx` (React Router 7) | Navigasi antar menu, keranjang, dan dashboard mitra terasa cepat seperti aplikasi mobile. |
| **Protected Route & Role Guard** | Penjaga pintu halaman yang mengecek apakah pengguna sudah login dan punya peran yang sesuai. | `frontend/src/components/RequireAuth.tsx` (`RequireAuth`, `GuestOnly`) | Pembeli tidak bisa masuk ke `/mitra` atau `/admin`; mitra berstatus `pending` otomatis diarahkan ke `/mitra/menunggu`. |
| **State Management (Context + Query)** | Papan tulis bersama yang bisa dibaca banyak halaman sekaligus (isi keranjang, profil, notifikasi). | `frontend/src/lib/cart/`, `orders/`, `user/`, `notifications/`, `frontend/src/context/` | Menjaga isi keranjang, status login, dan jumlah notifikasi tetap sinkron di seluruh halaman. |
| **API Client & Auto-Logout** | Kurir pusat yang mengirim semua request ke backend dan menempelkan token login secara otomatis. | `frontend/src/lib/auth.ts` (`apiFetch`), `frontend/src/lib/api.ts` | Menangani header `Authorization: Bearer`, parsing error API, dan otomatis logout jika server membalas `401 Unauthorized`. |
| **Penyimpanan Token & Data Lokal** | Menyimpan "kartu akses" (token) di penyimpanan browser agar tidak perlu login ulang setiap refresh. | `frontend/src/lib/auth.ts` (`localStorage`) | Pengguna tetap login saat halaman di-refresh sampai token kedaluwarsa atau logout. |
| **Polling Otomatis (`useAutoRefresh`)** | Mengecek pembaruan status ke server secara berkala di latar belakang. | `frontend/src/lib/useAutoRefresh.ts`, `PaymentQris.tsx`, `Status.tsx`, `PartnerOrders.tsx` | Status bayar QRIS dan pesanan masuk di dashboard mitra terupdate otomatis tanpa perlu refresh manual. |
| **QR Code Generator** | Mengubah link pembayaran menjadi gambar QR Code langsung di browser. | `frontend/src/pages/PaymentQris.tsx` (`qrcode.react`) | Menampilkan QRIS simulasi yang bisa langsung dipindai atau dibuka dari halaman pembayaran. |
| **Notifikasi, Voucher, Review & Pencarian** | Fitur interaktif untuk pengalaman transaksi yang lengkap. | `Notifications.tsx`, `Voucher.tsx`, `VoucherSaya.tsx`, `Review.tsx`, `Search.tsx` | Memudahkan pembeli mencari menu, menukar poin jadi voucher, memantau status, dan memberi ulasan. |
| **Splash Screen, Toast & ErrorBoundary** | Layar pembuka, pesan pop-up singkat, dan pengaman jika terjadi error komponen React. | `SplashScreen.tsx`, `AppSplashWrapper.tsx`, `ToastHost.tsx`, `ErrorBoundary.tsx` | Memberikan umpan balik visual yang jelas dan mencegah layar putih kosong saat terjadi error tak terduga. |
| **Tampilan Responsif (Mobile-First)** | Menyesuaikan tata letak agar nyaman dipakai di layar HP maupun laptop. | `AppLayout.tsx`, `BottomNav.tsx`, `TopNav.tsx`, `PartnerLayout.tsx` | Pembeli nyaman memesan lewat HP (dengan navigasi bawah) dan mitra nyaman mengelola warung lewat layar lebar. |

---

## 6. Struktur Folder

```text
KantinGO/
├── package.json                 # Script monorepo root (pnpm dev, build, typecheck)
├── pnpm-workspace.yaml          # Konfigurasi workspace pnpm
├── composer.json                # Konfigurasi Composer di root
├── vercel.json                  # Konfigurasi routing, build, env, dan cron Vercel
├── .gitignore                   # Daftar file yang diabaikan Git
├── README.md                    # Dokumentasi utama project
│
├── frontend/                    # Aplikasi Frontend (React + TypeScript + Vite)
│   ├── index.html               # Entry HTML utama
│   ├── package.json             # Dependensi & script frontend
│   ├── vite.config.ts           # Konfigurasi Vite & TailwindCSS
│   ├── vercel.json              # Rewrite SPA untuk deploy frontend terpisah
│   ├── .env.example             # Template environment variable frontend
│   └── src/
│       ├── main.tsx             # Entry point React & seluruh definisi Route
│       ├── index.css            # Styling global & Tailwind
│       ├── components/          # Komponen UI reusable (AppLayout, MenuCard, RequireAuth, dll.)
│       │   └── partner/         # Layout & navigasi khusus dashboard Mitra
│       ├── context/             # State global (VoucherContext, CartContext)
│       ├── lib/                 # API client, auth, format, hooks, dan context state
│       │   ├── api.ts           # Fungsi pemanggilan endpoint backend
│       │   ├── auth.ts          # Manajemen token Sanctum, role user, dan apiFetch
│       │   ├── cart/            # State keranjang belanja
│       │   ├── orders/          # State pesanan
│       │   ├── notifications/   # State notifikasi
│       │   ├── user/            # State profil user
│       │   └── mock/            # Data dummy lokal (aktif jika VITE_USE_MOCK=true)
│       └── pages/               # Halaman-halaman aplikasi
│           ├── partner/         # Halaman aktif Mitra (PartnerDashboard, PartnerOrders, PartnerMenus, PartnerWallet, PartnerWarung)
│           └── admin/           # Halaman aktif Admin (AdminLayout, AdminPartners, AdminSummary)
│
└── backend/                     # Aplikasi Backend (Laravel 13 REST API)
    ├── api/index.php            # Entry point khusus Vercel Serverless PHP
    ├── Procfile                 # Start command alternatif untuk PaaS (Heroku/Railway-style)
    ├── composer.json            # Dependensi PHP & Laravel
    ├── .env.example             # Template environment variable backend
    ├── routes/api.php           # Daftar seluruh endpoint API /api/v1/*
    ├── bootstrap/app.php        # Konfigurasi routing, middleware alias, dan JSON exception handler
    ├── config/                  # Konfigurasi Laravel (database, cors, sanctum, payment, wallet, dll.)
    ├── app/
    │   ├── Contracts/           # Interface PaymentGateway
    │   ├── Events/              # Event (PaymentPaid, OrderStatusChanged, OrderCompleted)
    │   ├── Listeners/           # Listener otomatis (saldo wallet, poin, notifikasi)
    │   ├── Http/
    │   │   ├── Controllers/Api/V1/  # Controller API versi 1
    │   │   ├── Middleware/      # SecurityHeaders, RoleMiddleware, EnsureApprovedPartner, AddEtag, PublicCacheControl
    │   │   ├── Requests/        # Validasi FormRequest
    │   │   └── Resources/       # Transformer respons JSON
    │   ├── Models/              # Eloquent Models
    │   ├── Policies/            # Aturan otorisasi per model
    │   └── Services/            # EmailOtpService, SimulatorPaymentGateway, WalletService, AuditLogger, ImageUploadService
    ├── database/
    │   ├── migrations/          # Skema tabel & index PostgreSQL
    │   ├── seeders/             # Data awal demo (UserSeeder, CatalogSeeder, VoucherSeeder, ReviewSeeder)
    │   └── factories/           # Factory untuk testing
    └── tests/Feature/           # Automated feature test API
```

### Halaman Penting di `frontend/src/pages/`
| File Halaman | Route URL | Fungsi |
|--------------|-----------|--------|
| `Home.tsx` | `/` | Beranda pembeli: daftar kantin, kategori, menu populer, dan warung. |
| `Search.tsx` | `/search`, `/menus` | Pencarian menu dan warung berdasarkan kata kunci/kategori. |
| `Warung.tsx` & `CanteenDetail.tsx` | `/warung`, `/warung/:id` | Daftar kantin/warung beserta menu di dalamnya. |
| `MenuDetail.tsx` | `/warung/:warungId/menu/:menuId` | Detail menu, pilihan *add-on*, catatan, dan tombol tambah ke keranjang. |
| `Cart.tsx` | `/cart` | Keranjang belanja (dikelompokkan per warung). |
| `Checkout.tsx` | `/checkout` | Pilih jam pengambilan (*pickup time*), pasang voucher, dan buat pesanan. |
| `PaymentQris.tsx` | `/payment/qris` | Menampilkan QR Code QRIS, hitung mundur 15 menit, dan cek status otomatis. |
| `SimulasiBayar.tsx` | `/simulasi-bayar/:code` | Halaman simulasi scan QRIS untuk mengonfirmasi pembayaran. |
| `CheckoutSuccess.tsx` | `/checkout/success` | Halaman konfirmasi setelah pembayaran berhasil. |
| `Status.tsx` & `Receipt.tsx` | `/status`, `/status/:orderId` | Daftar pesanan aktif/riwayat, konfirmasi ambil, dan struk digital. |
| `Review.tsx` | `/review/:orderId` | Form memberi rating & ulasan setelah pesanan selesai. |
| `Voucher.tsx` & `VoucherSaya.tsx` | `/voucher`, `/voucher/saya` | Tukar poin dengan voucher dan lihat voucher milik pembeli. |
| `Login.tsx`, `Register.tsx`, `VerifyEmail.tsx` | `/login`, `/register`, `/verifikasi-email` | Autentikasi akun dan verifikasi kode OTP 6 digit. |
| `partner/PartnerDashboard.tsx` | `/mitra` | Dashboard utama mitra warung *(route aktif memakai `partner/PartnerDashboard.tsx`, sedangkan `MitraDashboard.tsx` dan `CanteenList.tsx` adalah file lama yang tidak terpasang di `main.tsx`)*. |
| `partner/PartnerOrders.tsx` | `/mitra/pesanan` | Daftar pesanan masuk untuk mitra dan tombol ubah status ke `siap`. |
| `partner/PartnerMenus.tsx` | `/mitra/menu` | Kelola menu dan add-on milik warung. |
| `partner/PartnerWallet.tsx` | `/mitra/dompet` | Cek saldo pending/available, rekap bulanan, simpan rekening bank, dan tarik dana. |
| `admin/AdminPartners.tsx` & `AdminSummary.tsx` | `/admin`, `/admin/summary` | Persetujuan mitra baru dan ringkasan saldo platform. |

---

## 7. Alur Kerja Utama

### Alur Peran Pembeli
1. Login atau daftar akun baru lalu verifikasi OTP 6 digit via email.
2. Pilih menu dan *add-on* dari satu atau beberapa warung, lalu masuk ke **Keranjang**.
3. Di halaman **Checkout**, tentukan jam ambil dan pasang voucher (jika ada), lalu kirim pesanan (`menunggu_pembayaran`).
4. Di halaman **QRIS**, pindai/buka link simulasi bayar dalam batas waktu 15 menit hingga status berubah menjadi `diproses`.
5. Saat status berubah menjadi `siap`, ambil makanan di warung dan tekan **Konfirmasi Ambil** (`selesai`) untuk mendapatkan poin otomatis.
6. Berikan ulasan dan rating pada pesanan yang telah selesai.

### Alur Peran Mitra / Warung
1. Daftar sebagai mitra (status `pending`) hingga disetujui Admin (`approved`).
2. Atur profil warung, jam buka, dan kelola daftar menu serta *add-on*.
3. Pantau pesanan yang sudah dibayar pada halaman **Pesanan Masuk** (`/mitra/pesanan`).
4. Setelah makanan selesai disiapkan, ubah status pesanan dari `diproses` menjadi `siap`.
5. Setelah pembeli mengonfirmasi pengambilan (`selesai`), saldo `pending` berpindah ke `available` dan dapat dicairkan melalui halaman **Dompet** (`/mitra/dompet`).

### Diagram Alur Pesan, Bayar, dan Konfirmasi

```mermaid
sequenceDiagram
    actor Pembeli
    participant FE as Frontend (React)
    participant API as Backend (Laravel API)
    participant DB as PostgreSQL (Aiven)
    actor Mitra

    Pembeli->>FE: Checkout (jam ambil + voucher)
    FE->>API: POST /api/v1/orders (Idempotency-Key)
    API->>DB: Simpan order (status: menunggu_pembayaran)
    API-->>FE: Data order

    FE->>API: POST /api/v1/orders/{id}/pay
    API->>DB: Buat payment QRIS (expired 15 menit)
    API-->>FE: qris_payload (/simulasi-bayar/{code})

    Pembeli->>FE: Buka /simulasi-bayar/{code} & klik Bayar
    FE->>API: POST /api/v1/payments/simulate/{code}/pay
    API->>DB: Payment = paid, Order = diproses, Kredit saldo PENDING mitra
    API-->>FE: Pembayaran berhasil

    Mitra->>FE: Cek /mitra/pesanan (auto-refresh)
    Mitra->>FE: Klik "Siap Diambil"
    FE->>API: PATCH /api/v1/partner/orders/{id}/status
    API->>DB: Order = siap + kirim notifikasi ke pembeli

    Pembeli->>FE: Ambil makanan & klik "Konfirmasi Ambil"
    FE->>API: POST /api/v1/orders/{id}/confirm-pickup
    API->>DB: Order = selesai, Saldo PENDING -> AVAILABLE, Tambah POIN pembeli
    API-->>FE: Pesanan selesai
```

---

## 8. Skema Database

Database PostgreSQL menggunakan tabel inti berikut (di luar tabel bawaan Laravel seperti `sessions`, `cache`, `jobs`, dan `personal_access_tokens`):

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

| Kelompok | Nama Tabel | Fungsi |
|----------|------------|--------|
| **Akun & Keamanan** | `users`, `email_otps`, `audit_logs` | Data pengguna/role, kode OTP verifikasi email, dan log aktivitas sensitif. |
| **Katalog** | `canteens`, `warungs`, `categories`, `menus`, `menu_addons` | Data gedung kantin, stan warung, kategori, menu, dan opsi tambahan. |
| **Transaksi** | `orders`, `order_items`, `payments` | Header pesanan (mendukung `checkout_group_id` multi-warung), detail item, dan pembayaran QRIS. |
| **Promo & Loyalitas** | `vouchers`, `user_vouchers`, `point_transactions` | Master voucher, voucher user, serta riwayat poin. |
| **Dompet Mitra** | `wallets`, `wallet_transactions`, `partner_bank_accounts`, `withdrawals` | Saldo warung (`pending` & `available`), mutasi, rekening bank, dan pencairan dana. |
| **Interaksi & Media** | `reviews`, `notifications`, `media` | Ulasan pembeli, notifikasi, dan penyimpanan gambar terkompresi. |

---

## 9. Deployment (Vercel + PostgreSQL Aiven)

Project ini dikonfigurasi agar dapat berjalan online dengan **Vercel** (Frontend + Backend Serverless) dan **Aiven Free Tier** (Database PostgreSQL). *(Tersedia juga `backend/Procfile` jika ingin memindahkan backend ke PaaS seperti Heroku/Railway.)*

### Konfigurasi Serverless di `vercel.json`
- **Build & Routing:** `frontend/package.json` di-build via `@vercel/static-build`, sedangkan `/api/*` dan `/sanctum/*` diarahkan ke `backend/api/index.php` (`vercel-php@0.7.3`).
- **Filesystem Read-Only:** Cache Laravel (`APP_CONFIG_CACHE`, `APP_ROUTES_CACHE`, `VIEW_COMPILED_PATH`, dll.) diarahkan ke `/tmp`.
- **Session & Cache:** Menggunakan `SESSION_DRIVER=database` dan `CACHE_STORE=database` agar tersimpan persisten di PostgreSQL Aiven.
- **Logging & Hashing:** `LOG_CHANNEL=stderr` (muncul di Vercel Logs) dan `HASH_DRIVER=bcrypt` (`BCRYPT_ROUNDS=11`).
- **Cron Job:** Vercel memanggil `/api/v1/cron/cleanup-unverified` setiap hari pukul `03:00` UTC.

### Environment Variables yang Dibutuhkan
*(Hanya nama variabel — jangan pernah menyimpan nilai asli/rahasia di repositori.)*

#### Backend (Dashboard Vercel / `backend/.env`)
| Nama Variabel | Fungsi |
|---------------|--------|
| `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL` | Identitas aplikasi, mode `production`, dan kunci enkripsi Laravel. |
| `FRONTEND_URL` | URL frontend produksi (untuk aturan CORS & link QRIS). |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Koneksi ke database PostgreSQL Aiven (`DB_CONNECTION=pgsql`). |
| `DB_SSLMODE` | Mode SSL koneksi PostgreSQL (`require` untuk Aiven produksi; default `prefer`). |
| `PAYMENT_DRIVER`, `PAYMENT_SIMULATOR_ENABLED` | Driver pembayaran (`simulator`) dan status aktif simulator. |
| `PLATFORM_FEE_PERCENT`, `PAYOUT_MIN_AMOUNT`, `WALLET_ADMIN_FEE` | Pengaturan biaya platform & batas minimal penarikan dana mitra. |
| `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` | Konfigurasi SMTP untuk mengirim email OTP. |
| `CRON_SECRET` | Token pengaman endpoint cron `/api/v1/cron/cleanup-unverified`. |
| `SEED_PASSWORD` | Password default akun demo saat menjalankan seeder. |

#### Frontend (Dashboard Vercel / `frontend/.env`)
| Nama Variabel | Fungsi |
|---------------|--------|
| `VITE_API_URL` | Base URL backend API (`/api/v1` jika satu domain di Vercel, atau `http://localhost:8000/api/v1` di lokal). |
| `VITE_USE_MOCK` | `false` untuk backend asli, `true` untuk mode data dummy lokal. |

---

## 10. Cara Menjalankan Lokal

### Prerequisites
- **Git**
- **Node.js** >= 22
- **pnpm** 12 (`corepack enable && corepack prepare pnpm@12.18.0 --activate`)
- **PHP** >= 8.3 (ekstensi `pdo_pgsql`, `mbstring`, `openssl`, `xml`, `curl`, `zip`, `ctype`, `fileinfo`, `tokenizer`, `gd`)
- **Composer** 2
- **PostgreSQL** lokal (atau langsung hubungkan ke instance PostgreSQL Aiven)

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
3. **Siapkan database PostgreSQL:**
   Buat database baru bernama `kantingo` di PostgreSQL lokal (atau gunakan kredensial PostgreSQL Aiven).
4. **Konfigurasi environment backend:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Buka `backend/.env` (default sudah `DB_CONNECTION=pgsql` dan `DB_PORT=5432`), lalu sesuaikan `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, set `APP_ENV=local`, `APP_DEBUG=true`, `PAYMENT_SIMULATOR_ENABLED=true`, serta isi `SEED_PASSWORD`.
5. **Jalankan migrasi & seeder:**
   ```bash
   php artisan migrate
   php artisan db:seed
   cd ..
   ```
6. **Konfigurasi environment frontend:**
   ```bash
   cp frontend/.env.example frontend/.env
   ```

### Menjalankan Aplikasi
```bash
# Jalankan frontend (port 5173) & backend (port 8000) bersamaan dari root:
pnpm dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8000/api/v1`
- **Health Check:** `http://localhost:8000/api/v1/health`

### Akun Demo (Hasil `db:seed`)
Password seluruh akun mengikuti nilai `SEED_PASSWORD` di `backend/.env`:

| Peran | Email |
|-------|-------|
| 👤 Pembeli | `customer1@kantingo.id` / `customer2@kantingo.id` |
| 🏪 Mitra (Disetujui) | `mitra@kantingo.id` |
| 🏪 Mitra (Menunggu Approval) | `mitra.pending@kantingo.id` |
| 🛡️ Admin | `admin@kantingo.id` |

---

## 11. Tanya Jawab Teknis

1. **Mengapa memisahkan React (Frontend) dan Laravel (Backend) alih-alih memakai Blade?**
   > Pemisahan via REST API membuat tampilan lebih responsif tanpa reload penuh (SPA), memudahkan pengembangan paralel antara UI dan logika server, serta membuat API siap dipakai jika nanti dikembangkan ke aplikasi mobile.

2. **Mengapa memakai Laravel dibanding PHP Native?**
   > Laravel menyediakan proteksi SQL Injection lewat Eloquent ORM, validasi terpusat lewat `FormRequest`, autentikasi token Sanctum, dan sistem migrasi database yang terstruktur. Hal ini mengurangi kode berulang dan mempercepat pemeliharaan dibanding PHP native.

3. **Bagaimana keamanan login dan data pengguna dijaga?**
   > Autentikasi memakai Bearer Token Laravel Sanctum (kedaluwarsa 12 jam), password di-hash (`bcrypt`/`argon2id`), registrasi wajib verifikasi OTP 6 digit, endpoint auth dibatasi 5 request/menit, dan akses data dijaga oleh Laravel Policy.

4. **Bagaimana mekanisme pembayaran QRIS saat ini?**
   > Saat ini sistem menggunakan `SimulatorPaymentGateway` yang mengimplementasikan interface `PaymentGateway` (`backend/app/Contracts/PaymentGateway.php`). Jika di masa depan ingin diintegrasikan dengan payment gateway asli (seperti Midtrans atau Xendit), cukup membuat implementasi class baru tanpa mengubah controller utama.

5. **Bagaimana sistem mencegah pesanan ganda saat tombol Checkout diklik berkali-kali?**
   > Frontend mengirim header `Idempotency-Key` unik per transaksi. Di `OrderController@store`, jika key yang sama sudah pernah diproses untuk pengguna tersebut, sistem mengembalikan pesanan yang sudah ada (HTTP `200`).

6. **Bagaimana cara menjaga keamanan saldo dompet mitra?**
   > Proses kredit pembayaran dan penarikan dana menggunakan `DB::transaction` dengan `lockForUpdate()` untuk mencegah *race condition*. Selain itu, dana hasil penjualan masuk ke saldo `pending` terlebih dahulu dan baru berpindah ke `available` setelah pesanan berstatus `selesai`.

7. **Bagaimana jika pembeli memesan dari beberapa warung dalam satu checkout?**
   > Backend memecah item menjadi beberapa baris `orders` (satu per warung) yang dihubungkan oleh `checkout_group_id` yang sama, sehingga pembeli cukup melakukan satu kali pembayaran QRIS untuk total gabungan.

8. **Mengapa memilih PostgreSQL di Aiven dan hosting di Vercel?**
   > Aiven menyediakan paket Free Tier untuk Managed PostgreSQL yang aktif 24/7 dengan koneksi SSL, sedangkan Vercel mendukung deployment monorepo (React statis + serverless PHP via `vercel-php`) beserta Cron Job harian secara gratis.

---

## 12. Glosarium

| Istilah | Arti Sederhana |
|---------|----------------|
| **API (REST API)** | Jembatan komunikasi berbasis HTTP/JSON antara tampilan depan (Frontend) dan server (Backend). |
| **Bearer Token / Sanctum** | "Kunci digital" yang dikirim di header setiap request agar server mengenali pengguna yang sedang login. |
| **CORS** | Aturan keamanan browser yang mengizinkan frontend mengakses backend dari alamat/port yang berbeda. |
| **Cron Job** | Tugas terjadwal otomatis di server (berjalan pukul 03:00 UTC untuk membersihkan akun yang belum verifikasi email). |
| **Eloquent ORM** | Fitur Laravel untuk berinteraksi dengan tabel database menggunakan kode PHP berorientasi objek. |
| **Idempotency Key** | Kode unik per transaksi agar request yang terkirim berulang kali hanya diproses satu kali. |
| **Migration & Seeder** | *Migration* = cetak biru struktur tabel database; *Seeder* = skrip pengisi data awal/demo ke database. |
| **Monorepo** | Pola penyimpanan di mana kode frontend dan backend berada dalam satu repositori Git yang sama. |
| **OTP (One-Time Password)** | Kode verifikasi sekali pakai (6 digit) yang dikirim ke email saat pendaftaran. |
| **Partial Unique Index** | Aturan unik di PostgreSQL yang hanya berlaku pada kondisi tertentu (misal hanya untuk payment berstatus `pending`). |
| **Polling (`useAutoRefresh`)** | Teknik di frontend untuk mengecek pembaruan data ke server secara berkala setiap beberapa detik. |
| **SPA (Single Page Application)** | Aplikasi web yang memuat satu halaman HTML utama lalu mengganti isinya secara dinamis tanpa reload penuh. |
