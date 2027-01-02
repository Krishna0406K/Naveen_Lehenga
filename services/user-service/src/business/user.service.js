const userRepository = require('../data/repositories/user.repository');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('user-service:user');

class UserService {
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError('User profile not found', 404, ERROR_CODES.NOT_FOUND);
    }
    return user;
  }

  async updateProfile(userId, updateData) {
    const allowedUpdates = {};
    if (updateData.name !== undefined) allowedUpdates.name = updateData.name;
    if (updateData.email !== undefined) allowedUpdates.email = updateData.email;
    if (updateData.phone !== undefined) {
      const cleaned = updateData.phone.replace(/[\s\-]/g, '');
      const normalized = cleaned.startsWith('+')
        ? cleaned
        : (cleaned.startsWith('91') ? `+${cleaned}` : `+91${cleaned}`);
      const existing = await userRepository.findByPhone(normalized);
      if (existing && String(existing.id) !== String(userId)) {
        throw new AppError('This phone number is already linked to another account', 409, ERROR_CODES.CONFLICT || ERROR_CODES.BAD_REQUEST);
      }
      allowedUpdates.phone = normalized;
    }
    if (updateData.addresses !== undefined) allowedUpdates.addresses = updateData.addresses;

    const updatedUser = await userRepository.updateById(userId, allowedUpdates);
    if (!updatedUser) {
      throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
    }

    logger.info({ userId }, 'User profile updated successfully');
    return updatedUser;
  }

  async addAddress(userId, addressData) {
    const updatedUser = await userRepository.addAddress(userId, addressData);
    if (!updatedUser) {
      throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
    }
    return updatedUser.addresses;
  }

  async updateAddress(userId, addressId, addressData) {
    const updatedUser = await userRepository.updateAddress(userId, addressId, addressData);
    if (!updatedUser) {
      throw new AppError('User or address not found', 404, ERROR_CODES.NOT_FOUND);
    }
    return updatedUser.addresses;
  }

  async removeAddress(userId, addressId) {
    const updatedUser = await userRepository.removeAddress(userId, addressId);
    if (!updatedUser) {
      throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
    }
    return updatedUser.addresses;
  }

  async listUsers(query) {
    return userRepository.findAll(query);
  }

  async listAdminCustomers() {
    return userRepository.findRecentCustomerRecords(50);
  }

  async updateUserRole(userId, newRole) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
    }

    user.role = newRole;
    await user.save();
    logger.info({ userId, newRole }, 'User role updated');
    return user;
  }
}

module.exports = new UserService();
