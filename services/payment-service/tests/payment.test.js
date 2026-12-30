const assert = require('assert');
const app = require('../src/app');
const env = require('../src/config/env');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('🧪 Starting Payment Service Test Suite...');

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

  let capturedPaymentId = null;

  try {
    // 1. Health Endpoint
    await test('GET /health returns 200 and healthy status', async () => {
      const res = await fetch(`${baseUrl}/health`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.status, 'healthy');
      assert.strictEqual(data.service, 'payment-service');
    });

    // 2. Reject unauthenticated session creation
    await test('POST /api/v1/payments/create-session rejects unauthenticated request', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/create-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: 'ord_1', amount: 5000 })
      });
      assert.strictEqual(res.status, 401);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'UNAUTHORIZED');
    });

    // 3. Create COD Payment Session
    await test('POST /api/v1/payments/create-session registers COD payment', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/create-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          orderId: 'ord_cod_101',
          amount: 2499,
          currency: 'INR',
          method: 'cod'
        })
      });
      assert.strictEqual(res.status, 201);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.method, 'cod');
      assert.strictEqual(data.data.status, 'pending');
    });

    // 4. Create Online Payment Session
    await test('POST /api/v1/payments/create-session generates online payment session', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/create-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          orderId: 'ord_online_202',
          amount: 7999,
          currency: 'INR',
          method: 'online'
        })
      });
      assert.strictEqual(res.status, 201);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.ok(data.data.gatewayOrderId);
      assert.strictEqual(data.data.amount, 7999);
      capturedPaymentId = data.data.paymentId;
    });

    // 5. Verify Online Payment
    await test('POST /api/v1/payments/verify successfully captures verified payment', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          orderId: 'ord_online_202',
          gatewayOrderId: 'pay_ord_mock_123',
          gatewayPaymentId: 'pay_mock_456'
        })
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.payment.status, 'captured');
    });

    // 6. Idempotency test: Re-verifying captured payment succeeds without error
    await test('POST /api/v1/payments/verify is idempotent on duplicate calls', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          orderId: 'ord_online_202',
          gatewayOrderId: 'pay_ord_mock_123',
          gatewayPaymentId: 'pay_mock_456'
        })
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.payment.status, 'captured');
    });

    // 7. Security: Refund rejects non-admin users
    await test('POST /api/v1/payments/refund rejects customer token with 403 FORBIDDEN', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({ paymentId: capturedPaymentId })
      });
      assert.strictEqual(res.status, 403);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'FORBIDDEN');
    });

    // 8. Admin Refund Workflow
    await test('POST /api/v1/payments/refund allows admin to process refund', async () => {
      const res = await fetch(`${baseUrl}/api/v1/payments/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          paymentId: capturedPaymentId,
          amount: 7999,
          reason: 'Customer return request'
        })
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.payment.status, 'refunded');
      assert.ok(data.data.payment.refundDetails.refundId);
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
