# MongoDB Atlas 24-Hour Health Check

## 1. Architecture Analysis & Scheduling Decision

- **Shared Atlas cluster:** `user-service` (`naveen_users`), `product-service` (`naveen_products`), and `payment-service` (`naveen_payments`) share the same MongoDB Atlas cluster (`MONGODB_URI`). Pinging **`product-service`** once every 24 hours exercises the cluster with a single lightweight read — pinging all three services would create unnecessary duplicate reads.
- **Why GitHub Actions instead of internal `node-cron`:**
  1. Render Free Tier services sleep after 15 minutes of inactivity, so an internal Node.js timer (`setInterval` / `node-cron`) stops executing while the service sleeps.
  2. Running an internal timer inside a horizontally scaled service causes duplicate executions across replicas.
  3. GitHub Actions runs externally, free of charge, **once every 24 hours** (`cron: '0 3 * * *'`), with a `concurrency` group (`mongodb-health-check`) guaranteeing no overlapping duplicate runs.
- **Zero new dependencies:** Reuses Express, Mongoose's existing connection pool, Node's built-in `crypto.timingSafeEqual`, and `@naveen/shared-utils` Pino logging.

---

## 2. How `GET /health/db` Works

Implemented in [services/product-service/src/api/routes/health.routes.js](../services/product-service/src/api/routes/health.routes.js):

1. **Fail-closed secret verification:**
   - Reads `HEALTH_CHECK_TOKEN` from environment variables.
   - If unset, returns **`503`** (never leaves the endpoint open).
   - Accepts `x-health-token: <token>` or `Authorization: Bearer <token>`, compared with `crypto.timingSafeEqual`.
   - Missing/invalid tokens return **`401`** immediately without querying MongoDB.
2. **In-flight deduplication:**
   - Concurrent calls reaching the same instance share a single in-flight promise so only one DB read executes.
3. **Minimal read-only query reusing the existing pool:**
   - Checks `isConnected()` (`mongoose.connection.readyState === 1`); never creates a new connection.
   - Executes `Product.findOne({}, { _id: 1 }).lean().maxTimeMS(timeoutMs).exec()` — reads **at most 1 document**, projecting **only `_id`**, with **zero writes** and **no Mongoose hydration**.
4. **Timeout, retries, and structured logging:**
   - Per-attempt timeout (`DB_HEALTH_TIMEOUT_MS`, default `5000` ms).
   - Bounded retries (`DB_HEALTH_MAX_RETRIES`, default `1`, capped at `3`) with a `300` ms backoff only while the connection is active.
   - Logs structured `info` on success and `warn`/`error` on failure via Pino, without logging credentials or raw connection strings.
5. **Status codes & safe responses:**
   - **`200 OK`**:
     ```json
     {
       "status": "healthy",
       "service": "product-service",
       "database": "connected",
       "documentFound": true,
       "durationMs": 14,
       "attempts": 1,
       "timestamp": "2026-12-30T03:00:12.345Z"
     }
     ```
   - **`503 Service Unavailable`**:
     ```json
     {
       "status": "unhealthy",
       "service": "product-service",
       "database": "unavailable",
       "reason": "Database query timed out",
       "durationMs": 5004,
       "attempts": 2,
       "timestamp": "2026-12-30T03:00:17.349Z"
     }
     ```

---

## 3. Configuration Steps

### Step 1 — Generate a Secret Token
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Step 2 — Set Environment Variables on Render (`product-service`)
| Variable | Required | Default | Description |
|---|---|---|---|
| `HEALTH_CHECK_TOKEN` | Yes | `""` (fails closed) | Strong random secret matching GitHub Actions |
| `DB_HEALTH_TIMEOUT_MS` | No | `5000` | Timeout per DB read attempt (ms) |
| `DB_HEALTH_MAX_RETRIES` | No | `1` | Retry count on transient errors (0–3) |

### Step 3 — Add Repository Secrets on GitHub
Go to **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Value |
|---|---|
| `PRODUCT_HEALTH_DB_URL` | `https://<your-product-service>.onrender.com` *(or full URL ending in `/health/db`)* |
| `HEALTH_CHECK_TOKEN` | Exact same token configured on Render `product-service` |

### Step 4 — Ensure the Workflow Is on the Default Branch
GitHub Actions `schedule` triggers only run from the repository's **default branch** (`main` or `master`). Confirm [.github/workflows/mongodb-health-check.yml](../.github/workflows/mongodb-health-check.yml) is present on your default branch.

*(Note: GitHub may automatically pause scheduled workflows on public repositories after 60 days of zero repo commits; you can re-enable them with one click in the Actions tab.)*

---

## 4. Manual Testing

### Run Automated Tests Locally
```bash
node services/product-service/tests/health-db.test.js
```

### Trigger via `curl` (Local or Production)
```bash
curl -i -H "x-health-token: <YOUR_HEALTH_CHECK_TOKEN>" \
  https://<your-product-service>.onrender.com/health/db
```

### Trigger via GitHub Actions UI
Open **GitHub → Actions → MongoDB Atlas 24h Health Check → Run workflow**.

---

## 5. Estimated Resource Overhead (per day)

| Resource | Usage |
|---|---|
| Database operations | **1** read-only `findOne({}, { _id: 1 })` / 24h (**0** writes) |
| MongoDB payload | ~30–80 bytes (a single ObjectId) |
| Render CPU / memory | Negligible (< 1 ms query execution, reuses existing Mongoose pool) |
| GitHub Actions minutes | ~10–60s/day (~5–30 min/month; well within GitHub Free's 2,000 min/month) |

---

## 6. Important Limitation — MongoDB Atlas Auto-Pause

> **A successful daily health check reduces the likelihood of inactivity pauses, but it does NOT guarantee MongoDB Atlas will never pause your free-tier (M0) cluster.**

MongoDB Atlas may still pause or throttle an M0 cluster based on Atlas's own internal inactivity definitions, policy changes, maintenance windows, or cluster quota limits (for example, Atlas can change whether minimal read-only queries count as active usage). Monitor Atlas email alerts and periodically verify cluster status in the Atlas Dashboard. For guaranteed uptime with no auto-pause, upgrade to a dedicated/paid Atlas tier (e.g., M10+ or Flex as appropriate).
