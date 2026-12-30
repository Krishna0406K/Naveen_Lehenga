# Deployment & Infrastructure Guide (Render Free Tier)

**Project:** Naveen Lehenga, Suit and Sarees (E-Commerce Platform)  
**Version:** 1.0.0  
**Phase:** Phase 2 Deliverable  

---

## 1. Free-Tier Service Topology

The backend services are designed for independent deployment on **Render's Free Tier**, connecting to free-tier cloud datastores.

```
+-------------------------------------------------------------------------------+
|                             Render Free Tier (Web Services)                   |
|                                                                               |
|  [ user-service ]     [ product-service ]     [ order-service ]              |
|  (Node.js / Express)  (Node.js / Express)     (Node.js / Express)            |
|                                                                               |
|  [ payment-service ]  [ admin-service ]                                      |
|  (Node.js / Express)  (Node.js / Express)                                    |
+------------------------------------+------------------------------------------+
                                     |
               +---------------------+---------------------+
               |                                           |
+--------------v---------------+           +---------------v--------------+
|   MongoDB Atlas Free (M0)    |           |    Supabase PostgreSQL Free  |
| 512 MB Storage, Shared RAM   |           | 500 MB Storage, Pooler Conn  |
| - users, products, payments  |           | - orders, order_items        |
+------------------------------+           +------------------------------+
```

---

## 2. Render Free Limitations & Cold-Start Strategy

### 2.1 Limitations to Plan For
1. **Inactivity Sleep:** Free web services spin down after **15 minutes of inactivity**.
2. **Cold-Start Delay:** Waking up a sleeping instance takes **~45 to 60 seconds**.
3. **Monthly Quota:** 750 free instance hours per calendar month per account.
4. **Ephemeral Filesystem:** Local disk storage is discarded on restart. *Local files cannot be relied on for logs or product uploads.*

### 2.2 Mitigation Strategy
* **Zero Heavy Dependencies at Startup:** Keep service boot lightweight (< 1.5s execution time without heavy asset parsing).
* **Lightweight Health Checks:** Fast `/health` and `/ready` endpoints responding in < 5ms without complex database queries.
* **Frontend Shimmer Skeletons:** The Next.js frontend uses client-side skeletons and retry loaders to gracefully inform customers during initial cold starts.
* **Stream Logs to STDOUT:** All logs are output directly to standard output in JSON format using Pino, allowing Render's log viewer to capture them without relying on the local filesystem.

---

## 3. Environment Variables Matrix

### 3.1 Global / Common Variables
| Variable | Description | Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Runtime environment | `production` / `development` |
| `PORT` | Listening HTTP port | `5001` (assigned by Render dynamically in prod) |
| `FRONTEND_URL` | Trusted CORS origin | `https://naveen-lehengas.vercel.app` |
| `SERVICE_SECRET` | Internal service-to-service HMAC secret | `f9c8d7...` |
| `LOG_LEVEL` | Logging verbosity | `info` in production, `debug` in dev |

### 3.2 Service-Specific Variables

#### User Service (`services/user-service`)
- `MONGODB_URI`: MongoDB connection string.
- `SUPABASE_URL`: Supabase project URL (`https://xyz.supabase.co`).
- `SUPABASE_ANON_KEY`: Supabase anonymous client key.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase admin service key (server-only).
- `BYPASS_AUTH`: `false` in production, `true` in local dev test mode.

#### Product Service (`services/product-service`)
- `MONGODB_URI`: MongoDB connection string.
- `CLOUDINARY_CLOUD_NAME`: Cloudinary cloud name.
- `CLOUDINARY_API_KEY`: Cloudinary API key.
- `CLOUDINARY_API_SECRET`: Cloudinary API secret (strictly server-side).

#### Order Service (`services/order-service`)
- `DATABASE_URL`: Supabase PostgreSQL Transaction Pooler connection string (`postgresql://postgres.xxx:xxx@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true`).
- `PRODUCT_SERVICE_URL`: Base URL for Product Service.
- `USER_SERVICE_URL`: Base URL for User Service.

#### Payment Service (`services/payment-service`)
- `MONGODB_URI`: MongoDB connection string.
- `RAZORPAY_KEY_ID`: Razorpay Test Key ID (`rzp_test_...`).
- `RAZORPAY_KEY_SECRET`: Razorpay Test Secret.
- `RAZORPAY_WEBHOOK_SECRET`: Webhook verification secret.
- `ORDER_SERVICE_URL`: Base URL for Order Service.

#### Admin Service (`services/admin-service`)
- `USER_SERVICE_URL`: Base URL for User Service.
- `PRODUCT_SERVICE_URL`: Base URL for Product Service.
- `ORDER_SERVICE_URL`: Base URL for Order Service.
- `PAYMENT_SERVICE_URL`: Base URL for Payment Service.
- `ADMIN_SECRET`: Dedicated fallback admin authorization token.

---

## 4. Step-by-Step Render Deployment Workflow

For each service in `services/`:

1. **Create Web Service:**
   - Log in to [Render Dashboard](https://dashboard.render.com).
   - Click **New +** → **Web Service**.
   - Connect the GitHub repository.
2. **Configure Service Details:**
   - **Root Directory:** `services/<service-name>` (e.g. `services/user-service`)
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
3. **Add Environment Variables:**
   - Add all required variables specified in the matrix above.
4. **Health Check Path:**
   - Set health check path to `/health`.
5. **Verify Live Deployment:**
   - Check the deployment build output in Render's web log console.
   - Verify that `/health` returns `{ "status": "UP", "service": "..." }`.
