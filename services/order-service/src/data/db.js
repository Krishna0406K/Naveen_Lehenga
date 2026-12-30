const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const { Pool } = require('pg');
const env = require('../config/env');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('order-service:db');

let pool = null;
let isDbConnected = false;

// In-memory store fallback when PostgreSQL is offline
const memoryStore = {
  orders: [],
  orderItems: []
};

const connectDB = async () => {
  try {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 5, // Keep low for Supabase free-tier connection limits
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: env.DATABASE_URL.includes('supabase') ? { rejectUnauthorized: false } : false
    });

    pool.on('error', (err) => {
      logger.error({ err: err.message }, 'Unexpected PostgreSQL client error');
      isDbConnected = false;
    });

    const client = await pool.connect();
    isDbConnected = true;
    logger.info('Connected to PostgreSQL successfully');

    // Run schema creation
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(50) PRIMARY KEY,
        order_number VARCHAR(50) UNIQUE NOT NULL,
        user_id VARCHAR(100) NOT NULL,
        customer_name VARCHAR(100) NOT NULL,
        customer_phone VARCHAR(20) NOT NULL,
        customer_email VARCHAR(100),
        shipping_address JSONB NOT NULL,
        payment_method VARCHAR(20) NOT NULL DEFAULT 'cod',
        payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        subtotal NUMERIC(10, 2) NOT NULL,
        shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
        discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
        total_amount NUMERIC(10, 2) NOT NULL,
        tracking_number VARCHAR(100),
        tracking_url TEXT,
        customer_notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id VARCHAR(50) PRIMARY KEY,
        order_id VARCHAR(50) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        variant_id VARCHAR(100),
        size VARCHAR(50),
        blouse_option VARCHAR(50),
        price NUMERIC(10, 2) NOT NULL,
        quantity INT NOT NULL CHECK (quantity > 0),
        image_url TEXT NOT NULL,
        subtotal NUMERIC(10, 2) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    client.release();
    logger.info('Orders & Order Items schema verified/initialized in PostgreSQL');
  } catch (err) {
    isDbConnected = false;
    logger.warn({ err: err.message }, 'PostgreSQL connection failed. Operating with resilient in-memory store in development');
    if (env.NODE_ENV === 'production') {
      throw err;
    }
  }
};

const query = async (text, params) => {
  if (isDbConnected && pool) {
    return pool.query(text, params);
  }
  return null;
};

const disconnectDB = async () => {
  if (pool) {
    await pool.end();
    isDbConnected = false;
    logger.info('PostgreSQL pool closed');
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  query,
  isConnected: () => isDbConnected,
  memoryStore
};
