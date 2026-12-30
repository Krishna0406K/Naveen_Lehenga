# Modular Backend Architecture & System Design

**Project:** Naveen Lehenga, Suit and Sarees (E-Commerce Platform)  
**Document:** System Architecture Specification  
**Version:** 1.0.0  
**Phase:** Phase 2 Deliverable  

---

## 1. Architectural Principles & System Overview

The backend architecture follows a **Modular Monorepo** pattern with **Independently Deployable Microservices**. Each service is autonomous, has a clearly delineated domain boundary, and owns its persistence model.

```
+-----------------------------------------------------------------------------------+
|                                 Next.js Frontend                                  |
|         (Client-side State: CartContext, AuthContext, UI Routing & Pages)         |
+-----------------------------------------+-----------------------------------------+
                                          |
                      HTTPS REST API (JSON) + Bearer JWT
                                          |
        +---------------------------------+---------------------------------+
        |                                 |                                 |
+-------v---------+               +-------v---------+               +-------v---------+
|  User Service   |               | Product Service |               |  Admin Service  |
|   (Port 5001)   |               |   (Port 5002)   |               |   (Port 5005)   |
|   MongoDB Atlas |               |  MongoDB Atlas  |               | (BFF Aggregator)|
|  Supabase Auth  |               | Cloudinary SDK  |               +--------+--------+
+-----------------+               +--------+--------+                        |
                                           | Internal HTTP Calls             |
                                           | (Service Tokens)                |
                                  +--------v--------+                        |
                                  |  Order Service  |<-----------------------+
                                  |   (Port 5003)   |
                                  | Supabase Postgres
                                  +--------+--------+
                                           |
                                  +--------v--------+
                                  | Payment Service |
                                  |   (Port 5004)   |
                                  |  MongoDB Atlas  |
                                  | Razorpay/Cashfree
                                  +-----------------+
```

### 1.1 Key Architectural Tenets
1. **Separation of Concerns:** 3-tier layering inside every service (Presentation/API layer, Business Logic layer, Data Access layer).
2. **Polyglot Persistence on Free-Tier Services:**
   - **MongoDB Atlas Free (M0):** Document models with dynamic, polymorphic variant schemas (User profiles, Products, Payments).
   - **Supabase PostgreSQL Free:** Relational model for Orders, Order Line Items, and financial transaction records requiring ACID guarantees.
3. **No Cross-Database Foreign Keys:** Services reference entities by string identifiers (`userId`, `productId`, `orderId`). Inter-service validation occurs over internal HTTP REST contracts with bounded timeouts.
4. **Idempotency & Safe Financials:** Server-side calculation of all order subtotals, taxes, and shipping rates. No client-submitted amounts are trusted.
5. **Standardized Responses & Observability:** Consistent JSON envelopes (`{ success, data, error, requestId }`) and structured JSON logs powered by Pino.

---

## 2. Three-Tier Service Layering Standard

Every backend service is structured with strict layer boundaries:

```
services/<service-name>/
├── src/
│   ├── api/                      # PRESENTATION / API LAYER
│   │   ├── controllers/          # HTTP request parsing, status codes, response formatting
│   │   ├── routes/               # Express route definitions
│   │   └── middleware/           # Auth validation, Zod request schema validation
│   ├── business/                 # BUSINESS LOGIC LAYER
│   │   └── <entity>.service.js   # Domain logic, workflow rules, calculations, orchestrations
│   ├── data/                     # DATA ACCESS LAYER
│   │   ├── models/               # Mongoose schemas or PostgreSQL SQL/Prisma models
│   │   └── repositories/         # Database query execution, projections, indexing
│   ├── config/                   # Environment loading & validation, service constants
│   ├── utils/                    # Service-specific helpers
│   ├── index.js                  # Express app initialization, server bootstrap & shutdown
│   └── index.test.js             # Integration and unit tests
├── package.json
└── .env.example
```

---

## 3. Database Architecture & Data Distribution

### 3.1 MongoDB Atlas Free (M0) — Document Storage
- **Cluster Specs:** 512 MB storage, shared RAM, replica set.
- **Collections:**
  1. `users` (User Service): Customer identity, profile, saved addresses, role (`customer` | `admin`).
  2. `products` (Product Service): Products, descriptions, prices, category, blouse/size metadata, Cloudinary image references, inventory.
  3. `payments` (Payment Service): Payment intents, transaction IDs, webhook receipts, idempotency logs.
- **Indexes:**
  - `users`: `{ phone: 1 }`, `{ email: 1 }`, `{ supabaseUid: 1 }`
  - `products`: `{ slug: 1 }`, `{ sku: 1 }`, `{ category: 1 }`, `{ status: 1 }`, `{ price: 1 }`, `{ name: "text", description: "text" }`
  - `payments`: `{ transactionId: 1 }`, `{ orderId: 1 }`, `{ idempotencyKey: 1 }`

### 3.2 Supabase PostgreSQL Free — Relational Storage
- **Cluster Specs:** 500 MB database, relational constraints, transactional DDL.
- **Tables:**
  1. `orders`: Order number (`#ORD-XXXX`), customer details snapshot, status (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`), financial summary.
  2. `order_items`: Line items captured at the moment of checkout (product name, image, SKU, selected size/blouse option, unit price, quantity).
- **Constraints & Indexes:**
  - `orders.order_number`: UNIQUE constraint.
  - Foreign key: `order_items.order_id REFERENCES orders(id) ON DELETE CASCADE`.
  - Indexes: `orders(user_id)`, `orders(created_at DESC)`, `orders(order_status)`.

---

## 4. Authentication, Authorization & Roles

```
[ Customer / Admin ]
         |
         | 1. Submit Phone Number
         v
[ User Service ] ---> 2. Supabase Auth (Send OTP)
         |
         | 3. Submit 4-digit OTP
         v
[ User Service ] ---> 4. Supabase Auth (Verify OTP & Issue JWT)
         |
         | 5. Query MongoDB for User Profile & Role ('customer' | 'admin')
         v
[ Return Auth Payload: { token, user: { id, phone, name, role } } ]
```

### 4.1 Development Bypass vs Production SMS
- **Production Mode:** Delegates OTP delivery to Supabase Auth integrated with SMS Gateway (Twilio / Fast2SMS).
- **Free Development / Test Mode:** When `NODE_ENV=development` or `BYPASS_AUTH=true`, a verified development test phone number accepts a fixed OTP (`1234`) without incurring external SMS costs.
- **Token Verification:** Downstream protected endpoints verify the Supabase JWT via public key or HMAC secret in the `authenticate` middleware, and confirm user roles via the `authorize('admin')` middleware.

---

## 5. Cloudinary Upload Pipeline (Admin-Controlled)

To prevent orphaned or unauthorized image storage, image uploads to Cloudinary occur **strictly through the backend via an authenticated admin workflow**:

```
[ Admin in Browser ]
         |
         | 1. Selects Category (e.g. Sarees) & attaches files (Max 4 images, <= 5MB each)
         v
[ Admin Service Gateway / Product Service ]
         |
         | 2. Validates Admin JWT & enforces Category Folder Allowlist
         v
[ Cloudinary API (Server SDK with API Secret) ]
         |
         | 3. Saves into: ecommerce/<category-folder>/
         | 4. Returns: { publicId, secureUrl, width, height, format }
         v
[ MongoDB Database ]
         |
         | 5. Persists complete Product Document with Cloudinary references
         v
[ Success Response with Clean Product Document ]
```

### 5.1 Category Allowlist & Folder Mapping
Image uploads are restricted to predefined Cloudinary folders:
- `Sarees` → `ecommerce/sarees/`
- `Kurtis` → `ecommerce/kurtas/`
- `Lehenga` & `Bride Lehenga` → `ecommerce/lehengas/`
- `Suits`, `Dupattas`, `Fulkaris`, `Groom Sherwani` → `ecommerce/accessories/`

Arbitrary folder paths provided by clients are rejected with HTTP 400.

---

## 6. Caching Strategy (Cache-Aside Pattern)

- **Target Entities:** High-traffic product catalog listings (`GET /api/v1/products`) and category listings.
- **Free-Tier Implementation:** In-memory LRU cache fallback (e.g. `lru-cache`) with an optional Redis connection if a free Redis instance (e.g. Upstash Free) is configured.
- **TTL:** 5 minutes (300 seconds) for catalog listings.
- **Cache Invalidation:** Any administrative mutation (`POST /products`, `PUT /products/:id`, `DELETE /products/:id`, stock deduction) immediately purges affected category cache keys.

---

## 7. Logging, Error Handling & Diagnostics

- **Logger:** Pino structured JSON logger (`packages/shared-utils/src/logger.js`).
- **Standardized Log Fields:**
  - `timestamp`: ISO-8601 string.
  - `level`: `debug`, `info`, `warn`, `error`.
  - `service`: Service identifier (e.g. `product-service`).
  - `requestId`: UUIDv4 attached by `request-id` middleware or forwarded from frontend header `X-Request-Id`.
  - `method`, `route`, `statusCode`, `durationMs`.
  - `error`: Error code, message, stack trace (in development only).
- **Security Redaction:** Headers `authorization`, `cookie`, `set-cookie`, `x-api-key`, and request body fields `password`, `otp`, `pin`, `cardNumber` are automatically redacted.
- **Centralized Error Handling:** Standard `AppError` class with standardized HTTP response envelope:
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Invalid request parameters",
      "details": [ ... ]
    },
    "requestId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
  }
  ```
