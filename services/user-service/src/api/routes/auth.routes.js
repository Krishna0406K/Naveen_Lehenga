const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { sendOtpSchema, verifyOtpSchema, googleAuthSchema } = require('@naveen/shared-validation');

const router = express.Router();

router.post('/google', validate(googleAuthSchema), authController.googleAuth);
router.post('/otp/send', validate(sendOtpSchema), authController.sendOtp);
router.post('/otp/verify', validate(verifyOtpSchema), authController.verifyOtp);
router.get('/me', authenticate, authController.getCurrentUser);

module.exports = router;
