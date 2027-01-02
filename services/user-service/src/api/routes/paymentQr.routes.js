const express = require('express');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');
const { authenticate } = require('../middleware/auth.middleware');
const { requireAllowedAdminEmail } = require('../middleware/adminEmail.middleware');
const paymentQrService = require('../../business/paymentQr.service');

const router = express.Router();

router.get('/', asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, { qr: await paymentQrService.getQr() });
}));

router.use(authenticate, requireAllowedAdminEmail);

router.post('/preview', asyncHandler(async (req, res) => {
  const qr = await paymentQrService.inspectQr(req.body?.imageUrl);
  return sendSuccess(res, { qr });
}));

router.put('/', asyncHandler(async (req, res) => {
  const qr = await paymentQrService.replaceQr(req.body?.imageUrl);
  return sendSuccess(res, { qr });
}));

module.exports = router;
