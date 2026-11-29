# PASzar Project Overview

*Version: 1.0.0*  
*Generated on: 2026‑11‑07*

---

## Table of Contents
1. [Deskripsi](#deskripsi)
2. [Tujuan & KPI](#tujuan--kpi)
3. [Tech Stack](#tech-stack)
4. [Database Schema & ERD](#database-schema--erd)
5. [Data Flow Diagram (DFD)](#data-flow-diagram-dfd)
6. [System Architecture](#system-architecture)
7. [Fitur yang Sudah Selesai](#fitur-yang-sudah-selesai)
8. [Roadmap – Fitur yang Belum Dikerjakan](#roadmap--fitur-yang-belum-dikerjakan)
9. [Keamanan (Security)](#keamanan-security)
10. [Kondisi Sistem (Business Rules)](#kondisi-sistem-business-rules)
11. [Screenshot UI (Placeholder)](#screenshot-ui-placeholder)
12. [Referensi Dokumen](#referensi-dokumen)

---

## Deskripsi
PASzar adalah platform **e‑commerce** yang dikhususkan untuk memasarkan produk‑produk buatan warga binaan pemasyarakatan.  Platform ini dibangun sebagai **MVP** (Minimum Viable Product) untuk meningkatkan jangkauan pasar, transparansi, dan akuntabilitas distribusi barang‑barang kerajinan, makanan, dan furnitur yang dihasilkan di Lapas Kupang, NTT.

---

## Tujuan & KPI
| Tujuan | Indikator KPI |
|---|---|
| Memperluas jangkauan pasar produk warga binaan | **+200 %** peningkatan pengunjung unik dalam 30 hari pertama |
| Memastikan proses order ter‑otomatisasi tanpa kesalahan data | **0%** error order pada 100 order pertama |
| Menyediakan antarmuka admin yang mudah dipakai | **≥90 %** kepuasan admin (survei internal) |
| Menjaga keamanan data sensitif (admin credentials, order data) | **ISO‑27001**‑aligned audit pass pada fase 1 |

---

## Tech Stack
| Layer | Teknologi |
|---|---|
| **Framework** | Next.js 16.x (App Router) – monolith server‑side rendering |
| **React** | React 19 with **React Compiler** (`reactCompiler: true`) |
| **Styling** | Tailwind CSS 4.x – mengikuti `docs/Design_System.md` (no box‑shadow, no rounded corners, stone palette, Playfair Display / Inter fonts) |
| **State Management** | Zustand (client‑side cart) |
| **Form Validation** | Zod (Server Action input validation) |
| **Authentication** | NextAuth (email/password) – session guard in every Server Action |
| **ORM / DB** | Prisma Client (singleton) ↔ Supabase PostgreSQL (Free tier) |
| **File Storage** | Supabase Storage bucket `product-images` |
| **Server Actions** | All CRUD mutasi (product, category, order status) |
| **CLI / Dev Tools** | `npm run dev`, `npx prisma generate`, `npx prisma db seed` |

---

## Database Schema & ERD
The database is defined in `prisma/schema.prisma`. Main entities are **Admin**, **Category**, **Product**, **Order**, **OrderItem**, and the **OrderStatus** enum.

```mermaid
erDiagram
    Admin {
        String id PK
        String email UQ
        String name
        String hashedPassword
        DateTime createdAt
        DateTime updatedAt
    }
    Category {
        String id PK
        String name UQ
        String slug UQ
        String description
        Int sortOrder
        DateTime createdAt
        DateTime updatedAt
    }
    Product {
        String id PK
        String name
        String slug UQ
        String description
        String story
        Int price
        Int stock
        String image
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }
    Order {
        String id PK
        String orderCode UQ
        String customerName
        String customerPhone
        String customerAddress
        String customerCity
        String customerProvince
        String customerPostalCode
        String notes
        Int totalAmount
        OrderStatus status
        DateTime createdAt
        DateTime updatedAt
    }
    OrderItem {
        String id PK
        Int quantity
        String productName
        Int productPrice
        Int subtotal
    }
    OrderStatus {
        // enum values (see schema)
    }
    Admin ||--o{ Order : "creates (admin only)"
    Category ||--o{ Product : "has"
    Product ||--o{ OrderItem : "contains"
    Order ||--o{ OrderItem : "has"
    OrderStatus }o--|| Order : "status"
```

---

## Data Flow Diagram (DFD)
### Level 0 – Public Checkout Flow
```mermaid
flowchart TD
    Visitor[Visitor (public)] -->|Browse catalog| PublicStore[Public Storefront]
    PublicStore -->|Select product| Cart[Cart (Zustand)]
    Cart -->|Submit checkout form| CheckoutAPI[POST /api/orders]
    CheckoutAPI -->|Create Order (Server Action) & send WhatsApp| OrderService[Server Action: createOrder]
    OrderService -->|Persist| DB[(Supabase PostgreSQL)]
    OrderService -->|WhatsApp notification| WA[WhatsApp gateway]
    WA --> Admin[Admin Dashboard]
```

### Level 1 – Admin CRUD Flow
```mermaid
flowchart LR
    AdminDashboard[Admin Dashboard] -->|Auth (NextAuth)| AuthGuard[Server Action Guard]
    AuthGuard -->|Authorized| CRUDAction[Server Actions]
    CRUDAction -->|Create/Update/Delete| DB
    CRUDAction -->|Return updated data| AdminDashboard
```

---

## System Architecture
```mermaid
graph TD
    subgraph Client
        Browser[Browser]
        Browser -->|SSR / SSG pages| NextApp[Next.js (RSC/SSR)]
        Browser -->|API calls (checkout)| CheckoutAPI[POST /api/orders]
    end
    subgraph Server
        NextApp -->|Server Actions| ActionLayer[Server Actions]
        ActionLayer -->|Prisma singleton| Prisma[Prisma Client]
        Prisma -->|SQL| DB[(Supabase PostgreSQL)]
        ActionLayer -->|Supabase storage SDK| Storage[Supabase Storage]
        ActionLayer -->|WhatsApp utility| WAUtil[WhatsApp.ts]
    end
    subgraph Auth
        NextAuth[NextAuth] -->|Session cookie| Browser
        Auth --> ActionLayer
    end
    Browser -.->|Session cookie| NextAuth
    classDef default fill:#fafafa,color:#333,stroke:#ccc,stroke-width:1px;
    class Browser,NextApp,ActionLayer,Prisma,DB,Storage,WAUtil,NextAuth default;
```

---

## Fitur yang Sudah Selesai
- **Admin Dashboard** (protected via `getServerSession`) – statistik, product & category management, order list & status update.
- **Server Actions** for product, category, and order status mutations (`src/actions/*.actions.ts`).
- **Zustand Cart** with persistence to `localStorage`.
- **Public Storefront** – landing page, catalog with ISR, product detail pages, cart drawer, checkout modal.
- **File Upload** – client‑side validation (MIME jpeg/png/webp, ≤ 2 MB) and server‑side storage in Supabase bucket.
- **Authentication** – NextAuth email/password, session guard, bcrypt hashed admin password (seeded as `admin@paszar.com / password123`).
- **Database** – full Prisma schema with soft‑delete (`isActive` on `Product`), order snapshot (`OrderItem` stores product name/price at time of order).
- **Security basics** – CSP headers, HSTS, env‑based secrets (`SUPABASE_SERVICE_KEY` only server‑side), honeypot field in public checkout form.
- **Dev tooling** – linting, TypeScript strict mode, React Compiler enabled, no manual memoization.

---

## Roadmap – Fitur yang Belum Dikerjakan
| Area | Pending Feature | Notes |
|---|---|---|
| **Payment** | Integrasi Midtrans (or alternative) – checkout flow with `payment_method`, `payment_token`, status `WAITING_PAYMENT`, `PAID`, `PAYMENT_FAILED` | Schema already prepared; requires UI & webhook handling |
| **Pagination** | Server‑side pagination for product & order tables (large datasets) | Add `take/skip` parameters to Server Actions |
| **Multi‑tenant** | Support untuk beberapa Lapas / koperasi | Requires new `Tenant` model and row‑level security |
| **Rating & Review** | Customer review system on product pages | New tables `Review`, average rating calculation |
| **Shipping API** | Integrasi API ekspedisi (RajaOngkir, dll.) | Store shipping cost, tracking number |
| **Admin UI Enhancements** | Bulk actions (delete multiple products), CSV export of orders |
| **Testing** | End‑to‑end tests (Playwright) and unit tests for Server Actions |
| **CI/CD** | Github Actions workflow for lint, type‑check, and deployment to Vercel |

---

## Keamanan (Security)
- **Auth Guard** – every Server Action starts with `const session = await getServerSession(authOptions); if (!session) throw new Error("Unauthorized");` (rule A3).
- **Zod Validation** – all input objects are validated before DB interaction (rule A4).
- **Password Hashing** – bcrypt with cost factor 12, stored as `hashedPassword`.
- **Secret Management** – all secrets (`DATABASE_URL`, `SUPABASE_SERVICE_KEY`, `NEXTAUTH_SECRET`) are read from environment variables; never hard‑coded (rule S1).
- **CSP & HSTS** – set in `next.config.ts` / custom middleware.
- **File Upload Validation** – MIME type whitelist and size ≤ 2 MB on client‑side; re‑validated on server if possible.
- **Honeypot Field** – hidden input `_honeypot` in public checkout modal; order is rejected if field is filled (rule S4).
- **Soft‑Delete** – `Product.isActive` used instead of physical delete to preserve order history.
- **Audit Log (future)** – placeholder for logging admin actions.

---

## Kondisi Sistem (Business Rules)
| Rule | Description |
|---|---|
| **Stock Decrement** | When an order is created, `stock` on the related `Product` is decreased by the ordered `quantity`. If stock would become negative, order creation is aborted. |
| **Soft‑Delete Product** | Admin can toggle `isActive`. Inactive products are hidden from public catalog but remain in DB for historical orders. |
| **Order Lifecycle – Phase 1 (WhatsApp)** | `PENDING → CONFIRMED → PROCESSING → SHIPPED → COMPLETED` – transitions are driven by admin actions or manual WhatsApp messages. |
| **Order Snapshot** | `OrderItem` stores `productName` and `productPrice` at order time, protecting order history from later product edits. |
| **Checkout Validation** | Checkout form validates required fields, honeypot, and image uploads before sending to `/api/orders`. |
| **Idempotency** | Checkout endpoint generates a unique `orderCode` (`PZ-YYYYMMDD-XXXXX`). Re‑submitting the same payload within 5 minutes returns the existing order (prevent duplicate orders). |

---

## Screenshot UI (Placeholder)
> Replace the placeholder images with actual screenshots once they are captured.

| Page | Screenshot |
|---|---|
| Public Landing (`/`) | ![Landing Page](./screenshots/landing.png) |
| Catalog (`/katalog`) | ![Catalog Page](./screenshots/catalog.png) |
| Product Detail (`/produk/[slug]`) | ![Product Detail](./screenshots/product-detail.png) |
| Cart Drawer | ![Cart Drawer](./screenshots/cart-drawer.png) |
| Checkout Modal | ![Checkout Modal](./screenshots/checkout-modal.png) |
| Admin Dashboard (`/dashboard`) | ![Admin Dashboard](./screenshots/admin-dashboard.png) |
| Manage Products (`/kelola-produk`) | ![Manage Products](./screenshots/manage-products.png) |
| Manage Categories (`/kelola-kategori`) | ![Manage Categories](./screenshots/manage-categories.png) |
| Order List (`/pesanan`) | ![Order List](./screenshots/order-list.png) |

> **Note:** All images should be placed in `./screenshots/` relative to the repository root.

---

## Referensi Dokumen
- [`docs/PRD_masterplan.md`](./docs/PRD_masterplan.md) – product requirements, timeline, KPI.
- [`docs/architecture.md`](./docs/architecture.md) – full architecture guide, layer diagram, data‑flow explanations.
- [`docs/Design_System.md`](./docs/Design_System.md) – UI styling rules (no box‑shadow, no rounded corners, stone palette, Playfair Display for headings).
- Prisma schema: [`prisma/schema.prisma`](./prisma/schema.prisma).
- Seed script: [`prisma/seed.ts`](./prisma/seed.ts).

---

*This document is intended for developers, product owners, and auditors to obtain a complete understanding of the PASzar platform.*

