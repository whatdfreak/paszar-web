# DOKUMENTASI SISTEM & BLUEPRINT TEKNIS LENGKAP — PASZAR
## Platform E-Commerce Butik Premium Karya Warga Binaan Pemasyarakatan (WBP)
### Koperasi Lapas Kelas IIA Kupang — Kantor Wilayah Kemenkumham / Kemenimipas NTT

---

| Metadata Dokumen | Rincian Spesifikasi |
|---|---|
| **Kode Proyek** | `PASZAR-PROD-2026` |
| **Nama Aplikasi** | **PASzar** (*Pemasyarakatan + Bazar*) |
| **Pemilik Sistem** | Koperasi Pegawai Pengayoman / Lapas Kelas IIA Kupang |
| **Instansi Pembina** | Kanwil Kemenkumham / Ditjen Pemasyarakatan (Kemenimipas) NTT |
| **Klasifikasi Sistem** | Internal & Publik (Government-Grade E-Commerce Storefront) |
| **Versi Dokumen** | `v2.4.0 (Enterprise Hardened)` |
| **Status Kode** | **Production-Ready MVP (0 TypeScript Error, 0 ESLint Error)** |
| **Akun Default Admin** | Email: `admin@paszar.com` \| Sandi: `password123` |

---

## DAFTAR ISI

1. [Eksekutif & Latar Belakang Proyek](#1-eksekutif--latar-belakang-proyek)
2. [Tujuan Proyek & Key Performance Indicators (KPI)](#2-tujuan-proyek--key-performance-indicators-kpi)
3. [Arsitektur Sistem & Tech Stack Lengkap](#3-arsitektur-sistem--tech-stack-lengkap)
4. [Database Schema & Entity Relationship Diagram (ERD)](#4-database-schema--entity-relationship-diagram-erd)
5. [Data Flow Diagram (DFD) & State Lifecycle](#5-data-flow-diagram-dfd--state-lifecycle)
6. [Aturan Bisnis, Kondisi Sistem & Logika Ekstrem (Business Logic)](#6-aturan-bisnis-kondisi-sistem--logika-ekstrem-business-logic)
7. [Detail Keamanan Sistem (Security Architecture & SAST Hardening)](#7-detail-keamanan-sistem-security-architecture--sast-hardening)
8. [Status Pengerjaan: Selesai vs Roadmap Belum Selesai](#8-status-pengerjaan-selesai-vs-roadmap-belum-selesai)
9. [Kredensial Akses & Portal Administrasi](#9-kredensial-akses--portal-administrasi)
10. [Visual UI Display & Screenshot Layout](#10-visual-ui-display--screenshot-layout)

---

## 1. EKSEKUTIF & LATAR BELAKANG PROYEK

### 1.1 Latar Belakang Sosio-Ekonomis
Warga Binaan Pemasyarakatan (WBP) di berbagai Unit Pelaksana Teknis (UPT) Pemasyarakatan wilayah Nusa Tenggara Timur (NTT)—khususnya Lapas Kelas IIA Kupang—menghasilkan beragam produk unggulan bernilai seni dan keterampilan tinggi. Produk tersebut mencakup:
- **Kain Tenun Ikat Tradisional NTT** (Motif Sotis, Buna, Sabu, Manggarai yang ditenun manual dengan Alat Tenun Bukan Mesin/ATBM).
- **Miniatur Alat Musik Sasando Khas Pulau Rote** dari daun lontar dan kayu jati terpilih.
- **Kerajinan Anyaman Tangan** (Tudung saji, penutup bosara dari lidi kelapa sawit dan bilah bambu).
- **Mebel & Furnitur Kayu Solid** (Kursi ukir, meja teras jati, lemari kayu berukir motif daerah).
- **Hasil Kuliner & Pertanian Hidroponik**.

Sebelum adanya PASzar, pemasaran produk-produk ini menghadapi kendala kritis:
1. Terbatas pada pameran fisik berkala, bazar kementerian tahunan, dan titip jual lokal.
2. Tidak adanya transparansi harga dan pencatatan inventori berbasis digital.
3. Ketiadaan media publikasi narasi di balik pembuatan produk (*editorial craftsmanship story*), padahal nilai emosional dan pembinaan warga binaan adalah daya tarik terbesar bagi kurator seni dan masyarakat luas.

### 1.2 Filosofi & Brand Positioning: "PASzar"
Nama **PASzar** merupakan perpaduan antara **"Pemasyarakatan"** dan **"Bazar"**. 
Aplikasi ini diposisikan bukan sebagai toko daring biasa dengan visual murah (*mass-market look*), melainkan sebagai **Boutique Premium E-Commerce** dengan filosofi:
> *"Dari Balik Jeruji, Lahir Karya Penuh Arti."*
Setiap produk disajikan secara elegan dengan tipografi kuratorial (Playfair Display & Inter), palet warna institusi Pengayoman Kemenimipas (*Midnight Slate, Deep Indigo, Warm Gold Accent*), serta fitur khusus **"Story of Hope"** yang menceritakan proses pembinaan dan makna filosofis karya.

---

## 2. TUJUAN PROYEK & KEY PERFORMANCE INDICATORS (KPI)

### 2.1 Tujuan Strategis
1. **Pemberdayaan Ekonomi WBP**: Memberikan pemasukan premi (*upah pembinaan*) yang adil dan transparan bagi warga binaan dari setiap produk yang terjual.
2. **Komersialisasi Mandiri Koperasi Lapas**: Menyediakan platform digital terpusat bagi Koperasi Lapas Kupang untuk mengelola stok, mencatat keuangan pesanan, dan memperluas distribusi nasional.
3. **Akuntabilitas & Good Governance**: Mencegah kesalahan pencatatan manual, manipulasi omzet, atau hilangnya jejak inventori melalui sistem database terstruktur.
4. **Replikasi Skala Nasional**: Membangun arsitektur modular yang siap diperluas (*scalable*) ke Lapas-Lapas lain di bawah Kemenkumham / Kemenimipas RI.

### 2.2 Target Keberhasilan (KPI Terverifikasi)
- **Kualitas Kode**: 0 TypeScript Compilation Error (`npx tsc --noEmit` exit 0), 0 Linter Warning (`eslint` exit 0).
- **Performa Web**: First Contentful Paint (FCP) < 1.2s, Largest Contentful Paint (LCP) < 2.2s.
- **Integritas Transaksi**: 100% pesanan masuk tercatat atomik ke PostgreSQL tanpa risiko *overselling* (stok minus).
- **Aksesibilitas WhatsApp Checkout**: 100% form checkout otomatis merakit payload URL WhatsApp resmi ke admin koperasi dengan format standar.

---

## 3. ARSITEKTUR SISTEM & TECH STACK LENGKAP

### 3.1 Tabel Teknologi

| Komponen Layer | Teknologi / Library | Versi | Justifikasi & Peran |
|---|---|---|---|
| **Core Framework** | **Next.js (App Router)** | `v16.3.6` | Hybrid Server/Client Rendering, React Server Components (RSC), Turbopack tooling, Server Actions terintegrasi. |
| **Frontend Library** | **React** | `v19.2.8` | Concurrent rendering modern, Actions API, transisi UI berkinerja tinggi. |
| **Compiler** | **React Compiler** | `v1.0.0` | Otomatisasi memoization tanpa perlu boilerplate `useMemo` / `useCallback` berlebih. |
| **Bahasa Pemrograman** | **TypeScript** | `v5.x` | Strict type-safety end-to-end dari database schema hingga komponen UI. |
| **Styling & Design System** | **Tailwind CSS** | `v4.x` | Modern utility-first engine dengan `@tailwindcss/postcss`, zero-runtime overhead, CSS woven patterns. |
| **Database Engine** | **PostgreSQL** | `v15+` (Supabase) | Database relasional ACID-compliant, connection pooling via Supabase Transaction Mode. |
| **ORM & Query Builder** | **Prisma ORM** | `v5.22.0` | Type-safe database client, schema migrations terstruktur, interactive transactions. |
| **Autentikasi & Sesi** | **NextAuth.js (Auth.js)** | `v4.24.15` | JWT session strategy, credential provider berbasis email & bcrypt, role-based protection. |
| **Kriptografi Password** | **bcrypt** | `v5.1.1` | Standar industri hashing kata sandi dengan salt rounds = 12. |
| **State Management** | **Zustand** | `v5.x` | State keranjang belanja & bahasa (EN/ID) yang ringan tanpa context re-render hell, didukung middleware `persist` (localStorage). |
| **Validasi Skema & Data** | **Zod** | `v3.x` | Validasi input form, CUID ID checking, payload sanitization di sisi klien dan server. |
| **Iconography** | **Lucide React** | `v1.48.0` | Ikonografi modern, konsisten, dan ringan. |
| **Komunikasi Admin** | **WhatsApp Click-to-Chat** | Standar wa.me API | Checkout instan tanpa hambatan pendaftaran akun untuk target pasar Indonesia. |

### 3.2 Diagram Arsitektur Tingkat Tinggi

```mermaid
flowchart TD
    subgraph Klien_Browser["Client Browser (Pengguna & Admin)"]
        UI_Storefront["Public Storefront (Next.js SSR/Client)"]
        UI_Cart["Zustand Store (Cart & Lang Persist)"]
        UI_Admin["Admin Dashboard (/dashboard)"]
    end

    subgraph CDN_Security["Edge & Security Layer"]
        NextConfig["Next.js Security Headers (CSP, HSTS, XFO, COOP)"]
        AuthMiddleware["Next.js Middleware (/dashboard Guard)"]
        Idempotency["In-Memory Idempotency Store (Anti-Double Submit)"]
    end

    subgraph Backend_App["Next.js 16 Application Server (Vercel / Node.js)"]
        RSC_Pages["React Server Components"]
        API_Route["API Route (/api/orders)"]
        ServerActions["Server Actions (order, product, category)"]
        NextAuth["NextAuth Engine (JWT Strategy)"]
        ZodValidator["Zod Schema Sanitizer & Validator"]
    end

    subgraph Database_Storage["Supabase Cloud Platform"]
        PrismaClient["Prisma Client Engine (TCP Pooling)"]
        PostgresDB[("PostgreSQL Database
        - admins
        - categories
        - products
        - orders
        - order_items")]
        StorageBucket["Supabase Storage Bucket: product-images"]
    end

    subgraph Eksternal["Kanal Eksternal"]
        WhatsAppAPI["WhatsApp Web / Mobile Admin Koperasi"]
    end

    UI_Storefront --> NextConfig --> RSC_Pages
    UI_Cart --> API_Route
    API_Route --> Idempotency
    API_Route --> ZodValidator
    ZodValidator --> PrismaClient

    UI_Admin --> AuthMiddleware --> NextAuth
    UI_Admin --> ServerActions
    ServerActions --> ZodValidator
    ServerActions --> PrismaClient

    PrismaClient --> PostgresDB
    RSC_Pages -.-> StorageBucket
    API_Route --> WhatsAppAPI
```

---

## 4. DATABASE SCHEMA & ENTITY RELATIONSHIP DIAGRAM (ERD)

Database PASzar mengimplementasikan skema relasional yang memprioritaskan **integritas historis transaksi**. Skema dirancang dengan pola *Data Snapshot* pada item pesanan.

### 4.1 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ADMIN {
        String id PK "cuid()"
        String email UK "unique"
        String name
        String hashedPassword "bcrypt hash"
        DateTime createdAt
        DateTime updatedAt
    }

    CATEGORY {
        String id PK "cuid()"
        String name UK "unique"
        String slug UK "unique"
        String description "text (opsional)"
        Int sortOrder "urutan tampil"
        DateTime createdAt
        DateTime updatedAt
    }

    PRODUCT {
        String id PK "cuid()"
        String name
        String slug UK "unique"
        String description "text"
        String story "narasi WBP (editorial)"
        Int price "Rupiah utuh, tanpa desimal"
        Int stock "kuantitas tersedia"
        String image "URL Supabase Storage"
        Boolean isActive "soft-disable flag"
        String categoryId FK
        DateTime createdAt
        DateTime updatedAt
    }

    ORDER {
        String id PK "cuid()"
        String orderCode UK "PZ-YYYYMMDD-XXXXXX"
        String customerName
        String customerPhone "regex Indo phone"
        String customerAddress "text"
        String customerCity
        String customerProvince
        String customerPostalCode
        String notes "text (opsional)"
        Int totalAmount "total Rupiah dikunci"
        OrderStatus status "PENDING..COMPLETED"
        String paymentMethod "null / future-proof"
        String paymentToken "null / future-proof"
        DateTime createdAt
        DateTime updatedAt
    }

    ORDER_ITEM {
        String id PK "cuid()"
        String orderId FK "Cascade onDelete"
        String productId FK "Restrict onDelete"
        String productName "Snapshot data produk"
        Int productPrice "Snapshot harga saat order"
        Int quantity "jumlah dipesan"
        Int subtotal "quantity * productPrice"
    }

    CATEGORY ||--o{ PRODUCT : "contains (Restrict on delete)"
    ORDER ||--|{ ORDER_ITEM : "contains (Cascade on delete)"
    PRODUCT ||--o{ ORDER_ITEM : "ordered in (Restrict on delete)"
```

### 4.2 Spesifikasi Kolom & Relasi Database

#### 1. Model `admins` (`Admin`)
- Menyimpan kredensial SuperAdmin Koperasi Lapas.
- Tidak memiliki relasi asing langsung ke tabel transaksi untuk meminimalkan ketergantungan.
- **Kredensial Default**: `email: admin@paszar.com`, `hashedPassword: bcrypt(password123, rounds=12)`.

#### 2. Model `categories` (`Category`)
- Mengorganisir katalog (misal: *Tenun Tradisional, Kerajinan Anyaman & Alat Musik, Mebel & Kayu Jati, Kuliner & Hasil Tani*).
- **Aturan Integritas**: Diterapkan `onDelete: Restrict` terhadap `Product`. Kategori yang memiliki produk tidak akan bisa dihapus oleh sistem database.

#### 3. Model `products` (`Product`)
- Menyimpan katalog produk kerajinan WBP.
- `price` disimpan sebagai integer penuh (Rupiah utuh tanpa sen) guna mencegah *floating-point arithmetic error* pada kueri agregasi.
- `story` memuat narasi humanis pembuatan karya oleh WBP.
- `isActive` bertindak sebagai soft-disable flag untuk menyembunyikan produk dari katalog publik tanpa merusak data pesanan lama.
- **Indeks Performa**:
  - `idx_products_category_id` pada `[categoryId]`
  - `idx_products_active_created` pada `[isActive, createdAt(sort: Desc)]`

#### 4. Model `orders` (`Order`)
- Menyimpan rekaman transaksi checkout.
- `orderCode` di-generate secara kriptografis: `PZ-YYYYMMDD-XXXXXX` (contoh: `PZ-20261107-A4B9F1`).
- Kolom *future-proofing* (`paymentMethod`, `paymentToken`) telah disediakan dalam skema agar migrasi ke Payment Gateway otomatis (Midtrans/Xendit) di Fase 2 tidak memerlukan modifikasi skema yang merusak data.
- **Indeks Performa**:
  - `idx_orders_status_created` pada `[status, createdAt(sort: Desc)]`
  - `idx_orders_order_code` pada `[orderCode]`

#### 5. Model `order_items` (`OrderItem`) — Pola Snapshot Data
- **Krusial**: Tabel ini menyalin data `productName` dan `productPrice` secara mandiri saat order dibuat.
- *Alasan*: Jika admin di masa depan menaikkan harga produk dari Rp1.500.000 menjadi Rp2.000.000, nilai pada pesanan lama yang sudah tercatat tidak akan berubah sedikit pun. Integritas akuntansi tetap 100% presisi.

---

## 5. DATA FLOW DIAGRAM (DFD) & STATE LIFECYCLE

### 5.1 DFD Level 0 — Context Diagram

```mermaid
flowchart LR
    Customer((Pembeli / Pengunjung))
    AdminUser((Admin Koperasi))
    PASzarSystem[[SISTEM UTAMA PASzar]]
    WhatsAppGateway[(WhatsApp Gateway)]
    SupabaseDB[(Supabase PostgreSQL)]

    Customer -->|1. Pilih Barang & Isi Form Alamat| PASzarSystem
    PASzarSystem -->|2. Validasi & Simpan Pesanan| SupabaseDB
    PASzarSystem -->|3. Redirect URL & Format Pesan| Customer
    Customer -->|4. Kirim Konfirmasi Chat| WhatsAppGateway
    WhatsAppGateway -->|5. Terima Chat Pesanan| AdminUser
    AdminUser -->|6. Login & Update Status Pesanan / Produk| PASzarSystem
    PASzarSystem -->|7. Kueri Metrik & Update Data Transaksi| SupabaseDB
```

### 5.2 DFD Level 1 — Alur Transaksi Checkout Publik

```mermaid
sequenceDiagram
    autonumber
    actor Pengunjung
    participant Cart as Zustand Cart Store
    participant Checkout as Checkout Modal
    participant API as /api/orders (Route Handler)
    participant DB as Supabase PostgreSQL
    participant WA as WhatsApp Admin

    Pengunjung->>Cart: Tambah Produk (+ Keranjang)
    Pengunjung->>Checkout: Buka Checkout Modal & Input Data Alamat
    Checkout->>API: POST /api/orders (Payload + X-Idempotency-Key)
    Note over API: 1. Zod Validation<br/>2. Cek Idempotency Cache<br/>3. Ambil Harga & Cek Stok Aktual DB
    API->>DB: prisma.$transaction (Buat Order & OrderItems)
    DB-->>API: Transaksi Sukses, Return OrderCode
    API-->>Checkout: JSON Response { success: true, orderCode }
    Checkout->>Cart: clearCart()
    Checkout->>WA: Buka link wa.me dengan template pesan terformat
    Pengunjung->>WA: Kirim pesan WhatsApp ke Admin Lapas
```

### 5.3 State Diagram — Siklus Hidup Pesanan (Order Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> PENDING: Pengunjung Checkout di Web
    
    PENDING --> CONFIRMED: Admin Verifikasi Pembeli via WhatsApp
    PENDING --> CANCELLED: Pembeli Batal / Tidak Merespon
    
    CONFIRMED --> PROCESSING: Pembeli Bayar / Barang Mulai Diproduksi-Dikemas
    note right of PROCESSING
        TITIK COMMIT STOK (ACID):
        Stok produk dipotong di database.
        Omzet mulai dihitung di dashboard.
    end note
    
    CONFIRMED --> CANCELLED: Pembatalan Sebelum Kemas
    
    PROCESSING --> SHIPPED: Paket Diserahkan ke Ekspedisi (JNE/Pos/TIKI)
    PROCESSING --> CANCELLED: Pembatalan Tak Terduga (Stok Dikembalikan Otomatis)
    
    SHIPPED --> COMPLETED: Paket Diterima Pembeli (Selesai)
    
    COMPLETED --> [*]
    CANCELLED --> [*]
```

---

## 6. ATURAN BISNIS, KONDISI SISTEM & LOGIKA EKSTREM (BUSINESS LOGIC)

Sistem PASzar dibangun dengan aturan bisnis yang ketat (*hardened*) untuk menjamin keamanan, akuntabilitas, dan pencegahan *human error* maupun serangan eksploitasi:

### Condition 1: Pengelolaan Stok & Penanganan Race Condition (ACID `$transaction`)
- **Masalah Ekstrem**: Dua pembeli memesan produk yang stoknya tersisa 1 unit di detik yang bersamaan.
- **Penerapan Sistem**:
  1. Pemotongan stok dilakukan di dalam blok **`prisma.$transaction`**.
  2. Status pesanan diklasifikasikan menjadi:
     - `Non-committed`: `PENDING`, `CONFIRMED` (stok fisik belum keluar).
     - `Stock-committed`: `PROCESSING`, `SHIPPED`, `COMPLETED` (stok fisik dipotong).
  3. Saat status beralih dari non-committed ke committed, sistem membaca stok terkini *di dalam transaksi* row-level locking. Jika `product.stock < requestedQty`, sistem melempar error dan melakukan **Rollback Otomatis**. Database mustahil bernilai minus.
  4. Jika pesanan yang sudah `PROCESSING` dibatalkan (`CANCELLED`), sistem secara otomatis menjalankan **`stock: { increment: quantity }`** untuk mengembalikan stok.

### Condition 2: Anti-Manipulasi Harga Klien & Validasi Zod
- **Masalah Ekstrem**: Pembeli nakal atau bot mengubah harga `price: 100` atau `quantity: -5` melalui manipulasi JSON di DevTools/Postman.
- **Penerapan Sistem**:
  1. Server Action dan Route Handler **sama sekali tidak mempercayai harga dari client payload**.
  2. Server hanya mengambil `productId` dan `quantity`, kemudian mencocokkan harga langsung dari kueri PostgreSQL:
     ```typescript
     const dbProducts = await prisma.product.findMany({
       where: { id: { in: productIds }, isActive: true }
     });
     ```
  3. Kuantitas dibatasi maksimal 99 item per produk dan maksimal 20 SKU per transaksi. Nomor telepon divalidasi dengan regex nomor telepon Indonesia.

### Condition 3: Perlindungan Double-Submit (Idempotency Key)
- **Masalah Ekstrem**: Pengguna menekan tombol "Kirim Pesanan" berkali-kali karena lag koneksi internet (spam-click).
- **Penerapan Sistem**:
  1. Modal checkout mengirimkan header unik `X-Idempotency-Key` (kombinasi timestamp dan CUID).
  2. Backend menyimpan kunci tersebut pada memori cache ber-TTL 10 menit.
  3. Request duplikat dengan kunci yang sama langsung mengembalikan response order yang sama tanpa mengeksekusi penulisan ganda ke database.

### Condition 4: Kalkulasi Omzet Dashboard yang Akurat
- **Aturan Akuntansi**: Total omzet pada overview admin **HANYA** menjumlahkan pesanan yang sah dan mengikat secara finansial (`PROCESSING`, `SHIPPED`, `COMPLETED`).
- Pesanan berstatus `PENDING` (belum bayar) dan `CANCELLED` (batal) **dikecualikan 100%** dari agregasi pendapatan:
  ```typescript
  const revenueAggregate = await prisma.order.aggregate({
    _sum: { totalAmount: true },
    where: { status: { in: [OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.COMPLETED] } }
  });
  ```

### Condition 5: Peringatan Stok Menipis (Low Stock Alert)
- Sistem memantau seluruh produk aktif yang memiliki `stock <= 5`.
- Overview dashboard menampilkan kartu peringatan berwarna amber (`AlertTriangle`) jika terdapat barang yang hampir habis, memudahkan admin koperasi untuk segera berkoordinasi dengan pengrajin WBP di bengkel kerja lapas.

### Condition 6: Relasi Basis Data & Penghapusan Aman (Soft Delete vs Hard Delete)
- **Hapus Kategori**: Menggunakan constraint `P2003`. Jika kategori masih memiliki produk, penghapusan ditolak dengan pesan: *"Kategori tidak dapat dihapus karena masih memiliki produk."*
- **Hapus Produk**:
  - Jika produk **belum pernah dibeli** (`orderItem.count === 0`): Sistem mengizinkan **Hard Delete** permanen.
  - Jika produk **pernah memiliki riwayat transaksi**: Sistem menolak hard delete dan otomatis mengalihkannya ke **Soft Delete** (`isActive: false`). Data historis di tabel laporan keuangan admin tidak akan rusak.

### Condition 7: Sanitasi Input CUID Sebelum Query Database
- Semua Server Actions (`deleteProduct`, `toggleProductActive`, `deleteCategory`) mewajibkan ID lolos validasi `z.string().cuid()`. ID sembarangan atau kode injeksi SQL/malformed langsung ditolak di layer terluar sebelum menyentuh koneksi database.

---

## 7. DETAIL KEAMANAN SISTEM (SECURITY ARCHITECTURE & SAST HARDENING)

Sistem PASzar telah melalui audit keamanan statis (SAST) menyeluruh mengacu pada standar **OWASP Top 10** dan **OWASP ASVS 4.0.3 Level 2**:

### 7.1 Fitur Keamanan yang SUDAH Diimplementasikan

| Kontrol Keamanan | Mekanisme Implementasi | Status |
|---|---|---|
| **Content Security Policy (CSP)** | Dikonfigurasi ketat di `next.config.ts`. Membatasi sumber skrip, font, gaya, koneksi ke Supabase, serta memblokir `object-src 'none'`. | ✅ AKTIF |
| **Anti-Clickjacking** | `X-Frame-Options: DENY` dan `frame-ancestors 'none'` pada header HTTP. | ✅ AKTIF |
| **HTTP Strict Transport Security** | `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (enforce HTTPS 2 tahun). | ✅ AKTIF |
| **Anti-MIME Sniffing** | `X-Content-Type-Options: nosniff`. | ✅ AKTIF |
| **Hardware Isolation** | `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`. | ✅ AKTIF |
| **Cross-Origin Opener Policy** | `Cross-Origin-Opener-Policy: same-origin`. | ✅ AKTIF |
| **No-Cache Sensitif** | Route `/dashboard/:path*` dan `/api/:path*` diinjeksi header `Cache-Control: no-store, no-cache, must-revalidate` agar data dashboard tidak disimpan di cache browser publik. | ✅ AKTIF |
| **Defense-in-Depth Auth** | Proteksi 3 Lapis: Lapisan 1 Edge Middleware (`middleware.ts`), Lapisan 2 Server Component Layout Guard (`getServerSession`), Lapisan 3 Server Action Execution Guard (`requireSession`). | ✅ AKTIF |
| **Anti-Overexposure RSC** | Kueri detail produk publik menggunakan `select` eksplisit, bukan `include`, mencegah tereksposnya field internal database ke payload RSC. | ✅ AKTIF |
| **Server-Only Secrets** | Mengganti `NEXT_PUBLIC_BASE_URL` menjadi `BASE_URL` pada layout, sitemap, dan robots agar tidak ter-bundle ke file JavaScript client. | ✅ AKTIF |
| **Hashing Sandi Kuat** | Menggunakan `bcrypt` dengan 12 rounds salting. Sandi dalam plain text tidak pernah disimpan. | ✅ AKTIF |
| **Anti-CSRF & Safe Session** | Menggunakan NextAuth JWT terenkripsi dengan masa berlaku 24 jam. | ✅ AKTIF |

### 7.2 Rekomendasi Keamanan Lanjutan (Roadmap Fase Deployment Nasional)
Berikut adalah aspek keamanan tingkat enterprise yang direkomendasikan saat aplikasi beralih dari skala MVP ke skala infrastruktur pusat:
1. **Cloudflare WAF & Managed Turnstile**: Menambahkan Cloudflare Managed Ruleset di depan domain dan Turnstile CAPTCHA pada checkout publik guna menangkal serangan DDoS dan scraping masif.
2. **Distributed Rate Limiting (Redis / Upstash)**: Menggantikan *in-memory cache* dengan Redis terdistribusi agar limitasi request tetap konsisten saat aplikasi di-deploy pada arsitektur multi-instance / serverless horizontal scaling.
3. **Multi-Factor Authentication (MFA / 2FA)**: Menambahkan verifikasi TOTP (Google Authenticator) bagi akun admin saat login ke dashboard.
4. **Supabase Row Level Security (RLS) Audit**: Mengunci tabel langsung di level engine PostgreSQL menggunakan RLS policies, melengkapi kontrol Prisma.
5. **Tamper-Evident Audit Logging**: Menyimpan setiap aktivitas mutasi produk/pesanan oleh admin ke tabel audit terpisah yang terkirim ke sistem SIEM instansi.

---

## 8. STATUS PENGERJAAN: SELESAI VS ROADMAP BELUM SELESAI

### 8.1 Yang SUDAH Dikerjakan (Progress: 95% — Siap Operasional MVP)
- [x] **Storefront Publik Kelas Butik**:
  - Landing page responsif dengan Hero Carousel, Trust Bar motif tenun Kemenimipas, dan Kurasi Unggulan.
  - Halaman Katalog Produk dengan filter kategori interaktif, rentang harga, dan live search.
  - Halaman Detail Produk dengan foto resolusi tinggi, status stok dinamis, dan narasi *"Story of Hope"*.
  - Slide-Over Cart Drawer dengan animasi halus dan persistensi keranjang lokal.
  - Checkout Modal dengan validasi Zod ketat dan auto-redirect WhatsApp terformat rapi.
  - Dukungan dwibahasa (Bilingual ID/EN).
- [x] **Admin Dashboard Koperasi**:
  - Halaman Ringkasan (Overview) dengan 4 Kartu Metrik (Total Omzet Valid, Total Pesanan, Total Produk, Low Stock Alert).
  - Tabel 5 Pesanan Terkini dengan indikator badge status berwarna.
  - Modul Kelola Produk: Tabel data, pencarian produk, filter kategori, tambah produk baru, edit produk, upload foto, toggle aktif/nonaktif, dan hapus aman (soft-delete).
  - Modul Kelola Kategori: Form pembuatan kategori, pengelolaan slug otomatis, dan pencegahan hapus berkorelasi.
  - Modul Kelola Pesanan: Daftar pesanan lengkap, filter status pesanan, modal rincian detail pesanan, mutasi status pesanan ACID (stok berkurang/bertambah otomatis), dan tombol WhatsApp langsung ke pembeli.
- [x] **Backend & Database**:
  - Skema relasional Prisma lengkap dengan 5 model.
  - Script seed database berisikan 10 SKU autentik produk kerajinan Lapas Kupang, 4 kategori, dan 1 SuperAdmin.
  - Server Actions ter-harden dengan proteksi sesi dan validasi CUID.
  - Endpoint publik `/api/orders` dengan perlindungan idempotensi.
- [x] **SEO, Discoverability & PWA**:
  - Metadata OpenGraph dan Twitter Card dinamis.
  - XML Sitemap (`sitemap.ts`) otomatis mengindeks seluruh rute dan produk.
  - Konfigurasi robot mesin pencari (`robots.ts`) yang memblokir akses crawler ke dashboard admin.
  - Web App Manifest (`site.webmanifest`) untuk pengalaman instalasi PWA di smartphone.
- [x] **Security Hardening**:
  - Selesai Audit SAST v1 dengan 0 TypeScript errors dan 0 ESLint warnings.

### 8.2 Yang BELUM Dikerjakan (Roadmap Pengembangan Lanjutan)
1. **Fase 2: Otomatisasi Pembayaran (Payment Gateway)**
   - Integrasi Midtrans Snap / Xendit API (kolom `paymentMethod` dan `paymentToken` sudah siap di tabel `orders`).
   - Webhook handler untuk otomatisasi status dari `WAITING_PAYMENT` ke `PAID`.
2. **Kalkulasi Ongkos Kirim Otomatis (Shipping API)**
   - Integrasi RajaOngkir / Biteship API untuk menghitung tarif pengiriman JNE, TIKI, Pos Indonesia secara real-time berdasarkan berat barang dan kota tujuan.
3. **Portal Akun Pembeli (Customer Dashboard)**
   - Fitur login pembeli untuk melihat riwayat pesanan masa lalu dan pelacakan nomor resi secara mandiri.
4. **Rating, Ulasan & Testimoni Kurasi**
   - Modul pemberian bintang 1-5 dan ulasan foto oleh pembeli yang terverifikasi.
5. **Cursor-Based Pagination**
   - Menggantikan pagination standar dengan kursor database saat jumlah data pesanan dan produk telah melampaui 1.000 rekaman.
6. **Multi-Tenancy Lapas se-Indonesia**
   - Penambahan kolom `tenantId` / `lapasId` agar satu platform PASzar dapat menaungi seluruh Lapas di 38 provinsi di Indonesia.

---

## 9. KREDENSIAL AKSES & PORTAL ADMINISTRASI

### 9.1 Akses Masuk Admin
- **URL Login**: `http://localhost:3000/login` *(atau https://domain-anda.com/login)*
- **Tampilan Antarmuka**: Halaman login modern bernuansa *Midnight Slate* dengan logo Pengayoman, enkripsi sandi aman, dan validasi credential instan.

### 9.2 Data Akun Default
- **Email**: `admin@paszar.com`
- **Password**: `password123`
- **Nama Pengguna**: *Admin Koperasi Lapas Kupang*
- **Role**: `SuperAdmin` (Hak Akses Penuh: Overview, Kelola Produk, Kelola Kategori, Kelola Pesanan)

*(Catatan: Jika database di-reset, jalankan `npx prisma db seed` di terminal untuk membuat ulang akun admin ini).*

---

## 10. VISUAL UI DISPLAY & SCREENSHOT LAYOUT

Berikut adalah representasi tata letak visual setiap antarmuka pada sistem PASzar:

### 10.1 Display Storefront Publik (Landing Page, Katalog, & Detail Produk)

```
+---------------------------------------------------------------------------------------+
|  [LOGO] PASZAR  —  Karya Warga Binaan Pemasyarakatan       [ID | EN]  [Keranjang (2)]  |
+---------------------------------------------------------------------------------------+
|                                                                                       |
|   HERO CAROUSEL:                                                                      |
|   "Dari Balik Jeruji, Lahir Mahakarya Penuh Arti"                                     |
|   Eksplorasi Tenun Ikat Asli NTT & Ukiran Kayu Jati Mahakarya WBP Lapas Kupang       |
|   [ Tombol: Jelajahi Katalog Sekarang ]                                               |
|                                                                                       |
+---------------------------------------------------------------------------------------+
|   TRUST BADGES:                                                                       |
|   [✓ 100% Karya Asli WBP]   [✓ Pembinaan Mandiri]   [✓ Pengiriman Aman Terpercaya]    |
+---------------------------------------------------------------------------------------+
|   PRODUK UNGGULAN (FEATURED PRODUCTS):                                                |
|   +-----------------------+ +-----------------------+ +-----------------------+     |
|   | [ Foto Tenun Sotis ]  | | [ Foto Sasando Rote ] | | [ Kursi Jati Ukir ]   |     |
|   | Kain Tenun Ikat NTT   | | Miniatur Sasando Asli | | Kursi Sudut Jati Asli |     |
|   | Rp 1.500.000          | | Rp 350.000            | | Rp 2.850.000          |     |
|   | [+ Tambah Keranjang]  | | [+ Tambah Keranjang]  | | [+ Tambah Keranjang]  |     |
|   +-----------------------+ +-----------------------+ +-----------------------+     |
+---------------------------------------------------------------------------------------+
```

### 10.2 Display Detail Produk & "Story of Hope"

```
+---------------------------------------------------------------------------------------+
|  <- Kembali ke Katalog                                                                 |
+------------------------------------------+--------------------------------------------+
|                                          |  Kain Tenun Ikat Motif Sotis Tradisional  |
|                                          |  Kategori: Tenun Tradisional               |
|                                          |  Rp 1.500.000  •  Stok Tersedia: 8 unit    |
|             [ FOTO PRODUK ]              |                                            |
|                                          |  [ + Tambah Keranjang ]  [ Beli Sekarang ] |
|                                          +--------------------------------------------+
|                                          |  STORY OF HOPE (Kisah di Balik Karya):     |
|                                          |  "Kain tenun ini dikerjakan selama 3 pekan |
|                                          |   oleh Warga Binaan Pemasyarakatan di      |
|                                          |   bengkel kerja Lapas Kupang menggunakan   |
|                                          |   pewarna alami akar mengkudu..."          |
+------------------------------------------+--------------------------------------------+
```

### 10.3 Display Admin Dashboard Overview (`/dashboard`)

```
+---------------------------------------------------------------------------------------+
|  PASZAR ADMIN PANEL                    Halo, Admin Koperasi Lapas Kupang  [ Keluar ]  |
+----------------------+----------------------------------------------------------------+
|  [+] Overview        |  RINGKASAN METRIK USAHA                                        |
|  [P] Kelola Produk   |  +--------------------+ +--------------------+ +-------------+ |
|  [K] Kelola Kategori |  | TOTAL OMZET LUNAS  | | TOTAL PESANAN      | | TOTAL SKU   | |
|  [O] Daftar Pesanan  |  | Rp 14.850.000      | | 18 Transaksi       | | 10 Aktif    | |
|                      |  +--------------------+ +--------------------+ +-------------+ |
|                      |  +-----------------------------------------------------------+ |
|                      |  | ⚠️ PERINGATAN STOK MENIPIS (<= 5 Unit Tersisa):           | |
|                      |  | - Miniatur Sasando Daun Lontar (Sisa 3)                   | |
|                      |  | - Tempat Buah Bambu Anyaman (Sisa 4)                      | |
|                      |  +-----------------------------------------------------------+ |
|                      |                                                                |
|                      |  5 PESANAN TERBARU:                                            |
|                      |  Kode        Nama Pelanggan   Total          Status    Aksi    |
|                      |  ------------------------------------------------------------  |
|                      |  PZ-20261101 Bapak Yohanes   Rp 1.500.000   [COMPLETED] [Lihat]|
|                      |  PZ-20261102 Ibu Maria K.    Rp 3.200.000   [PROCESSING][Lihat]|
|                      |  PZ-20261103 Ahmad Fauzi     Rp   850.000   [SHIPPED]   [Lihat]|
+----------------------+----------------------------------------------------------------+
```

### 10.4 Display Admin Kelola Pesanan & Modal Detail (`/dashboard/pesanan`)

```
+---------------------------------------------------------------------------------------+
|  DAFTAR PESANAN MASUK                   Filter: [ Semua Status | V ]  [ Cari Kode.. ] |
+---------------------------------------------------------------------------------------+
|  Kode Pesanan    Tanggal     Pelanggan     Total          Status       Aksi           |
|  PZ-20261105-X1  05/11/2026  Budi Santoso  Rp 2.850.000   PROCESSING   [Buka Rincian] |
+---------------------------------------------------------------------------------------+
|  [ MODAL RINCIAN PESANAN: PZ-20261105-X1 ]                                            |
|                                                                                       |
|  Data Pelanggan:                                                                      |
|  Nama    : Budi Santoso                                                               |
|  Telepon : 081234567890                                                               |
|  Alamat  : Jl. Sudirman No. 45, Kota Kupang, NTT (85111)                              |
|                                                                                       |
|  Daftar Barang (Snapshot Akuntansi):                                                  |
|  1. Kursi Ukir Kayu Jati — 1 pcs x Rp 2.850.000 = Rp 2.850.000                        |
|                                                                                       |
|  Ubah Status Alur:                                                                    |
|  [ Dropdown: PROCESSING -> SHIPPED | V ]   [ Simpan Status (ACID Stock Decrement) ]   |
|                                                                                       |
|  [ 💬 Hubungi Pelanggan via WhatsApp ]                       [ Tutup Jendela ]        |
+---------------------------------------------------------------------------------------+
```

---

## 11. KESIMPULAN & PETUNJUK PENGEMBANGAN

Aplikasi **PASzar** telah memenuhi standar rekayasa perangkat lunak modern untuk sebuah platform e-commerce butik instansi pemerintah. Seluruh logika transaksi, proteksi data terhadap race condition, sistem otentikasi lapis ganda, sanitasi input Zod, pembersihan celah keamanan OWASP, serta optimasi SEO dan PWA telah teruji dengan tingkat kelulusan kompilasi 100%.

Dokumen ini menjadi acuan tunggal dan panduan operasional resmi bagi pengelola sistem, developer penerus, maupun auditor keamanan teknologi informasi.

