const express = require('express');
const adminConfigController = require('../controllers/adminConfig.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireAllowedAdminEmail } = require('../middleware/adminEmail.middleware');
const { validate } = require('../middleware/validate.middleware');
const { adminEmailSchema } = require('@naveen/shared-validation');

const router = express.Router();

// Every admin-config route strictly requires authentication AND matching the single allowed admin email
router.use(authenticate, requireAllowedAdminEmail);

router.get('/verify', adminConfigController.verifyAdmin);
router.get('/email', adminConfigController.getAdminEmail);
router.put('/email', validate(adminEmailSchema), adminConfigController.updateAdminEmail);
router.delete('/email', adminConfigController.removeAdminEmail);

module.exports = router;
