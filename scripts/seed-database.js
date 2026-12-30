const dns = require('dns');
try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch (e) {}

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const { Pool } = require('pg');

async function seed() {
  console.log('🌱 Starting database seeding into Cloud Databases...');

  // 1. Seed Products in MongoDB Atlas (naveen_products)
  const productConn = await mongoose.createConnection(process.env.MONGODB_URI, {
    dbName: 'naveen_products',
    serverSelectionTimeoutMS: 10000
  }).asPromise();

  console.log(' Connected to MongoDB Atlas naveen_products');

  const productSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    subcategory: { type: String },
    fabric: { type: String },
    mrp: { type: Number, required: true },
    price: { type: Number, required: true },
    images: [{ url: String, publicId: String, isPrimary: Boolean }],
    variants: [{ sku: String, size: String, blouseOption: String, stock: Number, price: Number }],
    stock: { type: Number, default: 10 },
    status: { type: String, default: 'active' },
    isFeatured: { type: Boolean, default: false }
  }, { timestamps: true });

  const Product = productConn.model('Product', productSchema);

  const existingProductsCount = await Product.countDocuments();
  await Product.updateMany({}, { isActive: true });
  if (existingProductsCount === 0) {
    const productsData = [
      {
        title: "Royal Zari Silk Banarasi Saree",
        description: "Handcrafted pure Banarasi silk saree with intricate gold zari brocade motifs and woven pallu.",
        category: "sarees",
        subcategory: "Banarasi",
        fabric: "Pure Katan Silk",
        mrp: 8999,
        price: 4999,
        stock: 12,
        isFeatured: true,
        images: [{
          url: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/kons56irc4d6twwt3808.jpg",
          publicId: "kons56irc4d6twwt3808",
          isPrimary: true
        }],
        variants: [{ sku: "SAR-BAN-001", size: "Free Size", blouseOption: "unstitched", stock: 12, price: 4999 }]
      },
      {
        title: "Imperial Zardozi Bridal Lehenga",
        description: "Regal bridal velvet lehenga featuring handcrafted zardozi embroidery, semi-stitched flare with heavy latkan.",
        category: "wedding",
        subcategory: "Bride Lehenga",
        fabric: "Raw Silk & Velvet",
        mrp: 38999,
        price: 24999,
        stock: 5,
        isFeatured: true,
        images: [{
          url: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/wfawa9zrfxoryydp26qd.jpg",
          publicId: "wfawa9zrfxoryydp26qd",
          isPrimary: true
        }],
        variants: [{ sku: "LEH-BRD-001", size: "Semi-Stitched", blouseOption: "stitched", stock: 5, price: 24999 }]
      },
      {
        title: "Designer Festive Organza Lehenga",
        description: "Contemporary lightweight designer lehenga in shimmering pastel organza with floral thread work.",
        category: "lehenga",
        subcategory: "Festive Lehenga",
        fabric: "Organza Silk",
        mrp: 14999,
        price: 8499,
        stock: 8,
        isFeatured: true,
        images: [{
          url: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/nay7iddqlay1wtaz1rpr.jpg",
          publicId: "nay7iddqlay1wtaz1rpr",
          isPrimary: true
        }],
        variants: [{ sku: "LEH-FES-002", size: "Free Size", blouseOption: "unstitched", stock: 8, price: 8499 }]
      },
      {
        title: "Handcrafted Festive Chanderi Kurti Set",
        description: "Elegant festive A-line kurti with pant and organza dupatta adorned with gota patti detailing.",
        category: "kurtis",
        subcategory: "Kurti Sets",
        fabric: "Chanderi Cotton",
        mrp: 5499,
        price: 3499,
        stock: 15,
        isFeatured: true,
        images: [{
          url: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933623/zbqbsj1nqjpmpxdw0jug.webp",
          publicId: "zbqbsj1nqjpmpxdw0jug",
          isPrimary: true
        }],
        variants: [
          { sku: "KUR-CHA-M", size: "M", blouseOption: "none", stock: 5, price: 3499 },
          { sku: "KUR-CHA-L", size: "L", blouseOption: "none", stock: 5, price: 3499 },
          { sku: "KUR-CHA-XL", size: "XL", blouseOption: "none", stock: 5, price: 3499 }
        ]
      },
      {
        title: "Chanderi Embroidered Unstitched Suit",
        description: "Handcrafted 3-piece unstitched suit fabric set with floral resham embroidery and pure chiffon dupatta.",
        category: "suits",
        subcategory: "Unstitched Suits",
        fabric: "Pure Chanderi",
        mrp: 6999,
        price: 4299,
        stock: 9,
        isFeatured: true,
        images: [{
          url: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933784/jci0hou8w1znvyrrl7zq.jpg",
          publicId: "jci0hou8w1znvyrrl7zq",
          isPrimary: true
        }],
        variants: [{ sku: "SUT-CHA-001", size: "Unstitched", blouseOption: "none", stock: 9, price: 4299 }]
      },
      {
        title: "Heritage Amritsari Fulkari Dupatta",
        description: "Traditional hand-embroidered phulkari dupatta in vibrant georgette with geometric pat embroidery.",
        category: "fulkari",
        subcategory: "Heavy Fulkari",
        fabric: "Chinon Georgette",
        mrp: 3299,
        price: 1899,
        stock: 14,
        isFeatured: false,
        images: [{
          url: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933783/dpbkjavasooeuc1bjw3g.jpg",
          publicId: "dpbkjavasooeuc1bjw3g",
          isPrimary: true
        }],
        variants: [{ sku: "DUP-FUL-001", size: "2.5m", blouseOption: "none", stock: 14, price: 1899 }]
      }
    ];

    await Product.insertMany(productsData);
    console.log(` Created ${productsData.length} live products in MongoDB Atlas.`);
  } else {
    console.log(`ℹ️ MongoDB Atlas already has ${existingProductsCount} products.`);
  }
  await productConn.close();

  // 2. Seed Users in MongoDB Atlas (naveen_users)
  const userConn = await mongoose.createConnection(process.env.MONGODB_URI, {
    dbName: 'naveen_users',
    serverSelectionTimeoutMS: 10000
  }).asPromise();

  console.log(' Connected to MongoDB Atlas naveen_users');

  const userSchema = new mongoose.Schema({
    phone: { type: String, required: true, unique: true },
    name: { type: String, default: 'Customer' },
    email: { type: String },
    role: { type: String, default: 'customer' },
    addresses: [{ fullName: String, phone: String, addressLine1: String, city: String, state: String, postalCode: String, isDefault: Boolean }],
    isActive: { type: Boolean, default: true }
  }, { timestamps: true });

  const User = userConn.model('User', userSchema);
  const existingUsersCount = await User.countDocuments();
  if (existingUsersCount === 0) {
    await User.create([
      {
        phone: '918005719979',
        name: 'Naveen Store Admin',
        email: 'admin@naveensarees.com',
        role: 'admin',
        isActive: true,
        addresses: [{ fullName: 'Naveen Sarees', phone: '918005719979', addressLine1: 'Main Market', city: 'Jaipur', state: 'Rajasthan', postalCode: '302001', isDefault: true }]
      },
      {
        phone: '919876543210',
        name: 'Pooja Verma',
        email: 'pooja.verma@example.com',
        role: 'customer',
        isActive: true,
        addresses: [{ fullName: 'Pooja Verma', phone: '919876543210', addressLine1: 'B-42 Sector 14', city: 'New Delhi', state: 'Delhi', postalCode: '110001', isDefault: true }]
      }
    ]);
    console.log(' Created initial customer & admin profiles in MongoDB Atlas.');
  } else {
    console.log(`ℹ️ MongoDB Atlas already has ${existingUsersCount} users.`);
  }
  await userConn.close();

  // 3. Seed Sample Orders in Supabase PostgreSQL
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000
  });

  const client = await pool.connect();
  console.log(' Connected to Supabase PostgreSQL');

  const res = await client.query('SELECT COUNT(*) FROM orders;');
  const orderCount = parseInt(res.rows[0].count, 10);
  if (orderCount === 0) {
    const orderId = 'ord_' + Date.now();
    await client.query(`
      INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_phone, customer_email,
        shipping_address, payment_method, payment_status, status, subtotal, shipping_fee, total_amount
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    `, [
      orderId,
      '#ORD-1001',
      'usr_pooja',
      'Pooja Verma',
      '919876543210',
      'pooja.verma@example.com',
      JSON.stringify({ address: 'B-42 Sector 14', city: 'New Delhi', state: 'Delhi', pinCode: '110001' }),
      'cod',
      'pending',
      'processing',
      4999.00,
      0.00,
      4999.00
    ]);

    await client.query(`
      INSERT INTO order_items (
        id, order_id, product_id, title, price, quantity, image_url, subtotal
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      'item_' + Date.now(),
      orderId,
      'kons56irc4d6twwt3808',
      'Royal Zari Silk Banarasi Saree',
      4999.00,
      1,
      'https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/kons56irc4d6twwt3808.jpg',
      4999.00
    ]);

    console.log(' Created sample live order in Supabase PostgreSQL.');
  } else {
    console.log(`ℹ️ Supabase PostgreSQL already has ${orderCount} orders.`);
  }

  client.release();
  await pool.end();

  console.log(' Cloud database seeding complete!');
}

seed().catch(err => {
  console.error('Seeding error:', err);
  process.exit(1);
});
