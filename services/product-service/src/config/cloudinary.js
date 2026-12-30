const cloudinary = require('cloudinary').v2;
const env = require('./env');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('product-service:cloudinary');

if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });
  logger.info('Cloudinary configured with cloud: %s', env.CLOUDINARY_CLOUD_NAME);
} else {
  logger.warn('Cloudinary credentials incomplete. Uploads will run in mock/local mode.');
}

const ALLOWED_FOLDERS = [
  'ecommerce/sarees',
  'ecommerce/kurtis',
  'ecommerce/suits',
  'ecommerce/fulkari',
  'ecommerce/wedding',
  'ecommerce/lehenga',
  'ecommerce/general'
];

module.exports = {
  cloudinary,
  ALLOWED_FOLDERS,
  isConfigured: () => Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET)
};
