const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  alt: { type: String, default: '' },
  isPrimary: { type: Boolean, default: false },
  width: { type: Number },
  height: { type: Number },
  format: { type: String }
}, { _id: true });

const variantSchema = new mongoose.Schema({
  sku: { type: String, required: true },
  size: { type: String },
  blouseOption: { type: String, enum: ['unstitched', 'stitched', 'none'] },
  stock: { type: Number, default: 0, min: 0 },
  price: { type: Number, min: 0 }
}, { _id: true });

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['sarees', 'kurtis', 'suits', 'fulkari', 'fulkaris', 'wedding', 'lehenga', 'dupattas', 'bride-lehenga', 'groom-sherwani'],
    index: true
  },
  subcategory: {
    type: String,
    index: true
  },
  fabric: {
    type: String,
    trim: true
  },
  occasion: {
    type: String,
    trim: true
  },
  mrp: {
    type: Number,
    min: 0,
    default: function() {
      return this.price || 0;
    }
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    index: true
  },
  discountPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  images: {
    type: [imageSchema],
    validate: [arr => arr.length > 0, 'At least one product image is required']
  },
  stock: {
    type: Number,
    default: 0,
    min: 0
  },
  variants: [variantSchema],
  blouseDetails: {
    included: { type: Boolean, default: false },
    fabric: { type: String },
    type: { type: String, enum: ['unstitched', 'stitched', 'semi-stitched', 'running'] }
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function (doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Compound indexes for optimal catalog querying and sorting
productSchema.index({ category: 1, subcategory: 1, isActive: 1, price: 1 });
productSchema.index({ category: 1, isActive: 1, createdAt: -1 });
productSchema.index({ isFeatured: 1, isActive: 1, createdAt: -1 });
productSchema.index({ title: 'text', description: 'text', fabric: 'text' });

module.exports = mongoose.model('Product', productSchema);
