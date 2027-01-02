const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireAllowedAdminEmail } = require('../middleware/adminEmail.middleware');
const { validate } = require('../middleware/validate.middleware');
const { updateProfileSchema, addressSchema, adminRoleSchema } = require('@naveen/shared-validation');

const router = express.Router();

// Customer Profile routes
router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, validate(updateProfileSchema), userController.updateProfile);

// Customer Address routes
router.post('/addresses', authenticate, validate(addressSchema), userController.addAddress);
router.put('/addresses/:addressId', authenticate, validate(addressSchema), userController.updateAddress);
router.delete('/addresses/:addressId', authenticate, userController.removeAddress);

// Admin-only routes (strictly restricted to the single allowed admin email)
router.get('/', authenticate, requireAllowedAdminEmail, userController.listUsers);
router.get('/admin/customers', authenticate, requireAllowedAdminEmail, userController.getAdminCustomers);
router.patch('/role', authenticate, requireAllowedAdminEmail, validate(adminRoleSchema), userController.updateUserRole);

module.exports = router;
