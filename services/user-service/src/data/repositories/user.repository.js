const User = require('../models/user.model');

class UserRepository {
  async findByPhone(phone) {
    return User.findOne({ phone });
  }

  async findByEmail(email) {
    if (!email) return null;
    return User.findOne({ email: email.toLowerCase().trim() });
  }

  async findBySupabaseId(supabaseId) {
    return User.findOne({ supabaseId });
  }

  async findById(id) {
    return User.findById(id);
  }

  async create(userData) {
    const user = new User(userData);
    return user.save();
  }

  async updateById(id, updateData) {
    return User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  }

  async updateByPhone(phone, updateData) {
    return User.findOneAndUpdate({ phone }, updateData, { new: true, runValidators: true });
  }

  async addAddress(userId, addressData) {
    const user = await User.findById(userId);
    if (!user) return null;

    if (addressData.isDefault) {
      user.addresses.forEach(addr => { addr.isDefault = false; });
    }

    user.addresses.push(addressData);
    return user.save();
  }

  async updateAddress(userId, addressId, addressData) {
    const user = await User.findById(userId);
    if (!user) return null;

    const address = user.addresses.id(addressId);
    if (!address) return null;

    if (addressData.isDefault) {
      user.addresses.forEach(addr => { addr.isDefault = false; });
    }

    Object.assign(address, addressData);
    return user.save();
  }

  async removeAddress(userId, addressId) {
    const user = await User.findById(userId);
    if (!user) return null;

    user.addresses.pull({ _id: addressId });
    return user.save();
  }

  async findAll({ page = 1, limit = 20, role } = {}) {
    const filter = {};
    if (role) filter.role = role;

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter)
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async findRecentCustomerRecords(limit) {
    return User.find()
      .select('name email phone addresses')
      .sort({ createdAt: -1 })
      .limit(limit);
  }
}

module.exports = new UserRepository();
