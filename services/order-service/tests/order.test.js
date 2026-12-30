const assert = require('assert');
const app = require('../src/app');
const env = require('../src/config/env');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('🧪 Starting Order Service Test Suite...');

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

  const customer1Token = jwt.sign(
    { id: 'cust_001', phone: '+919876543210', role: 'customer' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const customer2Token = jwt.sign(
    { id: 'cust_002', phone: '+919876543299', role: 'customer' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const adminToken = jwt.sign(
    { id: 'admin_001', phone: '+919999999999', role: 'admin' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  let createdOrderId = null;

  try {
    // 1. Health Endpoint
    await test('GET /health returns 200 and healthy status', async () => {
      const res = await fetch(`${baseUrl}/health`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.status, 'healthy');
      assert.strictEqual(data.service, 'order-service');
    });

    // 2. Reject unauthenticated order placement
    await test('POST /api/v1/orders rejects unauthenticated request', async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [] })
      });
      assert.strictEqual(res.status, 401);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'UNAUTHORIZED');
    });

    // 3. Create valid order with snapshot and server-side totals
    await test('POST /api/v1/orders successfully creates order with line items', async () => {
      const payload = {
        items: [
          {
            productId: 'prod_101',
            title: 'Kanjivaram Pure Silk Saree',
            price: 7999,
            quantity: 1,
            blouseOption: 'unstitched',
            image: 'https://res.cloudinary.com/demo/image/upload/sample.jpg'
          }
        ],
        shippingAddress: {
          name: 'Pooja Sharma',
          phone: '+919876543210',
          street: '123 Civil Lines',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001'
        },
        paymentMethod: 'cod'
      };

      const res = await fetch(`${baseUrl}/api/v1/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customer1Token}`
        },
        body: JSON.stringify(payload)
      });

      assert.strictEqual(res.status, 201);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.ok(data.data.order.id);
      assert.ok(data.data.order.order_number.startsWith('ORD-'));
      assert.strictEqual(data.data.order.total_amount, 7999); // Free shipping because >= 999
      createdOrderId = data.data.order.id;
    });

    // 4. Retrieve customer order history
    await test('GET /api/v1/orders/me returns orders for the authenticated customer', async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/me`, {
        headers: { 'Authorization': `Bearer ${customer1Token}` }
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.ok(Array.isArray(data.data.orders));
      assert.ok(data.data.orders.length > 0);
    });

    // 5. Customer 2 cannot view Customer 1's order
    await test('GET /api/v1/orders/:id blocks unauthorized user access with 403', async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/${createdOrderId}`, {
        headers: { 'Authorization': `Bearer ${customer2Token}` }
      });
      assert.strictEqual(res.status, 403);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'FORBIDDEN');
    });

    // 6. Admin can view any order
    await test('GET /api/v1/orders/:id allows admin to view any order', async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/${createdOrderId}`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.order.id, createdOrderId);
    });

    // 7. Admin updates order status & tracking
    await test('PATCH /api/v1/orders/:id/status allows admin to set status to shipped', async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/${createdOrderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          status: 'shipped',
          trackingNumber: 'DELHIVERY987654321',
          trackingUrl: 'https://delhivery.com/track/DELHIVERY987654321'
        })
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.order.status, 'shipped');
      assert.strictEqual(data.data.order.tracking_number, 'DELHIVERY987654321');
    });

    // 8. Cancellation rule: Cannot cancel shipped order
    await test('POST /api/v1/orders/:id/cancel rejects cancellation of shipped order', async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/${createdOrderId}/cancel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${customer1Token}` }
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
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
