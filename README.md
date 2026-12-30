# Naveen Lehenga, Suit and Sarees — E-Commerce Platform

A production-grade, modular e-commerce platform for **Naveen Lehenga, Suit and Sarees**, featuring a luxury **Next.js** frontend integrated with an independently deployable microservices backend designed to operate within free-tier limits.

---

## Architecture Overview

The system is organized as a monorepo containing the Next.js frontend, 5 independently deployable Node.js/Express microservices, shared validation and utility packages, and documentation.

```
├── src/                          # Next.js 16 Luxury Frontend (App Router, Tailwind CSS)
├── packages/
│   ├── shared-utils/             # Pino logger, AppError codes, response envelopes, async handlers
│   └── shared-validation/        # Shared Zod schemas (Auth, Products, Orders, Payments)
├── services/
│   ├── user-service/             # Port 5001: Phone OTP (Supabase/Dev), profiles, roles (MongoDB)
│   ├── product-service/          # Port 5002: Catalog, pagination, blouse rules, Cloudinary, cache
│   ├── order-service/            # Port 5003: Orders, snapshots, server-side pricing (PostgreSQL)
│   ├── payment-service/          # Port 5004: Razorpay/COD, HMAC verification, webhooks, refunds
│   └── admin-service/            # Port 5005: Admin BFF aggregating metrics & coordinating services
├── docs/
│   ├── frontend-analysis.md      # Comprehensive audit of existing frontend & data models
│   ├── architecture.md           # System boundaries, 3-tier layering, caching, and auth
│   ├── api-contracts.md          # Complete REST API contracts across all microservices
│   └── deployment.md             # Render Free tier, cold-start handling, and deployment guide
└── README.md
```

---

## Microservices Directory

| Service | Port | Database | Primary Responsibilities |
|---|---|---|---|
| **User Service** | `5001` | MongoDB Atlas Free | Phone OTP authentication, profile management, addresses, RBAC roles (`customer`, `admin`, `superadmin`). |
| **Product Service** | `5002` | MongoDB Atlas Free | Fast paginated catalog, Cloudinary media pipeline, blouse option eligibility rules, cache-aside store. |
| **Order Service** | `5003` | Supabase PostgreSQL | Server-side price calculation, immutable line item snapshots, fulfillment status, cancellation rules. |
| **Payment Service** | `5004` | MongoDB Atlas Free | Razorpay checkout sessions, cryptographic HMAC-SHA256 signature verification, idempotent webhooks, refunds. |
| **Admin Service** | `5005` | None (BFF Coordinator) | Secure BFF coordinating operations, aggregating dashboard analytics, protecting administrative workflows. |

---

## Key Business Rules Implemented

1. **Blouse Eligibility Restrictions:**
   - Blouse options (`unstitched`, `stitched`, `custom`) are **strictly permitted only** for `sarees`, `lehenga`, and wedding `bride-lehenga`.
   - Kurti, suits, fulkaris, and groom sherwani categories are forbidden from having blouse options.
2. **Category Boundaries:**
   - Wedding category strictly enforces subcategories: `groom-sherwani` and `bride-lehenga`.
   - Bride lehenga cannot be placed under the regular `lehenga` category.
3. **Server-Side Pricing Security:**
   - Order totals, taxes, and shipping fees are calculated server-side; client-submitted totals are never trusted.
   - Orders >= ₹999 qualify for free shipping.
4. **Resilient Data Layer:**
   - In local development or during CI tests, all repositories automatically operate with resilient memory-store fallbacks when external database daemons are offline.

---

## Getting Started

### 1. Install Dependencies

Install root frontend dependencies:
```bash
npm install
```

Install shared packages and microservices:
```bash
cd packages/shared-utils && npm install
cd ../shared-validation && npm install
cd ../../services/user-service && npm install
cd ../product-service && npm install
cd ../order-service && npm install
cd ../payment-service && npm install
cd ../admin-service && npm install
cd ../..
```

### 2. Run All Backend Tests

Run the full automated test suite across all 5 microservices from the root:
```bash
npm run test:backend
```
*(Runs 40 automated tests covering health probes, validation, security, RBAC, business rules, snapshots, and refunds).*

### 3. Run the Frontend Development Server

```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## Deployment & Free-Tier Limits

Detailed configuration and environment variables for deploying independently to **Render Free Tier**, **MongoDB Atlas Free (M0)**, and **Supabase PostgreSQL Free** are documented in:
- [`docs/deployment.md`](./docs/deployment.md)
- [`docs/architecture.md`](./docs/architecture.md)
- [`docs/api-contracts.md`](./docs/api-contracts.md)
