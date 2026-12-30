const { z } = require('zod');
const { phoneRegex, addressSchema } = require('./auth.schema');

const orderItemSchema = z.object({
  productId: z.any().transform(v => String(v)),
  title: z.string().min(1, 'Product title is required'),
  variantId: z.string().optional(),
  size: z.string().optional(),
  blouseOption: z.string().optional(),
  quantity: z.coerce.number().int().positive('Quantity must be at least 1'),
  price: z.coerce.number().positive('Item price must be positive'),
  image: z.string().optional().or(z.literal(''))
});

const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'Order must contain at least one item'),
  shippingAddress: addressSchema,
  paymentMethod: z.enum(['cod', 'online']).default('cod'),
  customerNotes: z.string().max(500).optional()
});

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned'
];

const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  trackingNumber: z.string().optional(),
  trackingUrl: z.string().url().optional(),
  notes: z.string().optional()
});

const orderQuerySchema = z.object({
  userId: z.string().optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  sortBy: z.enum(['created_at', 'total_amount', 'status']).optional().default('created_at'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc')
});

module.exports = {
  ORDER_STATUSES,
  orderItemSchema,
  createOrderSchema,
  updateOrderStatusSchema,
  orderQuerySchema
};
