# Comprehensive Frontend Analysis & Modular Backend Architecture Plan

**Project:** Naveen Lehenga, Suit and Sarees (E-Commerce Platform)  
**Date:** October 2026  
**Author:** Senior Backend Engineer & System Architect  
**Status:** Phase 1 Deliverable (Approved for Architecture Review)

---

## 1. Executive Summary

This document presents a comprehensive audit of the existing **Naveen Lehenga, Suit and Sarees** e-commerce frontend application, an inventory of all customer-facing and administrative pages, an assessment of data models and current client-side state mechanisms, and a detailed blueprint for an independently deployable, modular backend architecture operating within strict free-tier service limits.

Currently, the application runs on **Next.js 16 (App Router)** with client-side state managed entirely via React Contexts backed by browser `localStorage`. Product catalogs are populated via a hybrid of Cloudinary media searches, curated fallback datasets, and hardcoded items. Authentication is mocked with simulated 4-digit OTP verification, and checkout is completed via simulated WhatsApp message generation.

This analysis establishes the technical foundation required to replace all mock systems with secure, robust, modular microservices while preserving 100% of the existing user interface, visual aesthetics, and brand identity.

---

## 2. Existing Frontend Architecture

### 2.1 Framework & Core Dependencies
- **Core Framework:** Next.js `16.3.8` (App Router architecture, Webpack build configuration)
- **UI Library:** React `19.2.8` & React DOM `19.2.8`
- **Styling:** Tailwind CSS `v4` with custom CSS theme variables (`--brand-dark`, `--brand-gold`, `--brand-gold-light`, `--brand-light`)
- **Icons & Animation:** Lucide React `^1.49.0`, Framer Motion `^13.5.0`
- **Media Integration:** Cloudinary SDK `^2.11.0`, Next-Cloudinary `^6.19.3`
- **Language:** TypeScript 5 (Strict Mode)

### 2.2 Directory & Routing Topology

```
saree-store/
├── .env.local                    # Cloudinary cloud name & credentials
├── package.json                  # Dependencies & npm scripts
├── tsconfig.json                 # Path aliases (@/* -> ./src/*)
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Global HTML root with CartProvider & AuthProvider
│   │   ├── page.tsx              # Homepage (Hero, Categories, Best Sellers, Reels)
│   │   ├── globals.css           # Global typography, color schemes, luxury dark theme
│   │   ├── products/
│   │   │   └── page.tsx          # Main Catalog Hub (Pagination, Sorting, Filters)
│   │   ├── product/
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Product Detail Page (Dynamic Blouse/Size options)
│   │   ├── wedding/
│   │   │   ├── page.tsx          # Wedding Hub (Combined Bride Lehenga & Groom Sherwani)
│   │   │   ├── bride-lehenga/
│   │   │   │   └── page.tsx      # Dedicated Bridal Lehenga Collection
│   │   │   └── groom-sherwani/
│   │   │       └── page.tsx      # Dedicated Groom Sherwani Collection
│   │   ├── cart/
│   │   │   └── page.tsx          # Shopping Cart Page
│   │   ├── checkout/
│   │   │   └── page.tsx          # Multi-step Checkout & WhatsApp Dispatch
│   │   ├── login/
│   │   │   └── page.tsx          # Customer Phone OTP Login Page
│   │   ├── profile/
│   │   │   └── page.tsx          # Customer Profile & Order History Tabs
│   │   ├── contact/
│   │   │   └── page.tsx          # Store Contact, Inquiries & Location Details
│   │   ├── admin/
│   │   │   ├── layout.tsx        # Admin Dashboard Layout with AdminProvider & Sidebar
│   │   │   ├── AdminSidebar.tsx  # Admin Navigation Drawer
│   │   │   ├── page.tsx          # Admin Metrics & Inventory Alerts Dashboard
│   │   │   ├── products/
│   │   │   │   ├── page.tsx      # Product Inventory Table & Filters
│   │   │   │   └── add/
│   │   │   │       └── page.tsx  # 3-Step Product Publishing Wizard
│   │   │   ├── orders/
│   │   │   │   └── page.tsx      # Order Management & Status Dispatch
│   │   │   ├── customers/
│   │   │   │   └── page.tsx      # Customer Directory & Spending Overview
│   │   │   ├── sales/
│   │   │   │   └── page.tsx      # Revenue Analytics & Category Breakdown
│   │   │   └── settings/
│   │   │       └── page.tsx      # Store Information & Currency Settings
│   │   └── api/                  # Existing Next.js API Routes (To be superseded)
│   │       ├── media/
│   │       │   ├── [category]/
│   │       │   │   └── route.ts  # Cloudinary search with fallback & pagination
│   │       │   └── product/
│   │       │       └── [id]/
│   │       │           └── route.ts # Single resource fetch with curated fallback
│   │       └── send-whatsapp/
│   │           └── route.ts      # WhatsApp notification interceptor
│   ├── components/
│   │   ├── Header.tsx            # Sticky Navbar, Mega-menu, Search, Profile, Cart Badge
│   │   ├── Footer.tsx            # Luxury Footer, Policies, Socials, Store Address
│   │   └── SplashScreen.tsx      # Initial Luxury Brand Introduction Overlay
│   └── context/
│       ├── AuthContext.tsx       # Simulated User state in `naveen_user`
│       ├── CartContext.tsx       # Shopping cart in `eutopia_cart`
│       └── AdminContext.tsx      # Mock products, orders, customers in localStorage
```

### 2.3 State Management & Client-Side Storage Audit

| Context / Hook | Key State Entities | Storage Key | Mechanism | Current Limitations |
| :--- | :--- | :--- | :--- | :--- |
| `AuthContext` | `user`: `{ name, phone, email, address }` | `naveen_user` | `localStorage` JSON | No token/session, no OTP verification, no password, spoofable |
| `CartContext` | `cartItems`: `CartItem[]`, `cartTotal`, `cartCount` | `eutopia_cart` | `localStorage` JSON | Client calculates all totals; prices can be tampered in browser |
| `AdminContext` | `products[]`, `orders[]`, `customers[]` | `admin_products`, `admin_orders`, `admin_customers` | `localStorage` JSON | Mock data seeded in browser; changes lost across devices/browsers |

---

## 3. Page & Feature Inventory

### 3.1 Customer-Facing Interfaces

#### 1. Homepage (`/`)
- **Hero Banner:** Full-width visual showcase with primary CTA leading to Collections.
- **Category Grid:** Visual tiles linking to Sarees, Suits, Lehenga, Kurtis, Dupattas, Fulkaris, Bride Lehenga, and Groom Sherwani.
- **Wedding Feature Banner:** Direct callout for bridal couture and royal groom achkans.
- **Best Sellers:** Dynamically queries media from all active categories, displays price, star rating, and one-click cart additions.
- **Customer Trust Badges:** Free Shipping above ₹9,999, 100% Pure Silk, Secure Payment, Pan-India delivery.

#### 2. Products Catalog (`/products`)
- **Query Parameter Support:** `?category=sarees|suits|lehenga|kurtis|dupattas|fulkaris&page=1`
- **Pagination & Sizing:** Clean numbered pagination controls with page size selector (`12`, `24`, `36` items per page).
- **Sorting Options:** Featured, Price: Low to High, Price: High to Low, Name: A to Z, Newest Arrivals.
- **Search & Filter:** Category buttons, sub-category tabs, and price-range filters.
- **Responsive Skeletons:** 12-card shimmer placeholder grid during category loading transitions.

#### 3. Product Detail Page (`/product/[id]`)
- **Media Gallery:** Main high-resolution viewport with vertical thumbnail strip and auto-preview.
- **Category-Aware Sizing & Blouse Options:**
  - *Sarees, Lehenga, Bride Lehenga:* Features **Blouse Option** (`Unstitched Blouse`, `Custom Stitched Blouse`).
  - *Kurtis:* Features garment sizes (`S`, `M`, `L`, `XL`, `XXL`).
  - *Suits:* Features material options (`Unstitched Material`, `Semi-Stitched`, `Custom Tailored`).
  - *Groom Sherwani:* Features chest measurements (`38`, `40`, `42`, `44`, `Custom Fit`).
  - *Dupattas & Fulkaris:* Displays **Free Size** traditional 2.5-meter drape indicator without blouse fields.
- **Add to Cart & Buy It Now:** Dispatches snapshot with quantity, size/blouse selection, image, and price.
- **Specifications & Description Tabs:** Category-specific fabric, inclusion, occasion, and care recommendations.

#### 4. Wedding Hub (`/wedding`, `/wedding/bride-lehenga`, `/wedding/groom-sherwani`)
- **Specialized Wedding Portals:** Curated luxury collections dedicated to high-value wedding couture.
- **Strict Partitioning:** Bridal lehengas are excluded from regular lehenga browsing; Groom Sherwanis have distinct sizing and styling metadata.

#### 5. Shopping Cart (`/cart`)
- **Item Breakdown:** Thumbnails, product names, custom size/blouse selections, unit prices, quantity increment/decrement, item deletion.
- **Financial Calculation:** Dynamic subtotal, free shipping threshold (₹9,999), checkout CTA.

#### 6. Checkout & Order Submission (`/checkout`)
- **Customer Form:** First name, last name, email, phone number, address, apartment, city, state dropdown (all 28 states & 8 UTs), pin code.
- **Payment Selection:** UPI (Google Pay, PhonePe, Paytm) and Cash on Delivery (COD).
- **Order Confirmation:** Renders order confirmation modal with order summary.
- **Background WhatsApp Dispatch:** Calls internal `/api/send-whatsapp` route to notify store administrators.

#### 7. Phone Authentication (`/login`)
- **Two-Step Form:** Phone number submission (+91 prefix), followed by 4-digit OTP input.
- **Auto-Profile Generation:** Automatically populates `AuthContext` on submit.

#### 8. Customer Profile & Order History (`/profile`)
- **Profile Tab:** View and edit personal delivery address, phone, and name.
- **Order History Tab:** Reads past orders matching customer name from `localStorage`, rendering order ID, date, status badge, item summary, and total cost.

#### 9. Store Contact & Information (`/contact`)
- **Customer Inquiries:** Inquiry form (Name, Email, Phone, Comment).
- **Store Coordinates:** Address at Qila Chowk, Adalat Bazaar, Patiala, Punjab; direct calling link (+91 80057 19979); operating hours.

---

### 3.2 Administrative Interfaces (`/admin/*`)

#### 1. Dashboard Overview (`/admin`)
- **Metrics Cards:** Total Products, In-Stock count, Total Orders, Pending Orders count, Lifetime Revenue, Total Customers.
- **Inventory Alerts:** Real-time banners for Out of Stock and Low Stock items (<= 5 units remaining).
- **Recent Orders Table:** Top 5 latest orders with status indicators.

#### 2. Product Management (`/admin/products`)
- **Search & Category Filtering:** Multi-category filter including Sarees, Suits, Lehenga, Kurtis, Dupattas, Fulkaris, Bride Lehenga, and Groom Sherwani.
- **Actions:** View product details, edit product details, delete product with confirmation dialog.

#### 3. Product Creation Wizard (`/admin/products/add`)
- **Step 1 (Category Selection):** Interactive selection of Regular Collections or Wedding Couture.
- **Step 2 (Product Photos):** Drag-and-drop upload zone supporting up to 4 images with primary image badge.
- **Step 3 (Product Details):**
  - Title, Price, MRP, Fabric type dropdown.
  - Category-conditional options: Blouse piece included (Sarees, Lehenga, Bride Lehenga) vs apparel sizes (Kurtis, Suits) vs chest sizes (Groom Sherwani) vs drape dimensions (Dupattas, Fulkaris).
  - Description textarea, Save as Draft, and Publish actions.

#### 4. Order Management (`/admin/orders`)
- **Filters:** Search by Order ID or customer name; filter by status (`All`, `Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`).
- **Inline Status Modification:** Direct dropdown to update lifecycle status.

#### 5. Customer Directory (`/admin/customers`)
- **Customer Roster:** Avatar, customer ID, full name, email, phone number, lifetime orders count, total spent (₹), and date of last order.

#### 6. Sales Reports & Analytics (`/admin/sales`)
- **Revenue Summaries:** Today's sales, this week, this month, lifetime total.
- **Visual Analytics:** Mock sales velocity over time bar chart and percentage breakdown by category.

#### 7. Store Settings (`/admin/settings`)
- **Store Information:** Store name, official contact email, phone number, address.
- **Store Preferences:** Currency selection (INR/USD), tax rate setting (18% GST).

---

## 4. Required Data Models & Field Inventory

To transition from client-side mock objects to a real database layer, the following schemas are required:

### 4.1 User & Customer Model (`users`)
**Database Target:** MongoDB Atlas Free  
```json
{
  "_id": "ObjectId",
  "supabaseUid": "String (unique, indexed)",
  "phone": "String (indexed, unique, E.164 e.g. +919876543210)",
  "name": "String",
  "email": "String (optional, indexed)",
  "role": "String (enum: 'customer' | 'admin', default: 'customer')",
  "addresses": [
    {
      "isDefault": "Boolean",
      "addressLine1": "String",
      "apartment": "String",
      "city": "String",
      "state": "String",
      "pinCode": "String"
    }
  ],
  "metrics": {
    "totalOrders": "Number (default: 0)",
    "totalSpent": "Number (default: 0)",
    "lastOrderAt": "Date"
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 4.2 Product Model (`products`)
**Database Target:** MongoDB Atlas Free  
```json
{
  "_id": "ObjectId",
  "sku": "String (unique, indexed)",
  "name": "String (indexed text)",
  "slug": "String (unique, indexed)",
  "category": "String (enum: 'Sarees' | 'Suits' | 'Lehenga' | 'Kurtis' | 'Dupattas' | 'Fulkaris' | 'Bride Lehenga' | 'Groom Sherwani', indexed)",
  "price": "Number (indexed)",
  "mrp": "Number",
  "discountPercentage": "Number",
  "fabric": "String",
  "hasBlouseOption": "Boolean (true for Sarees, Lehenga, Bride Lehenga)",
  "sizeType": "String (enum: 'blouse' | 'apparel' | 'suit' | 'sherwani' | 'drape')",
  "variants": [
    {
      "size": "String (e.g. 'Unstitched Blouse', 'M', '40', 'Free Size')",
      "inventory": "Number (default: 10)",
      "skuSuffix": "String"
    }
  ],
  "images": [
    {
      "publicId": "String",
      "url": "String",
      "isPrimary": "Boolean",
      "width": "Number",
      "height": "Number",
      "format": "String"
    }
  ],
  "description": "String",
  "details": {
    "fabricDetails": "String",
    "occasion": "String",
    "careInstructions": "String",
    "includes": "String"
  },
  "status": "String (enum: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Draft', indexed)",
  "isFeatured": "Boolean (default: false, indexed)",
  "rating": "Number (default: 5.0)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 4.3 Order & Order Item Model (`orders`, `order_items`)
**Database Target:** Supabase PostgreSQL Free  
**Relational Schema:**

```sql
-- Orders Table
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(32) UNIQUE NOT NULL, -- e.g. #ORD-1024
    user_id VARCHAR(64) NOT NULL,             -- Supabase UID or MongoDB User ID
    customer_name VARCHAR(128) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_email VARCHAR(128),
    shipping_address JSONB NOT NULL,          -- { line1, apartment, city, state, pinCode }
    subtotal NUMERIC(10, 2) NOT NULL,
    shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL,
    payment_method VARCHAR(32) NOT NULL,       -- 'UPI' | 'COD'
    payment_status VARCHAR(32) NOT NULL DEFAULT 'UNPAID', -- 'UNPAID' | 'PAID' | 'REFUNDED'
    payment_id VARCHAR(64),                    -- Reference to Payment Transaction
    order_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',  -- 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
    tracking_number VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order Items Table (Snapshot at purchase time)
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(64) NOT NULL,
    sku VARCHAR(64) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    image_url TEXT NOT NULL,
    selected_size VARCHAR(64) NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.4 Payment Transaction Model (`payments`)
**Database Target:** MongoDB Atlas Free  
```json
{
  "_id": "ObjectId",
  "transactionId": "String (unique, indexed)",
  "orderId": "String (indexed)",
  "userId": "String (indexed)",
  "amount": "Number",
  "currency": "String (default: 'INR')",
  "provider": "String (enum: 'Razorpay' | 'Cashfree' | 'Manual_UPI' | 'COD')",
  "providerOrderId": "String",
  "providerPaymentId": "String",
  "providerSignature": "String",
  "status": "String (enum: 'INITIATED' | 'SUCCESS' | 'FAILED' | 'REFUNDED', indexed)",
  "webhookEventHistory": [
    {
      "event": "String",
      "payload": "Object",
      "receivedAt": "Date"
    }
  ],
  "idempotencyKey": "String (unique, indexed)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

---

## 5. API Requirements by Page

| Page | Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- | :--- |
| **Home (`/`)** | `GET` | `/api/v1/products/featured` | Fetch best sellers & top banner items | Public |
| **Catalog (`/products`)** | `GET` | `/api/v1/products` | Paginated search, category filtering, sort | Public |
| **Product Detail (`/product/[id]`)** | `GET` | `/api/v1/products/:id` | Fetch product specifications, images, variants | Public |
| **Wedding Hubs (`/wedding/*`)** | `GET` | `/api/v1/products?category=Bride+Lehenga` | Filtered luxury category endpoints | Public |
| **Login (`/login`)** | `POST` | `/api/v1/auth/send-otp` | Request phone OTP via Supabase Auth | Public |
| **Login (`/login`)** | `POST` | `/api/v1/auth/verify-otp` | Verify OTP and return JWT session token | Public |
| **Profile (`/profile`)** | `GET` | `/api/v1/users/profile` | Retrieve authenticated profile & address | Customer Token |
| **Profile (`/profile`)** | `PUT` | `/api/v1/users/profile` | Update address, phone, and name | Customer Token |
| **Profile (`/profile`)** | `GET` | `/api/v1/orders/my-orders` | Fetch customer order history from Supabase | Customer Token |
| **Checkout (`/checkout`)** | `POST` | `/api/v1/orders` | Create order, reserve inventory, snapshot items | Optional/Auth |
| **Checkout (`/checkout`)** | `POST` | `/api/v1/payments/initiate` | Create payment order (Razorpay/UPI) | Optional/Auth |
| **Checkout (`/checkout`)** | `POST` | `/api/v1/payments/verify` | Verify payment signature, mark order PAID | Optional/Auth |
| **Admin Dashboard (`/admin`)** | `GET` | `/api/v1/admin/analytics/dashboard` | Aggregated sales, revenue, low-stock alerts | Admin Token |
| **Admin Products (`/admin/products`)** | `GET` | `/api/v1/admin/products` | Admin product roster with stock counts | Admin Token |
| **Admin Add Product (`/admin/products/add`)** | `POST` | `/api/v1/admin/products/upload-images` | Upload multipart images directly to Cloudinary | Admin Token |
| **Admin Add Product (`/admin/products/add`)** | `POST` | `/api/v1/admin/products` | Create product with Cloudinary URLs in MongoDB | Admin Token |
| **Admin Products (`/admin/products`)** | `DELETE`| `/api/v1/admin/products/:id` | Delete product & remove Cloudinary assets | Admin Token |
| **Admin Orders (`/admin/orders`)** | `GET` | `/api/v1/admin/orders` | Roster of all customer orders | Admin Token |
| **Admin Orders (`/admin/orders`)** | `PATCH` | `/api/v1/admin/orders/:id/status` | Update fulfillment status (`Shipped`, etc.) | Admin Token |
| **Admin Customers (`/admin/customers`)** | `GET` | `/api/v1/admin/customers` | Customer lookup with lifetime spend | Admin Token |

---

## 6. Current Gaps, Integration Issues & Security Vulnerabilities

1. **Client-Controlled Pricing & Order Sums:** The current checkout page calculates subtotal, shipping fee, and grand total directly on the client side without server-side validation.
2. **Ephemeral LocalStorage State:** Orders placed on one device are stored in `admin_orders` inside that browser's `localStorage`. They do not exist on any server or in the store admin's database.
3. **Simulated Phone Authentication:** The `/login` page allows any 4-digit code to successfully authenticate any phone number. No cryptographic tokens or sessions exist.
4. **Publicly Exposed Admin Panel:** Navigating to `/admin` provides immediate access to dashboard metrics and controls with zero role-based access control (RBAC).
5. **Direct Server-Side Secrets Risk:** The Next.js frontend currently contains Cloudinary API keys in `.env.local` and executes admin Cloudinary API calls inside route handlers.
6. **No Idempotent Payment Flow:** Orders currently trigger an in-memory console log simulating WhatsApp messages. No payment gateway webhook verification or double-submission protection exists.

---

## 7. Recommended Modular Backend Architecture

### 7.1 Monorepo Structure

```
Saree_demo3-main/
├── frontend/                     # Existing Next.js 16 application (preserved completely)
├── services/
│   ├── user-service/             # Port 5001 (Customer profiles, Supabase Auth tokens, RBAC)
│   ├── product-service/          # Port 5002 (Catalog, variants, blouse/size logic, Cloudinary)
│   ├── order-service/            # Port 5003 (Supabase Postgres, inventory check, order lifecycle)
│   ├── payment-service/          # Port 5004 (Payment initiation, webhook verification, idempotency)
│   └── admin-service/            # Port 5005 (BFF gateway, admin orchestration, dashboard stats)
├── packages/
│   ├── shared-validation/        # Zod schemas for products, orders, payments, users
│   └── shared-utils/             # Structured Pino logger, AppError, response formatters
├── docs/
│   ├── frontend-analysis.md      # This document
│   ├── architecture.md           # System architecture, data flow diagrams & boundaries
│   ├── api-contracts.md          # Complete OpenAPI-aligned endpoint documentation
│   └── deployment.md             # Render Free deployment guide & environment specifications
└── README.md
```

### 7.2 Technology Stack & Free-Tier Optimization Strategy

| Service / Component | Technology | Free-Tier Provider | Free-Tier Limits & Strategy |
| :--- | :--- | :--- | :--- |
| **User Service** | Node.js + Express + Zod | MongoDB Atlas Free (M0) | 512 MB storage, shared RAM. Ample for 100,000+ customer records. |
| **Auth Verification** | Supabase Auth (JWT) | Supabase Free Tier | 50,000 MAU. *SMS OTP Note:* Supabase provides free email auth, but SMS requires Twilio/Fast2SMS. A fallback development bypass mode with rate limiting will be configured for free local development. |
| **Product Service** | Node.js + Express + Mongoose | MongoDB Atlas Free (M0) | Uses text indexes and projection queries. Cache-aside in-memory / free Redis fallback. |
| **Image Hosting** | Cloudinary Server SDK | Cloudinary Free Tier | 25 Monthly Credits (~25,000 transformations / 25 GB storage). Admin-only server-mediated upload pipeline with strict allowlists. |
| **Order Service** | Node.js + Express + pg/Prisma | Supabase PostgreSQL Free | 500 MB database, relational integrity for financial snapshots, ACID transactions. |
| **Payment Service** | Node.js + Express | MongoDB Atlas Free (M0) | Razorpay Test Mode / Cashfree Sandbox. Webhook signature verification with idempotency keys. Zero live transaction fees during staging. |
| **Admin Service** | Node.js + Express (BFF) | No separate DB | Gateway orchestrator querying underlying services via internal service tokens. |
| **Hosting & Compute**| Node.js Docker / Web Services | Render Free Tier | 750 free instance hours/month. Cold-start graceful handling (instant `/health` checks, keep-alive handling where applicable). |

---

## 8. Service Implementation Sequence & Roadmap

To respect the project's strict phase gate rules, development will proceed in the following order:

1. **Phase 1 (Current):** Complete Frontend Analysis & Architecture Documentation.
2. **Phase 2:** Author `docs/architecture.md`, `docs/api-contracts.md`, and initialize shared packages (`packages/shared-utils`, `packages/shared-validation`).
3. **Phase 3 — Service by Service:**
   - **Step 1:** User Service (Profiles, Supabase Auth integration, roles, tests).
   - **Step 2:** Product Service (Catalog CRUD, Cloudinary upload pipeline, variants, tests).
   - **Step 3:** Order Service (Supabase Postgres orders, snapshots, status workflow, tests).
   - **Step 4:** Payment Service (Payment gateway test mode, webhooks, idempotency, tests).
   - **Step 5:** Admin Service (RBAC coordinator, analytics aggregation, tests).
4. **Phase 4:** Observability, structured logging (Pino), error middleware verification.
5. **Phase 5:** End-to-end integration and frontend hookup.
6. **Phase 6:** Deployment configuration and documentation (`docs/deployment.md`).

---

*This document completes Phase 1 requirements. Implementation will commence upon user review and approval of the architectural plan.*
