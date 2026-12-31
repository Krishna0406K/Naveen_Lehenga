const { z } = require('zod');

// Phone regex for Indian 10-digit mobile number with or without +91
const phoneRegex = /^(\+91[\-\s]?)?[6-9]\d{9}$/;

const addressSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(7, 'Invalid phone number format'),
  street: z.string().min(1, 'Street address is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().min(3, 'PIN code is required'),
  isDefault: z.boolean().optional().default(false)
});

const sendOtpSchema = z.object({
  phone: z.string().regex(phoneRegex, 'Please provide a valid 10-digit Indian phone number (+91 optional)')
});

const verifyOtpSchema = z.object({
  phone: z.string().regex(phoneRegex, 'Please provide a valid phone number'),
  token: z.string().min(4, 'OTP token must be at least 4 digits').max(8, 'OTP token too long')
});

const googleAuthSchema = z.object({
  accessToken: z.string().min(10, 'Supabase access token is required'),
  phone: z.string().regex(phoneRegex, 'Please provide a valid 10-digit Indian phone number (+91 optional)').optional().or(z.literal('')),
  name: z.string().max(100).optional().or(z.literal(''))
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().regex(phoneRegex, 'Please provide a valid 10-digit Indian phone number (+91 optional)').optional(),
  addresses: z.array(addressSchema).optional()
});

const adminRoleSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  role: z.enum(['customer', 'admin', 'superadmin'])
});

const adminEmailSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').max(254)
});

module.exports = {
  phoneRegex,
  addressSchema,
  sendOtpSchema,
  verifyOtpSchema,
  googleAuthSchema,
  updateProfileSchema,
  adminRoleSchema,
  adminEmailSchema
};
