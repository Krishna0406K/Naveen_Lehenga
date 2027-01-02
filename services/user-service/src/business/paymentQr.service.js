const mongoose = require('mongoose');
const sharp = require('sharp');
const jsQR = require('jsqr');
const PaymentQr = require('../data/models/paymentQr.model');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const QR_ID = 'checkout';
const MAX_BYTES = 512 * 1024;
const UPI_ID = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z0-9][a-z0-9.-]{1,63}$/i;

async function inspectQr(imageUrl) {
  const image = typeof imageUrl === 'string' && imageUrl.length <= Math.ceil(MAX_BYTES / 3) * 4 + 32
    ? /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(imageUrl)
    : null;
  if (!image) {
    throw new AppError('Upload a PNG or JPEG QR image up to 512 KB.', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  const bytes = Buffer.from(image[2], 'base64');
  if (bytes.length > MAX_BYTES || bytes.toString('base64') !== image[2]) {
    throw new AppError('Upload a PNG or JPEG QR image up to 512 KB.', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  let payload;
  try {
    const reader = sharp(bytes, { limitInputPixels: 4_194_304 });
    const metadata = await reader.metadata();
    if (metadata.format !== image[1] || (metadata.pages ?? 1) !== 1) throw new Error('Unsupported image');
    const { data, info } = await reader.rotate().toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
    payload = new URL(jsQR(pixels, info.width, info.height)?.data);
  } catch {
    throw new AppError('The image must contain a readable UPI payment QR.', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  const params = payload.searchParams;
  const payeeUpiId = params.get('pa');
  const payeeName = params.get('pn')?.trim();
  if (payload.protocol !== 'upi:' || payload.host !== 'pay' || payload.username || payload.password
    || !UPI_ID.test(payeeUpiId || '') || !payeeName || payeeName.length > 100
    || params.getAll('pa').length !== 1 || params.getAll('pn').length !== 1) {
    throw new AppError('Use a UPI payment QR that identifies a single recipient.', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  const hasFixedAmount = [...params.getAll('am'), ...params.getAll('mam')]
    .some(amount => !/^0+(?:\.0+)?$/.test(amount));
  if (hasFixedAmount || params.getAll('cu').some(currency => currency.toUpperCase() !== 'INR')) {
    throw new AppError('Use a reusable INR UPI QR that lets customers enter their order total.', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  return { imageUrl, payeeName, payeeUpiId };
}

const qrFields = 'imageUrl payeeName payeeUpiId updatedAt -_id';

function requireDatabase() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError('Payment QR settings are temporarily unavailable.', 503, ERROR_CODES.SERVICE_UNAVAILABLE);
  }
}

async function getQr() {
  requireDatabase();
  return PaymentQr.findById(QR_ID).select(qrFields).lean();
}

async function replaceQr(imageUrl) {
  requireDatabase();
  const qr = await inspectQr(imageUrl);
  return PaymentQr.findOneAndUpdate({ _id: QR_ID }, { $set: qr }, { upsert: true, new: true })
    .select(qrFields).lean();
}

module.exports = { getQr, inspectQr, replaceQr };
