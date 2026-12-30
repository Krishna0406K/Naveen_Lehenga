/**
 * Render Keep-Alive Script
 * Periodically pings the /health endpoint of each backend microservice to reduce
 * inactivity sleep on Render Free Tier (which sleeps after 15 minutes idle).
 *
 * Usage:
 *   Continuous loop (every 10 minutes by default):
 *     node scripts/keep-alive.js
 *
 *   Single ping pass (ideal for cron jobs, UptimeRobot alternatives, or GitHub Actions):
 *     node scripts/keep-alive.js --once
 *
 * Environment variables (optional — falls back to URLs in DEFAULT_SERVICES below):
 *   KEEP_ALIVE_URLS         Comma-separated list of full health URLs to override defaults
 *   USER_SERVICE_URL        Base URL for user-service
 *   PRODUCT_SERVICE_URL     Base URL for product-service
 *   ORDER_SERVICE_URL       Base URL for order-service
 *   PAYMENT_SERVICE_URL     Base URL for payment-service
 *   ADMIN_SERVICE_URL       Base URL for admin-service
 *   KEEP_ALIVE_INTERVAL_MS  Ping interval in ms (default: 600000 = 10 minutes)
 *   KEEP_ALIVE_TIMEOUT_MS   Per-request timeout in ms (default: 60000 = 60 seconds)
 */

const path = require('path');
try {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
} catch {
  // dotenv is optional; script works purely with process.env
}

const DEFAULT_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes (< Render's 15-min sleep window)
const DEFAULT_TIMEOUT_MS = 60 * 1000; // 60 seconds to allow cold-start wake-up

const intervalMs = Number(process.env.KEEP_ALIVE_INTERVAL_MS) || DEFAULT_INTERVAL_MS;
const timeoutMs = Number(process.env.KEEP_ALIVE_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
const runOnce = process.argv.includes('--once');

function toHealthUrl(baseUrl) {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/health') ? trimmed : `${trimmed}/health`;
}

function getTargets() {
  if (process.env.KEEP_ALIVE_URLS) {
    return process.env.KEEP_ALIVE_URLS
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url, idx) => ({ name: `service-${idx + 1}`, url: toHealthUrl(url) }));
  }

  // Replace these fallback URLs with your live Render service URLs if not using env vars
  const services = [
    { name: 'user-service', base: process.env.USER_SERVICE_URL || process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'https://naveen-user-service.onrender.com' },
    { name: 'product-service', base: process.env.PRODUCT_SERVICE_URL || process.env.NEXT_PUBLIC_PRODUCT_SERVICE_URL || 'https://naveen-product-service.onrender.com' },
    { name: 'order-service', base: process.env.ORDER_SERVICE_URL || process.env.NEXT_PUBLIC_ORDER_SERVICE_URL || 'https://naveen-order-service.onrender.com' },
    { name: 'payment-service', base: process.env.PAYMENT_SERVICE_URL || process.env.NEXT_PUBLIC_PAYMENT_SERVICE_URL || 'https://naveen-payment-service.onrender.com' },
    { name: 'admin-service', base: process.env.ADMIN_SERVICE_URL || process.env.NEXT_PUBLIC_ADMIN_SERVICE_URL || 'https://naveen-admin-service.onrender.com' },
  ];

  return services
    .filter((s) => s.base && !s.base.includes('localhost') && !s.base.includes('127.0.0.1'))
    .map((s) => ({ name: s.name, url: toHealthUrl(s.base) }));
}

async function pingService(target) {
  const startedAt = Date.now();
  try {
    const res = await fetch(target.url, {
      method: 'GET',
      headers: { 'User-Agent': 'naveen-keep-alive/1.0' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const elapsedMs = Date.now() - startedAt;
    const statusLabel = res.ok ? 'OK' : 'WARN';
    console.log(
      `[${new Date().toISOString()}] [${statusLabel}] ${target.name} (${target.url}) -> HTTP ${res.status} (${elapsedMs}ms)`
    );
    return res.ok;
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    const reason = err?.name === 'TimeoutError' ? `Timeout after ${timeoutMs}ms` : (err?.message || String(err));
    console.error(
      `[${new Date().toISOString()}] [ERR] ${target.name} (${target.url}) -> ${reason} (${elapsedMs}ms)`
    );
    return false;
  }
}

async function pingAll(targets) {
  if (targets.length === 0) {
    console.warn(
      'No remote Render URLs configured. Set KEEP_ALIVE_URLS or *_SERVICE_URL env vars (localhost URLs are skipped).'
    );
    return false;
  }

  console.log(`[${new Date().toISOString()}] Pinging ${targets.length} service(s)...`);
  const results = await Promise.all(targets.map(pingService));
  const okCount = results.filter(Boolean).length;
  console.log(`[${new Date().toISOString()}] Completed: ${okCount}/${targets.length} healthy.`);
  return okCount === targets.length;
}

async function main() {
  const targets = getTargets();

  if (runOnce) {
    const allOk = await pingAll(targets);
    process.exit(allOk ? 0 : 1);
  }

  console.log(
    `Keep-alive started for ${targets.length} service(s) every ${Math.round(intervalMs / 60000)} minute(s). Press Ctrl+C to stop.`
  );

  await pingAll(targets);
  const timer = setInterval(() => {
    pingAll(targets).catch((err) => {
      console.error(`[${new Date().toISOString()}] Unexpected keep-alive error:`, err);
    });
  }, intervalMs);

  const shutdown = () => {
    clearInterval(timer);
    console.log(`\n[${new Date().toISOString()}] Keep-alive stopped.`);
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Fatal error in keep-alive script:', err);
  process.exit(1);
});
