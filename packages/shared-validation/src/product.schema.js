const { z } = require('zod');

// Allowed categories across all store collections and wedding couture
const CATEGORIES = [
  'sarees',
  'kurtis',
  'suits',
  'fulkari',
  'fulkaris',
  'wedding',
  'lehenga',
  'dupattas',
  'dupatta',
  'bride-lehenga',
  'groom-sherwani',
  'sherwani'
];
const WEDDING_SUBCATEGORIES = ['groom-sherwani', 'bride-lehenga'];
const BLOUSE_ALLOWED_CATEGORIES = ['sarees', 'lehenga', 'bride-lehenga'];

const productImageSchema = z.object({
  url: z.string().min(1, 'Product image URL or path is required'),
  publicId: z.string().min(1, 'Public ID is required'),
  alt: z.string().optional().default(''),
  isPrimary: z.boolean().optional().default(false)
});

const productVariantSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  size: z.string().optional(), // 'S', 'M', 'L', 'XL', 'Free Size'
  blouseOption: z.enum(['unstitched', 'stitched', 'none']).optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').default(0),
  price: z.number().positive('Variant price must be positive').optional()
});

const baseProductObject = z.object({
  title: z.string().min(1, 'Title must not be empty').max(200),
  description: z.string().optional().default(''),
  category: z.enum(CATEGORIES),
  subcategory: z.string().optional(),
  fabric: z.string().optional(),
  occasion: z.string().optional(),
  mrp: z.number().min(0, 'MRP must be positive').optional(),
  price: z.number().min(0, 'Selling price must be positive'),
  discountPercent: z.number().min(0).max(100).optional(),
  images: z.array(productImageSchema).min(1, 'At least one image is required'),
  stock: z.number().int().min(0, 'Total stock cannot be negative').default(0),
  variants: z.array(productVariantSchema).optional().default([]),
  blouseDetails: z.object({
    included: z.boolean().default(false),
    fabric: z.string().optional(),
    type: z.enum(['unstitched', 'stitched', 'semi-stitched', 'running']).optional()
  }).optional(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true)
});

const refineProduct = (schema) => schema.refine((data) => {
  // If wedding category and subcategory is provided, ensure it is groom-sherwani or bride-lehenga
  if (data.category === 'wedding' && data.subcategory) {
    return WEDDING_SUBCATEGORIES.includes(data.subcategory);
  }
  return true;
}, {
  message: `Wedding category must specify subcategory as either 'groom-sherwani' or 'bride-lehenga'`,
  path: ['subcategory']
}).refine((data) => {
  if (!data.category) return true;
  const blouseEligible = BLOUSE_ALLOWED_CATEGORIES.includes(data.category) ||
    (data.category === 'wedding' && data.subcategory === 'bride-lehenga');
  
  if (data.blouseDetails && data.blouseDetails.included && !blouseEligible) {
    return false;
  }
  return true;
}, {
  message: 'Blouse options are only allowed for Sarees, Lehenga, and Bride Lehenga',
  path: ['blouseDetails']
});

const createProductSchema = refineProduct(baseProductObject);
const updateProductSchema = refineProduct(baseProductObject.partial());

const productQuerySchema = z.object({
  category: z.string().optional(),
  subcategory: z.string().optional(),
  search: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  fabric: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12),
  sortBy: z.enum(['price', 'createdAt', 'title']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  isFeatured: z.enum(['true', 'false']).transform(v => v === 'true').optional()
});

module.exports = {
  CATEGORIES,
  WEDDING_SUBCATEGORIES,
  BLOUSE_ALLOWED_CATEGORIES,
  productImageSchema,
  productVariantSchema,
  createProductSchema,
  updateProductSchema,
  productQuerySchema
};
