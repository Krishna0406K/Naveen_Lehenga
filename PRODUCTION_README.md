# Production Deployment Guide — Vercel (Frontend) & Render (Backend)

**Project:** Naveen Lehenga, Suit and Sarees — E-Commerce Platform  
**Stack:** Next.js 16 (Vercel) + 5 Node.js/Express Microservices (Render) + MongoDB Atlas + Supabase (PostgreSQL & Google OAuth) + Cloudinary

> **Current Integration Status:**
> - **Active:** Supabase **Google OAuth** + Phone Number (`POST /api/v1/auth/google`), MongoDB Atlas (`naveen_users`, `naveen_products`, `naveen_payments`), Supabase PostgreSQL (`orders`, `order_items`), Cloudinary media CDN & uploads.
> - **Removed:** WhatsApp notification API (`/api/send-whatsapp`, Meta Cloud API), Twilio, and Razorpay. *(Payments currently run as a gateway-agnostic `cod` / `online` tracker in `payment-service`.)*

---

## Table of Contents
1. [Production Architecture](#1-production-architecture)
2. [Prerequisites & External Service Setup](#2-prerequisites--external-service-setup)
3. [Step-by-Step: Deploy Backend Microservices on Render](#3-step-by-step-deploy-backend-microservices-on-render)
4. [Step-by-Step: Deploy Frontend on Vercel](#4-step-by-step-deploy-frontend-on-vercel)
5. [Connect Frontend, Backend & Supabase Google OAuth](#5-connect-frontend-backend--supabase-google-oauth)
6. [Required Code Changes Before Production](#6-required-code-changes-before-production)
7. [Production Hardening & Launch Extras](#7-production-hardening--launch-extras)
8. [Post-Deployment Smoke Test Checklist](#8-post-deployment-smoke-test-checklist)
9. [Troubleshooting](#9-troubleshooting)

---

## 1. Production Architecture

```text
                       ┌────────────────────────────────────┐
                       │       Customer / Admin Browser     │
                       └─────────────────┬──────────────────┘
                                         │ HTTPS
                       ┌─────────────────▼──────────────────┐
                       │     Next.js 16 Frontend (Vercel)   │
                       │     https://www.yourdomain.com     │
                       │   - /login & /auth/callback        │
                       │   - /api/media/* (Cloudinary)      │
                       │   - /api/admin/upload (Cloudinary) │
                       └─┬────────┬────────┬────────┬───────┘
                         │        │        │        │  NEXT_PUBLIC_*_SERVICE_URL
        ┌────────────────┘        │        │        └──────────────────┐
        ▼                         ▼        ▼                           ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│  user-service  │  │product-service │  │ order-service  │  │payment-service │
│   (Render)     │  │   (Render)     │  │   (Render)     │  │   (Render)     │
└───────┬────────┘  └───────┬────────┘  └───────┬────────┘  └───────┬────────┘
        │                   │                   │                   │
        │        ┌──────────┴──────────┐        │                   │
        │        │    admin-service    │        │                   │
        │        │  (Render — BFF)     │        │                   │
        │        └─────────────────────┘        │                   │
        │                                       │                   │
        ▼                                       ▼                   ▼
┌───────────────────────────┐   ┌───────────────────────────┐
│  MongoDB Atlas (M0 / M10) │   │   Supabase PostgreSQL     │
│  - naveen_users           │   │   - orders                │
│  - naveen_products        │   │   - order_items           │
│  - naveen_payments        │   └───────────────────────────┘
└───────────────────────────┘
        │                   │
        ▼                   ▼
┌───────────────────┐  ┌───────────────────┐
│   Supabase Auth   │  │    Cloudinary     │
│  (Google OAuth)   │  │ (Image CDN/AVIF)  │
└───────────────────┘  └───────────────────┘
```

### Repository Environment Templates
- Root master template: [.env.example](./.env.example)
- Payment service template: [services/payment-service/.env.example](./services/payment-service/.env.example)
- Related docs: [README.md](./README.md) · [docs/api-contracts.md](./docs/api-contracts.md) · [docs/architecture.md](./docs/architecture.md)

---

## 2. Prerequisites & External Service Setup

Before deploying, set up these accounts and collect their credentials:

| Service | Purpose | Credentials to Collect |
|---|---|---|
| **GitHub** | Source repository connected to Render & Vercel | Push clean code (`.env` is already gitignored) |
| **MongoDB Atlas** | Databases for `user`, `product`, `payment` services | `MONGODB_URI` |
| **Supabase** | PostgreSQL (`order-service`) + Google OAuth (`user-service` & frontend) | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Google Cloud Console** | OAuth 2.0 Client ID/Secret for Supabase Google Login | Client ID & Client Secret (pasted into Supabase Dashboard) |
| **Cloudinary** | Product media hosting & admin uploads | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Render** | Hosts all 5 Node.js/Express microservices | 5 live `https://*.onrender.com` URLs |
| **Vercel** | Hosts the Next.js 16 frontend | Live `https://*.vercel.app` or custom domain |

### 2.1 Generate One Shared `JWT_SECRET`
Run this once locally and save the output — you must set the **exact same value** on **all 5 Render services**:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2.2 MongoDB Atlas Setup
1. Create a cluster in **Mumbai (`ap-south-1`)** (closest to Indian customers).
2. **Database Access → Add New Database User**: create a user with a strong password and `readWrite` permissions for `naveen_users`, `naveen_products`, and `naveen_payments` (or `readWriteAnyDatabase`).
   - *Note:* Each service explicitly sets `dbName` in Mongoose (`naveen_users`, `naveen_products`, `naveen_payments`).
3. **Network Access → Add IP Address**: add `0.0.0.0/0` for Render's dynamic outbound IPs (or whitelist Render's static egress IPs if on a paid plan).
4. Copy the SRV connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/naveen_ecommerce?retryWrites=true&w=majority`).

### 2.3 Supabase PostgreSQL Setup (`order-service`)
1. Create a project in **Mumbai (`ap-south-1`)**.
2. Open **Project Settings → Database → Connection string → URI**.
3. Select the **Transaction Pooler** connection string (port **`6543`**).
4. `order-service` automatically creates the `orders` and `order_items` tables on startup via `CREATE TABLE IF NOT EXISTS` in [services/order-service/src/data/db.js](./services/order-service/src/data/db.js). You can also inspect [services/order-service/src/data/schema.sql](./services/order-service/src/data/schema.sql).

### 2.4 Supabase Google OAuth Setup
1. In **Google Cloud Console**:
   - Create/select a project → **APIs & Services → OAuth consent screen** (configure External, add your app name, support email, and publish or add test users).
   - **Credentials → Create Credentials → OAuth client ID → Web application**.
   - Under **Authorized redirect URIs**, add:
     ```text
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```
   - Copy the **Client ID** and **Client Secret**.
2. In **Supabase Dashboard → Authentication → Providers → Google**:
   - Toggle **Google** ON.
   - Paste the **Client ID** and **Client Secret** → click **Save**.
3. Collect keys from **Project Settings → API**:
   - `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(backend-only; optional, syncs phone/name metadata to Supabase Auth)*
4. *(You will add your live Vercel Redirect URLs in [Section 5](#5-connect-frontend-backend--supabase-google-oauth) once Vercel gives you your domain.)*

### 2.5 Cloudinary Setup
1. **Important:** Rotate your Cloudinary API key/secret if the previous values were ever committed in an older `.env.example` or repo history.
2. Copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` from the Cloudinary Console.
3. Never prefix `CLOUDINARY_API_SECRET` with `NEXT_PUBLIC_`.

### 2.6 Seed Initial Products (Optional — One Time)
From your local machine with production `MONGODB_URI` and `DATABASE_URL` in `.env`:
```bash
node scripts/seed-database.js
```

---

## 3. Step-by-Step: Deploy Backend Microservices on Render

> ### CRITICAL Monorepo Build Rule for Render
> Each service depends on local workspace packages via:
> - `"@naveen/shared-utils": "file:../../packages/shared-utils"`
> - `"@naveen/shared-validation": "file:../../packages/shared-validation"`
>
> **DO NOT set Render's `Root Directory` to `services/<service-name>`** (contrary to the older `docs/deployment.md`). If you do, `npm install` fails because `../../packages` is outside the build root!
>
> **Always leave `Root Directory` BLANK (repository root)** and use the exact Build & Start commands below.

### 3.1 Create the 5 Web Services

For each row below:
1. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Web Service**.
2. Connect your GitHub repository and select your production branch (e.g., `main`).
3. Set **Runtime:** `Node` | **Root Directory:** *(leave blank)* | **Health Check Path:** `/health`.
4. Paste the exact **Build Command** and **Start Command**:

| Render Service Name | Build Command | Start Command |
|---|---|---|
| `naveen-user-service` | `npm --prefix packages/shared-utils install && npm --prefix packages/shared-validation install && npm --prefix services/user-service install` | `node services/user-service/src/server.js` |
| `naveen-product-service` | `npm --prefix packages/shared-utils install && npm --prefix packages/shared-validation install && npm --prefix services/product-service install` | `node services/product-service/src/server.js` |
| `naveen-order-service` | `npm --prefix packages/shared-utils install && npm --prefix packages/shared-validation install && npm --prefix services/order-service install` | `node services/order-service/src/server.js` |
| `naveen-payment-service` | `npm --prefix packages/shared-utils install && npm --prefix packages/shared-validation install && npm --prefix services/payment-service install` | `node services/payment-service/src/server.js` |
| `naveen-admin-service` | `npm --prefix packages/shared-utils install && npm --prefix packages/shared-validation install && npm --prefix services/admin-service install` | `node services/admin-service/src/server.js` |

*(Optional optimization: choose the **Singapore** region on Render to minimize latency to Mumbai databases and Indian users. Starter instances stay always-on; Free instances sleep after 15 min of inactivity and take ~45–60s to wake up.)*

### 3.2 Environment Variables for Each Render Service

> **Important:** The backend reads **`CORS_ORIGIN`** (comma-separated URLs, **no trailing slashes**), **NOT** `FRONTEND_URL`.

Set these **common variables** on **all 5** services:
```env
NODE_ENV=production
LOG_LEVEL=info
JWT_SECRET=<your-exact-same-96-char-hex-secret>
CORS_ORIGIN=https://your-app.vercel.app
```
*(Do **not** manually set `PORT` on Render — Render assigns it automatically and your services already read `process.env.PORT`.)*

Now add these **service-specific variables**:

#### 1. `naveen-user-service`
```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/naveen_ecommerce?retryWrites=true&w=majority
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>
BYPASS_AUTH=false
```

#### 2. `naveen-product-service`
```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/naveen_ecommerce?retryWrites=true&w=majority
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
REDIS_URL=
```

#### 3. `naveen-order-service`
```env
DATABASE_URL=postgresql://postgres.<project_ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
PRODUCT_SERVICE_URL=https://naveen-product-service.onrender.com
```

#### 4. `naveen-payment-service`
```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/naveen_ecommerce?retryWrites=true&w=majority
ORDER_SERVICE_URL=https://naveen-order-service.onrender.com
```

#### 5. `naveen-admin-service`
```env
USER_SERVICE_URL=https://naveen-user-service.onrender.com
PRODUCT_SERVICE_URL=https://naveen-product-service.onrender.com
ORDER_SERVICE_URL=https://naveen-order-service.onrender.com
PAYMENT_SERVICE_URL=https://naveen-payment-service.onrender.com
```

### 3.3 Deploy Order & Health Verification
1. Deploy `user-service`, `product-service`, `order-service`, and `payment-service` first.
2. Copy each live `https://*.onrender.com` URL and fill in `PRODUCT_SERVICE_URL`, `ORDER_SERVICE_URL`, `USER_SERVICE_URL`, and `PAYMENT_SERVICE_URL` on `order-service`, `payment-service`, and `admin-service`.
3. Trigger a redeploy on services whose env vars were updated.
4. Open each URL + `/health` in a browser and verify HTTP `200`:
   - `https://naveen-user-service.onrender.com/health`
   - `https://naveen-product-service.onrender.com/health`
   - `https://naveen-order-service.onrender.com/health`
   - `https://naveen-payment-service.onrender.com/health`
   - `https://naveen-admin-service.onrender.com/health`

*(Confirm in Render logs that MongoDB and Supabase PostgreSQL connected with **zero** `ENOTFOUND` or fallback warnings — in `NODE_ENV=production`, services fail startup instead of falling back to in-memory stores.)*

---

## 4. Step-by-Step: Deploy Frontend on Vercel

1. **Fix the TypeScript build error first** (see [Code Change #1](#change-1-p0--fix-typescript-build-error-for-vercel) below), commit, and push to GitHub.
2. Go to [Vercel Dashboard](https://vercel.com/) → **Add New…** → **Project**.
3. Import your GitHub repository.
4. Configure Project Settings:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./` *(leave default)*
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build` *(runs `next build --webpack` from `package.json`)*
5. Under **Environment Variables**, add (for **Production**, and Preview if desired):

```env
# Public app URL (no trailing slash)
NEXT_PUBLIC_APP_URL=https://www.yourdomain.com

# Live Render Microservice URLs (NO trailing slashes!)
NEXT_PUBLIC_USER_SERVICE_URL=https://naveen-user-service.onrender.com
NEXT_PUBLIC_PRODUCT_SERVICE_URL=https://naveen-product-service.onrender.com
NEXT_PUBLIC_ORDER_SERVICE_URL=https://naveen-order-service.onrender.com
NEXT_PUBLIC_PAYMENT_SERVICE_URL=https://naveen-payment-service.onrender.com
NEXT_PUBLIC_ADMIN_SERVICE_URL=https://naveen-admin-service.onrender.com

# Supabase Google OAuth (public browser keys)
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>

# Cloudinary (server-only for /api/media/* and /api/admin/upload)
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
```

6. Click **Deploy**.
7. *(Optional)* Add your custom domain in **Vercel → Settings → Domains** and configure the DNS `A` / `CNAME` records shown by Vercel.

> **Important:** All `NEXT_PUBLIC_*` variables are baked into the client bundle **at build time**. Whenever you add or edit any `NEXT_PUBLIC_*` URL or Supabase key in Vercel, you **must trigger a Redeploy** for it to take effect.

---

## 5. Connect Frontend, Backend & Supabase Google OAuth

Complete these 3 wiring steps after both Vercel and Render are live:

### Step A — Update `CORS_ORIGIN` on All 5 Render Services
Set `CORS_ORIGIN` to **every exact frontend origin** (comma-separated, **no trailing slash**):
```env
CORS_ORIGIN=https://www.yourdomain.com,https://yourdomain.com,https://your-app.vercel.app
```
Save and redeploy all 5 Render services so browser requests from Vercel pass CORS preflight checks.

### Step B — Update Supabase URL Configuration (for Google OAuth)
Go to **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://www.yourdomain.com`
- **Redirect URLs:** add all of these:
  ```text
  https://www.yourdomain.com/auth/callback
  https://yourdomain.com/auth/callback
  https://your-app.vercel.app/auth/callback
  http://localhost:3000/auth/callback
  ```
Click **Save**.

### Step C — Verify Google Cloud Console Authorized Origins
In **Google Cloud Console → Credentials → your OAuth 2.0 Web Client**:
- **Authorized JavaScript origins:**
  ```text
  https://www.yourdomain.com
  https://<your-project-ref>.supabase.co
  ```
- **Authorized redirect URIs:**
  ```text
  https://<your-project-ref>.supabase.co/auth/v1/callback
  ```

---

## 6. Required Code Changes Before Production

Good news: [src/lib/api.ts](./src/lib/api.ts) and [src/lib/supabase.ts](./src/lib/supabase.ts) **already read production URLs from `NEXT_PUBLIC_*`**, and `POST /api/v1/auth/google` in [auth.service.js](./services/user-service/src/business/auth.service.js) **already signs tokens with the shared `JWT_SECRET`**.

However, you **must** make the following code changes before launching in `NODE_ENV=production`:

---

### Change 1 (P0) — Fix TypeScript Build Error for Vercel
- **File:** [src/app/admin/products/add/page.tsx](./src/app/admin/products/add/page.tsx#L110-L124)
- **Why:** `npx tsc --noEmit` currently fails because `newProduct` is missing the required `status` field. **Vercel's production build will fail** until this is added.
- **Fix:** Add `status: "Active"` to `newProduct`:
```ts
const newProduct = {
  id: "p" + Date.now(),
  name: formData.name,
  category: formData.category || "Sarees",
  price: Number(formData.price),
  mrp: formData.mrp ? Number(formData.mrp) : undefined,
  description: formData.description || undefined,
  stock: 10,
  status: "Active",
  image: images[0] || "/hero.jpg",
  images: images.length > 0 ? images : [images[0] || "/hero.jpg"],
  fabric: formData.fabric || undefined,
};
```

---

### Change 2 (P0) — Replace Hardcoded Admin Login with Real Backend JWT
- **Files:** [src/app/admin/login/page.tsx](./src/app/admin/login/page.tsx#L40-L58), [src/app/admin/AdminAuthGuard.tsx](./src/app/admin/AdminAuthGuard.tsx#L8-L48)
- **Why:** Admin login currently checks a hardcoded password (`"admin12345"`) in browser JavaScript and never requests a JWT from `user-service`. In `NODE_ENV=production`, `admin-service` rejects requests without a valid admin Bearer JWT (`401 Unauthorized`), so **the entire admin dashboard stops working**.
- **Fix:**
  1. Add a real backend admin login endpoint on `user-service` (e.g., `POST /api/v1/auth/admin/login` checking hashed password from MongoDB/env with `bcrypt` or signing in via Google OAuth and checking `user.role === 'admin' || user.role === 'superadmin'`).
  2. Return a signed JWT using `env.JWT_SECRET` with `{ id, email, role: 'admin' }`.
  3. Store that token in `localStorage.setItem('naveen_token', token)` (or an `HttpOnly; Secure; SameSite` cookie) so [src/lib/api.ts](./src/lib/api.ts#L14-L18) automatically sends `Authorization: Bearer <token>` to `admin-service`.
  4. Remove the hardcoded email & password from `src/app/admin/login/page.tsx` and `src/app/admin/AdminAuthGuard.tsx`.

---

### Change 3 (P0) — Add Internal Service Auth to `payment-service` → `order-service`
- **File:** [services/payment-service/src/business/payment.service.js](./services/payment-service/src/business/payment.service.js#L131-L143)
- **Why:** `PATCH /api/v1/orders/:id/payment` requires `authenticate` + `authorize('admin', 'superadmin')`. Currently `notifyOrderService()` sends **no `Authorization` header**, so in `NODE_ENV=production` it fails with `401 Unauthorized` and orders stay stuck in `awaiting_payment`.
- **Fix:** Match the internal JWT pattern already used in [admin.service.js](./services/admin-service/src/business/admin.service.js#L9-L18):
```js
const jwt = require('jsonwebtoken');

async notifyOrderService(orderId, paymentStatus) {
  if (!env.ORDER_SERVICE_URL) return;

  const serviceToken = jwt.sign(
    { id: 'payment_internal_service', role: 'admin', service: 'payment-service' },
    env.JWT_SECRET,
    { expiresIn: '5m' }
  );

  try {
    const res = await fetch(`${env.ORDER_SERVICE_URL}/api/v1/orders/${orderId}/payment`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serviceToken}`
      },
      body: JSON.stringify({ paymentStatus })
    });
    if (!res.ok) {
      logger.warn({ status: res.status, orderId }, 'Order service rejected payment status update');
    }
  } catch (err) {
    logger.warn({ err: err.message, orderId }, 'Could not notify order service of payment change');
  }
}
```

---

### Change 4 (P0) — Add Internal Service Auth to `order-service` → `product-service`
- **File:** [services/order-service/src/business/order.service.js](./services/order-service/src/business/order.service.js#L81-L98)
- **Why:** `adjustProductStock()` calls `PATCH /api/v1/products/:id/stock` without an `Authorization` header, even though that route requires `admin`/`superadmin`. Stock won't decrement on checkout (or restore on cancel) in production.
- **Fix:** Attach a short-lived internal JWT signed with `env.JWT_SECRET`:
```js
const jwt = require('jsonwebtoken');

async adjustProductStock(items, multiplier) {
  if (!env.PRODUCT_SERVICE_URL) return;

  const serviceToken = jwt.sign(
    { id: 'order_internal_service', role: 'admin', service: 'order-service' },
    env.JWT_SECRET,
    { expiresIn: '5m' }
  );

  for (const item of items) {
    try {
      const res = await fetch(`${env.PRODUCT_SERVICE_URL}/api/v1/products/${item.product_id}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serviceToken}`
        },
        body: JSON.stringify({
          variantId: item.variant_id,
          quantityChange: item.quantity * multiplier
        })
      });
      if (!res.ok) {
        logger.warn({ status: res.status, productId: item.product_id }, 'Stock adjustment rejected by product-service');
      }
    } catch (err) {
      logger.warn({ err: err.message, productId: item.product_id }, 'Could not notify product-service of stock adjustment');
    }
  }
}
```

---

### Change 5 (P0) — Protect the Admin Image Upload Route
- **File:** [src/app/api/admin/upload/route.ts](./src/app/api/admin/upload/route.ts)
- **Why:** Currently completely unauthenticated — anyone can upload arbitrary files to your Cloudinary account.
- **Fix:**
  1. Verify the incoming `Authorization: Bearer <token>` JWT (using `JWT_SECRET` set on Vercel as a server-only env var, or forwarding validation to `user-service` `/api/v1/auth/me`) and require `role === 'admin' || role === 'superadmin'`.
  2. Validate MIME type (`image/jpeg`, `image/png`, `image/webp`, `image/avif`) and file size (e.g., max `10 MB`).
  3. Restrict `folder` to an allowlist (e.g., `ecommerce/sarees`, `ecommerce/lehenga`, `ecommerce/suits`, `ecommerce/wedding`).

---

### Change 6 (P1) — Verify Product Prices Server-Side in `order-service`
- **File:** [services/order-service/src/business/order.service.js](./services/order-service/src/business/order.service.js#L25)
- **Why:** `createOrder()` currently reads `item.price` directly from the client request body. A tampered request could submit `price: 1`.
- **Fix:** Fetch each product from `${env.PRODUCT_SERVICE_URL}/api/v1/products/${item.productId}` inside `createOrder()` and compute `subtotal`, `shippingFee`, and `totalAmount` strictly from database prices.

---

### Change 7 (P1) — Fail Fast if `JWT_SECRET` Is Missing in Production & Fix Local `.env` Path
- **Files:** `services/*/src/config/env.js` (all 5 services)
- **Fixes:**
  1. Throw an error at startup if `NODE_ENV === 'production'` and `!process.env.JWT_SECRET` (remove the silent `'dev_secret_key_naveen_ecommerce_2026'` fallback in production).
  2. For local dev, fix line 3 from `path.resolve(__dirname, '../../../.env')` to `path.resolve(__dirname, '../../../../.env')` (4 levels up reaches the repo root `.env`; Render reads dashboard env vars directly so production isn't affected).

---

### Change 8 (P1) — Legacy OTP Route Token Mismatch (If You Ever Re-Enable OTP)
- **File:** [services/user-service/src/business/auth.service.js](./services/user-service/src/business/auth.service.js#L248)
- **Note:** Google Auth (`/api/v1/auth/google`) is **already fixed** and mints a shared `JWT_SECRET` token. If you ever use `/api/v1/auth/otp/verify` in production, change line 248 to always return `this.generateAppToken(user)` instead of Supabase's `data.session.access_token`.

---

### Change 9 (P1) — Clean Up Remaining Dev Fallbacks & Lockfiles
- **Lockfile cleanup:** Run `npm --prefix services/payment-service install` and commit the updated `services/payment-service/package-lock.json` so `razorpay` is completely pruned from the lockfile before Render builds.
- **DNS override:** `services/*/src/config/db.js` and `services/order-service/src/data/db.js` call `dns.setServers(['8.8.8.8', '1.1.1.1'])`. Remove or env-gate this if your host restricts outbound DNS overrides.
- **Mongoose `autoIndex`:** Consider setting `autoIndex: env.NODE_ENV !== 'production'` once indexes exist on large collections.
- **Frontend `localStorage` fallbacks:** Review [src/context/AdminContext.tsx](./src/context/AdminContext.tsx) and [src/app/checkout/page.tsx](./src/app/checkout/page.tsx) so production views display clear API errors instead of mixing stale `localStorage` demo orders (`admin_orders`, `user_orders`).
- **Store contact number:** `+91 80057 19979` / `918005719979` is hardcoded in `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/components/WhatsAppButton.tsx`, and `src/app/checkout/page.tsx` — update if your business phone changes.
- **Redis cache:** [services/product-service/src/config/redis.js](./services/product-service/src/config/redis.js) always uses an in-memory cache even if `REDIS_URL` is set. Leave `REDIS_URL` empty on single-instance Render deployments (or implement `ioredis` if scaling to multiple instances).

---

## 7. Production Hardening & Launch Extras

- **Online Payment Gateway (Future):** Razorpay has been removed; checkout currently tracks `cod` and `online` records in `payment-service` without charging cards/UPI. When ready to accept live online payments again, integrate your chosen gateway (Razorpay, Cashfree, PhonePe, or Stripe) with server-side session creation + HMAC webhook verification.
- **Rate Limiting:** Add `express-rate-limit` on public write endpoints (`/api/v1/auth/google`, `/api/v1/orders`, `/api/v1/payments/*`).
- **Avoid Free-Tier Sleep:** Render Free instances sleep after 15 minutes (~45–60s cold start). Upgrade at least `user`, `product`, `order`, and `payment` services to **Starter** (always-on) for real customers.
- **Legal & Compliance Pages:** Add `/privacy-policy`, `/terms`, `/shipping-policy`, `/refund-policy`, and complete business details on `/contact` (required by payment gateways and Google OAuth consent screen verification!).
- **Monitoring & Backups:** Set up UptimeRobot / Better Stack on all 5 `/health` URLs + your Vercel site; add Sentry for error tracking; enable automated backups on MongoDB Atlas & Supabase PostgreSQL.
- **SEO:** Add `robots.txt`, `sitemap.xml`, OpenGraph metadata, and register with Google Search Console.

---

## 8. Post-Deployment Smoke Test Checklist

- [ ] All 5 Render `/health` endpoints return HTTP `200` with no DB fallback warnings in Render logs
- [ ] Vercel site loads over HTTPS with custom domain and zero console/CORS errors
- [ ] Clicking **Continue with Google** on `/login` redirects to Google → `/auth/callback` → saves phone & user profile → redirects to `/profile`
- [ ] Returning Google user who leaves phone blank signs right in (or gets prompted once on `/auth/callback` if missing phone)
- [ ] Refreshing `/profile` stays logged in and `localStorage.naveen_token` works across backend calls
- [ ] Product catalog, category filters, wedding subcategories, and Cloudinary images load quickly
- [ ] Placing a **COD order** saves to Supabase PostgreSQL and decrements product stock in MongoDB
- [ ] Admin logs in with real backend credentials, fetches live dashboard/orders/customers/products, uploads an image, and updates order status
- [ ] Unauthenticated `POST /api/admin/upload` returns `401`
- [ ] Customer cannot view another user's order or access `/api/v1/admin/*` (`401`/`403`)

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Render build fails: `Cannot find module '@naveen/shared-utils'` | Render `Root Directory` was set to `services/<name>` | Leave `Root Directory` **blank** and use the `npm --prefix` commands in [Section 3.1](#31-create-the-5-web-services) |
| Vercel build fails on `src/app/admin/products/add/page.tsx` | Missing `status` property on `newProduct` | Apply [Change 1](#change-1-p0--fix-typescript-build-error-for-vercel) |
| Browser shows CORS error calling Render | `CORS_ORIGIN` missing, misspelled as `FRONTEND_URL`, or has trailing slash | Set `CORS_ORIGIN=https://www.yourdomain.com,https://yourdomain.com` on all 5 Render services and redeploy |
| Google Sign-In redirects to `localhost:3000` or fails with `redirect_uri_mismatch` | Production callback URL missing in Supabase or Google Cloud Console | Add `https://www.yourdomain.com/auth/callback` in Supabase Redirect URLs and `https://<project-ref>.supabase.co/auth/v1/callback` in Google Cloud Console |
| Frontend still calls `http://localhost:5001` in production | `NEXT_PUBLIC_*` env vars missing at build time | Set all `NEXT_PUBLIC_*_SERVICE_URL` in Vercel and **Redeploy** |
| All API calls return `401 Unauthorized` | `JWT_SECRET` differs between Render services | Copy the exact same `JWT_SECRET` to all 5 Render services and redeploy |
| Admin dashboard shows `401` on all requests | Admin login still uses client-only hardcoded check | Apply [Change 2](#change-2-p0--replace-hardcoded-admin-login-with-real-backend-jwt) |
| Stock doesn't decrease / payment status stays `awaiting_payment` | Missing internal service JWT header | Apply [Changes 3 & 4](#change-3-p0--add-internal-service-auth-to-payment-service--order-service) |
| First request takes ~45–60s | Render Free tier cold start | Upgrade to Render Starter (always-on) |
| MongoDB `ENOTFOUND` or Supabase `tenant/user not found` | Paused/deleted cluster, wrong URI, or blocked IP | Verify active cluster URIs, check Atlas Network Access, use Supabase pooler port `6543` |
