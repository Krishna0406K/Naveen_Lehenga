const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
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

// Admin-only routes
router.get('/', authenticate, authorize('admin', 'superadmin'), userController.listUsers);
router.patch('/role', authenticate, authorize('superadmin'), validate(adminRoleSchema), userController.updateUserRole);

module.exports = router;
