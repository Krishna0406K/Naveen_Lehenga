const mongoose = require('mongoose');

const paymentQrSchema = new mongoose.Schema({
  _id: String,
  imageUrl: { type: String, required: true },
  payeeName: { type: String, required: true },
  payeeUpiId: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('PaymentQr', paymentQrSchema);
