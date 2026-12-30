const auth = require('./auth.schema');
const product = require('./product.schema');
const order = require('./order.schema');
const payment = require('./payment.schema');

module.exports = {
  ...auth,
  ...product,
  ...order,
  ...payment,
  schemas: {
    auth,
    product,
    order,
    payment
  }
};
