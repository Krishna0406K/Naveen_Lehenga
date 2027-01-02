const { query, isConnected, memoryStore } = require('../db');
const env = require('../../config/env');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

async function attachOrderItems(orders) {
  if (orders.length === 0) return;

  const { rows } = await query(
    'SELECT * FROM order_items WHERE order_id = ANY($1::varchar[]) ORDER BY created_at, id',
    [orders.map(order => order.id)]
  );
  const itemsByOrder = new Map(orders.map(order => [order.id, []]));
  for (const item of rows) {
    itemsByOrder.get(item.order_id).push(item);
  }
  for (const order of orders) {
    order.items = itemsByOrder.get(order.id);
  }
}

class OrderRepository {
  async createOrderWithItems(orderData, itemsData) {
    if (isConnected()) {
      const orderInsert = `
        INSERT INTO orders (
          id, order_number, user_id, customer_name, customer_phone, customer_email,
          shipping_address, payment_method, payment_status, status, subtotal,
          shipping_fee, discount_amount, total_amount, customer_notes, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW()
        ) RETURNING *;
      `;

      const orderValues = [
        orderData.id,
        orderData.order_number,
        orderData.user_id,
        orderData.customer_name,
        orderData.customer_phone,
        orderData.customer_email || null,
        JSON.stringify(orderData.shipping_address),
        orderData.payment_method || 'cod',
        orderData.payment_status || 'pending',
        orderData.status || 'pending',
        orderData.subtotal,
        orderData.shipping_fee || 0,
        orderData.discount_amount || 0,
        orderData.total_amount,
        orderData.customer_notes || null
      ];

      const { rows } = await query(orderInsert, orderValues);
      const createdOrder = rows[0];

      const insertedItems = [];
      for (const item of itemsData) {
        const itemInsert = `
          INSERT INTO order_items (
            id, order_id, product_id, title, variant_id, size, blouse_option,
            price, quantity, image_url, subtotal, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW()
          ) RETURNING *;
        `;
        const itemValues = [
          item.id,
          createdOrder.id,
          item.product_id,
          item.title,
          item.variant_id || null,
          item.size || null,
          item.blouse_option || null,
          item.price,
          item.quantity,
          item.image_url,
          item.subtotal
        ];
        const itemRes = await query(itemInsert, itemValues);
        insertedItems.push(itemRes.rows[0]);
      }

      return {
        ...createdOrder,
        items: insertedItems
      };
    }

    if (env.NODE_ENV === 'production' && orderData.payment_method === 'online') {
      throw new AppError('Online orders require a database connection', 503, ERROR_CODES.INTERNAL_ERROR);
    }

    // Resilient In-Memory Fallback
    const order = {
      ...orderData,
      created_at: new Date(),
      updated_at: new Date(),
      items: itemsData.map(item => ({
        ...item,
        order_id: orderData.id,
        created_at: new Date()
      }))
    };

    memoryStore.orders.push(order);
    order.items.forEach(it => memoryStore.orderItems.push(it));

    return order;
  }

  async findById(orderId) {
    if (isConnected()) {
      const { rows } = await query('SELECT * FROM orders WHERE id = $1 OR order_number = $1', [orderId]);
      if (rows.length === 0) return null;
      const order = rows[0];

      const itemsRes = await query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
      order.items = itemsRes.rows;
      return order;
    }

    return memoryStore.orders.find(o => o.id === orderId || o.order_number === orderId) || null;
  }

  async findByUserId(userId, options = {}) {
    const { page = 1, limit = 10 } = options;

    if (isConnected()) {
      const offset = (page - 1) * limit;
      const [countRes, { rows }] = await Promise.all([
        query('SELECT COUNT(*) FROM orders WHERE user_id = $1', [userId]),
        query(
          'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
          [userId, limit, offset]
        )
      ]);
      const total = parseInt(countRes.rows[0].count, 10);
      await attachOrderItems(rows);

      return {
        orders: rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    }

    const userOrders = memoryStore.orders.filter(o => o.user_id === userId);
    const total = userOrders.length;
    const startIndex = (page - 1) * limit;
    const paginated = userOrders.slice(startIndex, startIndex + limit);

    return {
      orders: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }

  async findAll(filters = {}, options = {}) {
    const { page = 1, limit = 20 } = options;

    if (isConnected()) {
      let whereClause = '';
      const params = [];

      if (filters.status) {
        params.push(filters.status);
        whereClause = `WHERE status = $${params.length}`;
      }

      const limitOffset = `LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      const [countRes, { rows }] = await Promise.all([
        query(`SELECT COUNT(*) FROM orders ${whereClause}`, params),
        query(
          `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC ${limitOffset}`,
          [...params, limit, (page - 1) * limit]
        )
      ]);
      const total = parseInt(countRes.rows[0].count, 10);
      await attachOrderItems(rows);

      return {
        orders: rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    }

    let filtered = [...memoryStore.orders].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    if (filters.status) {
      filtered = filtered.filter(o => o.status === filters.status);
    }
    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      orders: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }

  async updateStatus(orderId, status, trackingData = {}) {
    if (isConnected()) {
      const { trackingNumber, trackingUrl } = trackingData;
      const { rows } = await query(
        `UPDATE orders
         SET status = $1,
             tracking_number = COALESCE($2, tracking_number),
             tracking_url = COALESCE($3, tracking_url),
             updated_at = NOW()
         WHERE id = $4 OR order_number = $4
         RETURNING *`,
        [status, trackingNumber || null, trackingUrl || null, orderId]
      );
      return rows[0] || null;
    }

    const order = memoryStore.orders.find(o => o.id === orderId || o.order_number === orderId);
    if (!order) return null;
    order.status = status;
    if (trackingData.trackingNumber) order.tracking_number = trackingData.trackingNumber;
    if (trackingData.trackingUrl) order.tracking_url = trackingData.trackingUrl;
    order.updated_at = new Date();
    return order;
  }

  async updatePaymentStatus(orderId, paymentStatus) {
    if (isConnected()) {
      const { rows } = await query(
        `UPDATE orders SET payment_status = $1, updated_at = NOW() WHERE id = $2 OR order_number = $2 RETURNING *`,
        [paymentStatus, orderId]
      );
      return rows[0] || null;
    }

    const order = memoryStore.orders.find(o => o.id === orderId || o.order_number === orderId);
    if (!order) return null;
    order.payment_status = paymentStatus;
    order.updated_at = new Date();
    return order;
  }
}

module.exports = new OrderRepository();
