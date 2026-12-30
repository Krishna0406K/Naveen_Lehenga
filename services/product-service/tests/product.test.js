const assert = require('assert');
const app = require('../src/app');
const env = require('../src/config/env');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('🧪 Starting Product Service Test Suite...');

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

  const adminToken = jwt.sign(
    { id: 'admin_user_1', phone: '+919876543210', role: 'admin' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const customerToken = jwt.sign(
    { id: 'customer_user_1', phone: '+919876543211', role: 'customer' },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  try {
    // 1. Health endpoint
    await test('GET /health returns 200 and healthy status', async () => {
      const res = await fetch(`${baseUrl}/health`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.status, 'healthy');
      assert.strictEqual(data.service, 'product-service');
    });

    // 2. Query catalog with pagination
    await test('GET /api/v1/products returns valid catalog structure with pagination', async () => {
      const res = await fetch(`${baseUrl}/api/v1/products?page=1&limit=6&category=sarees`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.ok(data.data.pagination);
      assert.strictEqual(data.data.pagination.page, 1);
      assert.strictEqual(data.data.pagination.limit, 6);
    });

    // 3. Security: Mutation requires auth
    await test('POST /api/v1/products rejects unauthenticated request', async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Test Product' })
      });
      assert.strictEqual(res.status, 401);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'UNAUTHORIZED');
    });

    // 4. Security: Mutation requires admin role
    await test('POST /api/v1/products rejects customer token with 403 FORBIDDEN', async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        body: JSON.stringify({ title: 'Test Product' })
      });
      assert.strictEqual(res.status, 403);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'FORBIDDEN');
    });

    // 5. Business rule: Wedding category requires subcategory
    await test('POST /api/v1/products rejects wedding product without subcategory', async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          title: 'Royal Wedding Dress',
          description: 'Luxurious designer wedding attire',
          category: 'wedding',
          mrp: 50000,
          price: 45000,
          images: [{ url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg', publicId: 'demo/sample' }]
        })
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'VALIDATION_ERROR');
    });

    // 6. Business rule: Blouse option rejected on Kurtis
    await test('POST /api/v1/products rejects blouse details on kurti category', async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          title: 'Cotton Printed Kurti',
          description: 'Casual daily wear cotton kurti',
          category: 'kurtis',
          mrp: 2000,
          price: 1500,
          images: [{ url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg', publicId: 'demo/sample' }],
          blouseDetails: {
            included: true,
            fabric: 'Cotton',
            type: 'unstitched'
          }
        })
      });
      assert.strictEqual(res.status, 400);
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'VALIDATION_ERROR');
    });

    // 7. Business rule: Blouse option allowed on Sarees
    await test('POST /api/v1/products accepts blouse details on sarees category', async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          title: 'Banarasi Silk Saree with Blouse Piece',
          description: 'Authentic zari border traditional Banarasi silk saree',
          category: 'sarees',
          mrp: 12000,
          price: 9999,
          images: [{ url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg', publicId: 'demo/sample' }],
          blouseDetails: {
            included: true,
            fabric: 'Silk Brocade',
            type: 'unstitched'
          }
        })
      });
      // Will be 201 created (or handled gracefully)
      assert.ok([201, 200].includes(res.status));
      const data = await res.json();
      assert.strictEqual(data.success, true);
    });

    // 8. Cloudinary media route rejects unauthenticated request
    await test('POST /api/v1/media/upload rejects unauthenticated request', async () => {
      const res = await fetch(`${baseUrl}/api/v1/media/upload`, {
        method: 'POST'
      });
      assert.strictEqual(res.status, 401);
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
