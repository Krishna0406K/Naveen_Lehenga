const assert = require('assert');
const app = require('../src/app');
const env = require('../src/config/env');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('🧪 Starting User Service Test Suite...');

  // Start app on random available port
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

  try {
    // 1. Health Endpoint
    await test('GET /health returns 200 and healthy status', async () => {
      const res = await fetch(`${baseUrl}/health`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.status, 'healthy');
      assert.strictEqual(data.service, 'user-service');
    });

    // 2. Ready Endpoint
    await test('GET /ready returns 200 in development mode', async () => {
      const res = await fetch(`${baseUrl}/ready`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.service, 'user-service');
    });

    // 3. Validation failure on invalid phone for OTP send
    await test('POST /api/v1/auth/otp/send rejects invalid phone number', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/otp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '123' })
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'VALIDATION_ERROR');
    });

    // 4. Send OTP with valid phone number
    await test('POST /api/v1/auth/otp/send accepts valid Indian phone number', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/otp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+919876543210' })
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
    });

    // 5. Verify OTP with wrong code
    await test('POST /api/v1/auth/otp/verify fails on incorrect OTP', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+919876543210', token: '999999' })
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
    });

    // 6. Protected routes reject unauthenticated requests
    await test('GET /api/v1/auth/me rejects request without Authorization header', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/me`);
      assert.strictEqual(res.status, 401);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'UNAUTHORIZED');
    });

    // 7. Role authorization rejects unauthorized role
    await test('GET /api/v1/users rejects non-admin users', async () => {
      // Craft a customer token
      const customerToken = jwt.sign(
        { id: 'fake_customer_id', phone: '+919876543210', role: 'customer' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const res = await fetch(`${baseUrl}/api/v1/users`, {
        headers: { Authorization: `Bearer ${customerToken}` }
      });
      // Will be 401 because user not in DB or 403 if authenticated
      assert.ok([401, 403].includes(res.status));
      const data = await res.json();
      assert.strictEqual(data.success, false);
    });

    // 8. Google Auth rejects missing access token
    await test('POST /api/v1/auth/google rejects missing accessToken', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+919876543210' })
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'VALIDATION_ERROR');
    });

    // 9. Google Auth rejects invalid phone number
    await test('POST /api/v1/auth/google rejects invalid Indian phone number', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: 'eyJhbGciOiJIUzI1NiJ9.test.token', phone: '12345' })
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'VALIDATION_ERROR');
    });

    // 10. 404 Route handler
    await test('Non-existent route returns 404 NOT_FOUND', async () => {
      const res = await fetch(`${baseUrl}/api/v1/nonexistent`);
      assert.strictEqual(res.status, 404);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'NOT_FOUND');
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
