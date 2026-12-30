const mongoose = require('mongoose');
const Product = require('../models/product.model');

class ProductRepository {
  constructor() {
    this.memoryProducts = [];
  }

  isDbConnected() {
    return mongoose.connection.readyState === 1;
  }

  async create(data) {
    if (this.isDbConnected()) {
      const product = new Product(data);
      return product.save();
    }

    // In-memory fallback
    const id = `prod_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const product = {
      ...data,
      _id: id,
      id,
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.memoryProducts.push(product);
    return product;
  }

  async findById(id) {
    if (this.isDbConnected()) {
      return Product.findById(id);
    }
    return this.memoryProducts.find(p => p.id === id || p._id === id) || null;
  }

  async findWithFilters(filters = {}, options = {}) {
    const {
      page = 1,
      limit = 12,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options;

    if (this.isDbConnected()) {
      const query = { isActive: { $ne: false } };

      if (filters.category) query.category = filters.category;
      if (filters.subcategory) query.subcategory = filters.subcategory;
      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        query.price = {};
        if (filters.minPrice !== undefined) query.price.$gte = filters.minPrice;
        if (filters.maxPrice !== undefined) query.price.$lte = filters.maxPrice;
      }
      if (filters.fabric) query.fabric = new RegExp(filters.fabric, 'i');
      if (filters.isFeatured !== undefined) query.isFeatured = filters.isFeatured;
      if (filters.search) query.$text = { $search: filters.search };

      const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
      const skip = (page - 1) * limit;

      const [products, total] = await Promise.all([
        Product.find(query).sort(sort).skip(skip).limit(limit),
        Product.countDocuments(query)
      ]);

      return {
        products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    }

    // In-memory fallback filtering
    let filtered = this.memoryProducts.filter(p => p.isActive !== false);

    if (filters.category) {
      filtered = filtered.filter(p => p.category === filters.category);
    }
    if (filters.subcategory) {
      filtered = filtered.filter(p => p.subcategory === filters.subcategory);
    }
    if (filters.minPrice !== undefined) {
      filtered = filtered.filter(p => p.price >= filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      filtered = filtered.filter(p => p.price <= filters.maxPrice);
    }
    if (filters.isFeatured !== undefined) {
      filtered = filtered.filter(p => p.isFeatured === filters.isFeatured);
    }
    if (filters.search) {
      const s = filters.search.toLowerCase();
      filtered = filtered.filter(p => p.title?.toLowerCase().includes(s) || p.description?.toLowerCase().includes(s));
    }

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      products: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }

  async findFeatured(limit = 8) {
    if (this.isDbConnected()) {
      return Product.find({ isActive: true, isFeatured: true })
        .sort({ createdAt: -1 })
        .limit(limit);
    }
    return this.memoryProducts.filter(p => p.isActive && p.isFeatured).slice(0, limit);
  }

  async findRelated(productId, category, limit = 4) {
    if (this.isDbConnected()) {
      return Product.find({
        _id: { $ne: productId },
        category,
        isActive: true
      })
        .sort({ createdAt: -1 })
        .limit(limit);
    }
    return this.memoryProducts.filter(p => p.id !== productId && p.category === category && p.isActive).slice(0, limit);
  }

  async updateById(id, updateData) {
    if (this.isDbConnected()) {
      return Product.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
    }
    const product = this.memoryProducts.find(p => p.id === id || p._id === id);
    if (!product) return null;
    Object.assign(product, updateData, { updatedAt: new Date() });
    return product;
  }

  async deleteById(id) {
    if (this.isDbConnected()) {
      return Product.findByIdAndUpdate(id, { isActive: false }, { new: true });
    }
    const product = this.memoryProducts.find(p => p.id === id || p._id === id);
    if (!product) return null;
    product.isActive = false;
    return product;
  }

  async adjustStock(productId, variantId, quantityChange) {
    if (this.isDbConnected()) {
      const product = await Product.findById(productId);
      if (!product) return null;

      if (variantId && product.variants) {
        const variant = product.variants.id(variantId);
        if (variant) {
          variant.stock = Math.max(0, variant.stock + quantityChange);
        }
      }

      product.stock = Math.max(0, product.stock + quantityChange);
      return product.save();
    }

    const product = this.memoryProducts.find(p => p.id === productId || p._id === productId);
    if (!product) return null;
    product.stock = Math.max(0, (product.stock || 0) + quantityChange);
    return product;
  }
}

module.exports = new ProductRepository();
