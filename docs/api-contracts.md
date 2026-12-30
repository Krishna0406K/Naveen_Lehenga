# Shared API Contracts & Endpoint Specifications

**Project:** Naveen Lehenga, Suit and Sarees (E-Commerce Platform)  
**Version:** 1.0.0  
**Phase:** Phase 2 Deliverable  

---

## 1. Global Standards & Conventions

### 1.1 Base URL & Content Negotiation
- **API Version:** `/api/v1`
- **Content-Type:** `application/json` (or `multipart/form-data` for file uploads)
- **Authentication:** `Authorization: Bearer <JWT_TOKEN>`
- **Correlation ID Header:** `X-Request-Id: <UUIDv4>` (auto-generated if missing)

### 1.2 Unified Response Envelopes

#### Success Response
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 48,
    "totalPages": 4
  },
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

#### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request payload failed validation.",
    "details": [
      {
        "field": "phone",
        "message": "Phone number must be a valid 10-digit number"
      }
    ]
  },
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

#### Standard Error Codes
| HTTP Status | Error Code | Description |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Request failed Zod schema validation |
| `401` | `UNAUTHORIZED` | Missing or invalid authentication token |
| `403` | `FORBIDDEN` | Authenticated user lacks required role (e.g. not admin) |
| `404` | `NOT_FOUND` | Requested entity not found |
| `409` | `CONFLICT` | Resource conflict (e.g. duplicate SKU or phone number) |
| `429` | `RATE_LIMIT_EXCEEDED` | Request rate limit exceeded |
| `500` | `INTERNAL_SERVER_ERROR` | Uncaught server exception |
| `502` | `BAD_GATEWAY` | External API failure (Cloudinary, Supabase, Payment Gateway) |

---

## 2. User Service Endpoints (`port: 5001`)

### 2.1 Send Phone OTP
- **Endpoint:** `POST /api/v1/auth/send-otp`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "phone": "+919876543210"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "message": "OTP sent successfully",
      "phone": "+919876543210",
      "expiresInSeconds": 300
    },
    "requestId": "..."
  }
  ```

### 2.2 Verify Phone OTP & Log In
- **Endpoint:** `POST /api/v1/auth/verify-otp`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "phone": "+919876543210",
    "otp": "1234",
    "name": "Priya Singh"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": "6709a34bc421...",
        "phone": "+919876543210",
        "name": "Priya Singh",
        "role": "customer"
      }
    },
    "requestId": "..."
  }
  ```

### 2.3 Get Current User Profile
- **Endpoint:** `GET /api/v1/users/profile`
- **Auth:** Required (`customer` or `admin`)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "id": "6709a34bc421...",
      "name": "Priya Singh",
      "phone": "+919876543210",
      "email": "priya@example.com",
      "role": "customer",
      "addresses": [
        {
          "isDefault": true,
          "addressLine1": "123 Mall Road",
          "apartment": "Flat 4B",
          "city": "Patiala",
          "state": "Punjab",
          "pinCode": "147001"
        }
      ]
    },
    "requestId": "..."
  }
  ```

### 2.4 Update Profile & Address
- **Endpoint:** `PUT /api/v1/users/profile`
- **Auth:** Required (`customer` or `admin`)
- **Request Body:**
  ```json
  {
    "name": "Priya Singh",
    "email": "priya.singh@example.com",
    "address": "123 Mall Road, Flat 4B, Patiala, Punjab - 147001"
  }
  ```
- **Response (`200 OK`):** Updated user object.

---

## 3. Product Service Endpoints (`port: 5002`)

### 3.1 List Products (Catalog Search, Filter, Sort, Pagination)
- **Endpoint:** `GET /api/v1/products`
- **Auth:** Public
- **Query Parameters:**
  - `category`: `Sarees` | `Suits` | `Lehenga` | `Kurtis` | `Dupattas` | `Fulkaris` | `Bride Lehenga` | `Groom Sherwani`
  - `page`: Integer (default: `1`)
  - `limit`: Integer (default: `12`, max: `48`)
  - `sort`: `featured` | `price_asc` | `price_desc` | `name_asc` | `newest`
  - `search`: Search query string
  - `minPrice`, `maxPrice`: Numeric range
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6709c00...",
        "sku": "SAR-BAN-001",
        "name": "Imperial Royal Banarasi Saree",
        "slug": "imperial-royal-banarasi-saree",
        "category": "Sarees",
        "price": 4999,
        "mrp": 7999,
        "hasBlouseOption": true,
        "sizeType": "blouse",
        "images": [
          {
            "publicId": "ecommerce/sarees/sample_saree_1",
            "url": "https://res.cloudinary.com/...",
            "isPrimary": true
          }
        ],
        "status": "In Stock",
        "stock": 12
      }
    ],
    "meta": {
      "page": 1,
      "limit": 12,
      "total": 36,
      "totalPages": 3
    },
    "requestId": "..."
  }
  ```

### 3.2 Get Single Product Details
- **Endpoint:** `GET /api/v1/products/:id` (where `:id` is Product ID or Slug)
- **Auth:** Public
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "id": "6709c00...",
      "sku": "SAR-BAN-001",
      "name": "Imperial Royal Banarasi Saree",
      "category": "Sarees",
      "price": 4999,
      "mrp": 7999,
      "fabric": "Pure Katan Silk",
      "hasBlouseOption": true,
      "sizeType": "blouse",
      "variants": [
        { "size": "Unstitched Blouse", "inventory": 10 },
        { "size": "Custom Stitched Blouse", "inventory": 5 }
      ],
      "images": [ ... ],
      "description": "Exude elegance with this stunning saree...",
      "details": {
        "fabric": "Pure Katan Silk",
        "occasion": "Wedding, Reception",
        "care": "Dry Clean Only",
        "includes": "0.8m running blouse fabric included"
      },
      "status": "In Stock"
    },
    "requestId": "..."
  }
  ```

### 3.3 Create Product with Uploaded Images (Admin Only)
- **Endpoint:** `POST /api/v1/products`
- **Auth:** Required (`admin`)
- **Request Body (Multipart Form or JSON):**
  ```json
  {
    "name": "Royal Zardozi Bridal Lehenga",
    "category": "Bride Lehenga",
    "price": 45999,
    "mrp": 65999,
    "fabric": "Raw Silk & Velvet",
    "hasBlouseOption": true,
    "sizeType": "blouse",
    "variants": [
      { "size": "Unstitched Blouse", "inventory": 5 },
      { "size": "Custom Stitched Blouse", "inventory": 2 }
    ],
    "images": [
      {
        "publicId": "ecommerce/lehengas/bridal_01",
        "url": "https://res.cloudinary.com/...",
        "isPrimary": true
      }
    ],
    "description": "Masterpiece bridal ensemble with zardozi embroidery."
  }
  ```
- **Response (`201 Created`):** Newly created product document.

### 3.4 Upload Images to Cloudinary (Admin Only)
- **Endpoint:** `POST /api/v1/products/upload-images`
- **Auth:** Required (`admin`)
- **Content-Type:** `multipart/form-data`
- **Form Fields:**
  - `category`: `Sarees` | `Kurtis` | `Lehenga` | `Suits` | etc.
  - `images`: File buffer(s) (1 to 4 files, max 5MB each)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": [
      {
        "publicId": "ecommerce/sarees/p1234_main",
        "url": "https://res.cloudinary.com/...",
        "width": 800,
        "height": 1067,
        "format": "jpg",
        "isPrimary": true
      }
    ],
    "requestId": "..."
  }
  ```

### 3.5 Delete Product (Admin Only)
- **Endpoint:** `DELETE /api/v1/products/:id`
- **Auth:** Required (`admin`)
- **Actions:** Deletes product from MongoDB and schedules Cloudinary image asset cleanup.
- **Response (`200 OK`):** `{ "success": true, "data": { "deletedId": "..." } }`

---

## 4. Order Service Endpoints (`port: 5003`)

### 4.1 Create Order (Checkout)
- **Endpoint:** `POST /api/v1/orders`
- **Auth:** Optional / Customer Token
- **Request Body:**
  ```json
  {
    "customer": {
      "firstName": "Priya",
      "lastName": "Singh",
      "email": "priya@example.com",
      "phone": "+919876543210"
    },
    "shippingAddress": {
      "line1": "123 Mall Road",
      "apartment": "Flat 4B",
      "city": "Patiala",
      "state": "Punjab",
      "pinCode": "147001"
    },
    "items": [
      {
        "productId": "6709c00...",
        "size": "Unstitched Blouse",
        "quantity": 1
      }
    ],
    "paymentMethod": "UPI"
  }
  ```
- **Processing Logic:**
  1. Queries Product Service for current verified prices and stock availability.
  2. Calculates subtotal and determines shipping rate (Free if subtotal > ₹9,999, else ₹99).
  3. Begins database transaction in Supabase PostgreSQL: inserts `orders` record and related `order_items` snapshots.
  4. Deducts stock reservation in Product Service.
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "data": {
      "orderId": "a1b2c3d4-...",
      "orderNumber": "#ORD-1025",
      "subtotal": 4999,
      "shippingFee": 99,
      "totalAmount": 5098,
      "paymentMethod": "UPI",
      "paymentStatus": "UNPAID",
      "orderStatus": "PENDING",
      "createdAt": "2026-10-11T13:00:00Z"
    },
    "requestId": "..."
  }
  ```

### 4.2 List Authenticated User Orders
- **Endpoint:** `GET /api/v1/orders/my-orders`
- **Auth:** Required (`customer`)
- **Response (`200 OK`):** List of orders belonging to the authenticated customer.

### 4.3 Update Order Status (Admin Only)
- **Endpoint:** `PATCH /api/v1/orders/:id/status`
- **Auth:** Required (`admin`)
- **Request Body:**
  ```json
  {
    "orderStatus": "SHIPPED",
    "trackingNumber": "DTDC987654321"
  }
  ```
- **Response (`200 OK`):** Updated order record.

---

## 5. Payment Service Endpoints (`port: 5004`)

### 5.1 Initiate Payment
- **Endpoint:** `POST /api/v1/payments/initiate`
- **Auth:** Optional / Customer Token
- **Request Body:**
  ```json
  {
    "orderId": "a1b2c3d4-...",
    "idempotencyKey": "order_a1b2c3d4_pay_attempt_1"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "transactionId": "txn_987654321",
      "orderId": "a1b2c3d4-...",
      "amount": 5098,
      "currency": "INR",
      "provider": "Razorpay",
      "providerOrderId": "order_DBJ38472384",
      "keyId": "rzp_test_sampleKey123"
    },
    "requestId": "..."
  }
  ```

### 5.2 Verify Payment Signature
- **Endpoint:** `POST /api/v1/payments/verify`
- **Auth:** Optional / Customer Token
- **Request Body:**
  ```json
  {
    "transactionId": "txn_987654321",
    "orderId": "a1b2c3d4-...",
    "providerPaymentId": "pay_293849283",
    "providerOrderId": "order_DBJ38472384",
    "providerSignature": "9a8b7c6d5e4f3a..."
  }
  ```
- **Actions:**
  - Verifies HMAC SHA256 signature using payment secret.
  - Updates payment status to `SUCCESS` in MongoDB.
  - Notifies Order Service to update `payment_status` to `PAID` and `order_status` to `PROCESSING`.
- **Response (`200 OK`):** `{ "success": true, "data": { "verified": true, "status": "PAID" } }`

### 5.3 Payment Gateway Webhook Handler
- **Endpoint:** `POST /api/v1/payments/webhook`
- **Auth:** Webhook signature verification
- **Actions:** Idempotent processing of asynchronous gateway payment notifications.
- **Response (`200 OK`):** `{ "received": true }`

---

## 6. Admin Service BFF Gateway Endpoints (`port: 5005`)

### 6.1 Dashboard Metrics Aggregator
- **Endpoint:** `GET /api/v1/admin/dashboard`
- **Auth:** Required (`admin`)
- **Actions:** Coordinates concurrent lookups to Product Service (total & low stock counts) and Order Service (total orders, pending orders, lifetime revenue).
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "totalProducts": 42,
      "inStockProducts": 38,
      "outOfStockProducts": 4,
      "totalOrders": 128,
      "pendingOrders": 14,
      "lifetimeRevenue": 648500,
      "totalCustomers": 94,
      "recentOrders": [ ... ],
      "lowStockAlerts": [ ... ]
    },
    "requestId": "..."
  }
  ```

### 6.2 Sales Analytics & Category Breakdown
- **Endpoint:** `GET /api/v1/admin/sales`
- **Auth:** Required (`admin`)
- **Response (`200 OK`):** Aggregated daily, weekly, and category distribution percentages.
