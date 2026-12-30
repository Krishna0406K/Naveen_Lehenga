const assert = require('assert');
const app = require('../src/app');
const env = require('../src/config/env');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('🧪 Starting Admin Service Test Suite...');

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  let testsPassed = 0;
  let testsFailed = 0;

  const test = async (name, fn) => {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      testsPassed++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(err);
      testsFailed++;
    }
  };

  const customerToken = jwt.sign(
    { id: 'cust_001', phone: '+919876543210', role: 'customer' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const adminToken = jwt.sign(
    { id: 'admin_001', phone: '+919999999999', role: 'admin' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const superAdminToken = jwt.sign(
    { id: 'super_001', phone: '+918888888888', role: 'superadmin' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  try {
    // 1. Health Endpoint
    await test('GET /health returns 200 and healthy status', async () => {
      const res = await fetch(`${baseUrl}/health`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.status, 'healthy');
      assert.strictEqual(data.service, 'admin-service');
    });

    // 2. Reject unauthenticated request to admin dashboard
    await test('GET /api/v1/admin/dashboard rejects unauthenticated request', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/dashboard`);
      assert.strictEqual(res.status, 401);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'UNAUTHORIZED');
    });

    // 3. Reject customer token on admin dashboard
    await test('GET /api/v1/admin/dashboard rejects customer token with 403 FORBIDDEN', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
        headers: { 'Authorization': `Bearer ${customerToken}` }
      });
      assert.strictEqual(res.status, 403);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'FORBIDDEN');
    });

    // 4. Admin Dashboard Metrics Aggregation
    await test('GET /api/v1/admin/dashboard returns unified business metrics for admin', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.ok(data.data.metrics);
      assert.ok(data.data.metrics.hasOwnProperty('totalRevenue'));
      assert.ok(data.data.metrics.hasOwnProperty('totalOrders'));
      assert.ok(data.data.metrics.hasOwnProperty('totalProducts'));
      assert.ok(data.data.metrics.hasOwnProperty('totalCustomers'));
    });

    // 5. Admin Products Proxy
    await test('GET /api/v1/admin/products returns catalog overview for admin', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/products`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
    });

    // 6. Admin Orders Proxy
    await test('GET /api/v1/admin/orders returns order overview for admin', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/orders`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
    });

    // 7. Regular admin cannot change user roles (requires superadmin)
    await test('PATCH /api/v1/admin/users/role rejects regular admin with 403 FORBIDDEN', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({ userId: 'u_123', role: 'admin' })
      });
      assert.strictEqual(res.status, 403);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'FORBIDDEN');
    });

    // 8. Superadmin can access role modification endpoint
    await test('PATCH /api/v1/admin/users/role allows superadmin', async () => {
      const res = await fetch(`${baseUrl}/api/v1/admin/users/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superAdminToken}`
        },
        body: JSON.stringify({ userId: 'u_123', role: 'admin' })
      });
      // Will return 200 or upstream response, but NOT 403
      assert.notStrictEqual(res.status, 403);
    });

  } finally {
    server.close();
    console.log(`\n📊 Tests Finished: ${testsPassed} passed, ${testsFailed} failed`);
    if (testsFailed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  }
}

runTests().catch(err => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
