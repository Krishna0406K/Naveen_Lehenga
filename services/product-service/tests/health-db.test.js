const assert = require('assert');
const mongoose = require('mongoose');

// Configure env before requiring app modules
const TEST_TOKEN = 'test_health_check_secret_token_32chars';
process.env.NODE_ENV = 'test';
process.env.HEALTH_CHECK_TOKEN = TEST_TOKEN;
process.env.DB_HEALTH_TIMEOUT_MS = '120';
process.env.DB_HEALTH_MAX_RETRIES = '1';

const app = require('../src/app');
const env = require('../src/config/env');
const Product = require('../src/data/models/product.model');

function setConnectionReadyState(state) {
  Object.defineProperty(mongoose.connection, 'readyState', {
    configurable: true,
    get: () => state
  });
}

function mockFindOne(impl) {
  const original = Product.findOne;
  let callCount = 0;
  let lastFilter = null;
  let lastProjection = null;
  let usedLean = false;
  let maxTimeArg = null;

  Product.findOne = (filter, projection) => {
    callCount += 1;
    lastFilter = filter;
    lastProjection = projection;
    const query = {
      lean() {
        usedLean = true;
        return query;
      },
      maxTimeMS(ms) {
        maxTimeArg = ms;
        return query;
      },
      exec() {
        return impl(callCount);
      }
    };
    return query;
  };

  return {
    stats: () => ({ callCount, lastFilter, lastProjection, usedLean, maxTimeArg }),
    restore: () => {
      Product.findOne = original;
    }
  };
}

async function runTests() {
  console.log('🧪 Starting Product Service /health/db Test Suite...');

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const originalReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');

  let passed = 0;
  let failed = 0;

  const test = async (name, fn) => {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed += 1;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(err);
      failed += 1;
    }
  };

  try {
    // 1. Fails closed when HEALTH_CHECK_TOKEN is unset
    await test('Returns 503 when HEALTH_CHECK_TOKEN is not configured', async () => {
      const saved = env.HEALTH_CHECK_TOKEN;
      env.HEALTH_CHECK_TOKEN = '';
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { 'x-health-token': TEST_TOKEN }
        });
        assert.strictEqual(res.status, 503);
        const body = await res.json();
        assert.strictEqual(body.status, 'unhealthy');
        assert.strictEqual(body.reason, 'Health check is not configured');
      } finally {
        env.HEALTH_CHECK_TOKEN = saved;
      }
    });

    // 2. Rejects missing token with 401 and does not query DB
    await test('Returns 401 when token header is missing', async () => {
      const mock = mockFindOne(async () => ({ _id: 'abc123' }));
      try {
        const res = await fetch(`${baseUrl}/health/db`);
        assert.strictEqual(res.status, 401);
        const body = await res.json();
        assert.strictEqual(body.error.code, 'UNAUTHORIZED');
        assert.strictEqual(mock.stats().callCount, 0);
      } finally {
        mock.restore();
      }
    });

    // 3. Rejects invalid token with 401
    await test('Returns 401 when token is invalid', async () => {
      const res = await fetch(`${baseUrl}/health/db`, {
        headers: { 'x-health-token': 'wrong_token' }
      });
      assert.strictEqual(res.status, 401);
    });

    // 4. Returns 503 when MongoDB connection is disconnected (no new connection created)
    await test('Returns 503 when MongoDB is disconnected', async () => {
      setConnectionReadyState(0);
      const mock = mockFindOne(async () => ({ _id: 'abc123' }));
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { 'x-health-token': TEST_TOKEN }
        });
        assert.strictEqual(res.status, 503);
        const body = await res.json();
        assert.strictEqual(body.status, 'unhealthy');
        assert.strictEqual(body.database, 'unavailable');
        assert.strictEqual(body.attempts, 0);
        assert.strictEqual(mock.stats().callCount, 0);
      } finally {
        mock.restore();
      }
    });

    // 5. Returns 200 on minimal _id-only read with x-health-token
    await test('Returns 200 and projects only _id when MongoDB read succeeds', async () => {
      setConnectionReadyState(1);
      const mock = mockFindOne(async () => ({ _id: '65f000000000000000000001' }));
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { 'x-health-token': TEST_TOKEN }
        });
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.status, 'healthy');
        assert.strictEqual(body.database, 'connected');
        assert.strictEqual(body.documentFound, true);
        assert.strictEqual(body.attempts, 1);

        const stats = mock.stats();
        assert.strictEqual(stats.callCount, 1);
        assert.deepStrictEqual(stats.lastFilter, {});
        assert.deepStrictEqual(stats.lastProjection, { _id: 1 });
        assert.strictEqual(stats.usedLean, true);
        assert.strictEqual(stats.maxTimeArg, env.DB_HEALTH_TIMEOUT_MS);
      } finally {
        mock.restore();
      }
    });

    // 6. Returns 200 with documentFound=false on empty collection and accepts Bearer token
    await test('Returns 200 with documentFound=false for empty collection via Bearer token', async () => {
      setConnectionReadyState(1);
      const mock = mockFindOne(async () => null);
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { Authorization: `Bearer ${TEST_TOKEN}` }
        });
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.status, 'healthy');
        assert.strictEqual(body.documentFound, false);
      } finally {
        mock.restore();
      }
    });

    // 7. Retries once on transient failure and succeeds
    await test('Retries once on transient read error and returns 200', async () => {
      setConnectionReadyState(1);
      const mock = mockFindOne(async (attempt) => {
        if (attempt === 1) throw new Error('Transient network reset');
        return { _id: '65f000000000000000000002' };
      });
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { 'x-health-token': TEST_TOKEN }
        });
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.attempts, 2);
        assert.strictEqual(mock.stats().callCount, 2);
      } finally {
        mock.restore();
      }
    });

    // 8. Returns 503 after exhausting retries without leaking sensitive details
    await test('Returns 503 on persistent DB error without leaking credentials', async () => {
      setConnectionReadyState(1);
      const mock = mockFindOne(async () => {
        throw new Error('mongodb+srv://secretuser:secretpass@cluster0.example.net/naveen_products failed');
      });
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { 'x-health-token': TEST_TOKEN }
        });
        assert.strictEqual(res.status, 503);
        const raw = await res.text();
        assert.ok(!raw.includes('secretpass'), 'Response must never leak password');
        assert.ok(!raw.includes('mongodb+srv'), 'Response must never leak connection URI');
        const body = JSON.parse(raw);
        assert.strictEqual(body.status, 'unhealthy');
        assert.strictEqual(body.attempts, 2);
      } finally {
        mock.restore();
      }
    });

    // 9. Returns 503 on query timeout
    await test('Returns 503 when MongoDB query exceeds timeout', async () => {
      setConnectionReadyState(1);
      const mock = mockFindOne(() => new Promise((resolve) => {
        const t = setTimeout(() => resolve({ _id: 'late' }), 500);
        t.unref();
      }));
      try {
        const res = await fetch(`${baseUrl}/health/db`, {
          headers: { 'x-health-token': TEST_TOKEN }
        });
        assert.strictEqual(res.status, 503);
        const body = await res.json();
        assert.strictEqual(body.reason, 'Database query timed out');
      } finally {
        mock.restore();
      }
    });

    // 10. Deduplicates simultaneous requests (only 1 DB read)
    await test('Deduplicates concurrent /health/db calls into a single DB read', async () => {
      setConnectionReadyState(1);
      const mock = mockFindOne(async () => {
        await new Promise((resolve) => setTimeout(resolve, 60));
        return { _id: '65f000000000000000000003' };
      });
      try {
        const [res1, res2] = await Promise.all([
          fetch(`${baseUrl}/health/db`, { headers: { 'x-health-token': TEST_TOKEN } }),
          fetch(`${baseUrl}/health/db`, { headers: { 'x-health-token': TEST_TOKEN } })
        ]);
        assert.strictEqual(res1.status, 200);
        assert.strictEqual(res2.status, 200);
        assert.strictEqual(mock.stats().callCount, 1);
      } finally {
        mock.restore();
      }
    });
  } finally {
    if (originalReadyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDesc);
    }
    server.close();
    console.log(`\n📊 /health/db Tests Finished: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests().catch((err) => {
  console.error('Fatal error during /health/db test run:', err);
  process.exit(1);
});
