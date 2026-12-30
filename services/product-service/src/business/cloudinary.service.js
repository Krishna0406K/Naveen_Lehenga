const { cloudinary, ALLOWED_FOLDERS, isConfigured } = require('../config/cloudinary');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('product-service:cloudinary');

class CloudinaryService {
  async uploadImage(fileBuffer, folder = 'ecommerce/general') {
    if (!ALLOWED_FOLDERS.includes(folder)) {
      throw new AppError(`Folder '${folder}' is not in the allowed Cloudinary folders list`, 400, ERROR_CODES.BAD_REQUEST);
    }

    if (!isConfigured()) {
      logger.warn('Cloudinary not configured. Generating simulated image metadata for testing');
      const fakeId = `mock_${Date.now()}`;
      return {
        url: `https://res.cloudinary.com/demo/image/upload/sample.jpg`,
        publicId: `${folder}/${fakeId}`,
        width: 800,
        height: 1200,
        format: 'jpg'
      };
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          format: 'webp',
          transformation: [
            { width: 1600, height: 2400, crop: 'limit' },
            { quality: 'auto:good', fetch_format: 'auto' }
          ],
          eager: [
            { format: 'avif', quality: 'auto:good', width: 1600, height: 2400, crop: 'limit' },
            { format: 'webp', quality: 'auto:good', width: 1600, height: 2400, crop: 'limit' }
          ],
          eager_async: true
        },
        (error, result) => {
          if (error) {
            logger.error({ err: error.message }, 'Cloudinary upload failed');
            return reject(new AppError('Image upload to Cloudinary failed: ' + error.message, 502, ERROR_CODES.BAD_GATEWAY));
          }

          const optimizedUrl = result.secure_url.includes('/upload/')
            ? result.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_1200/')
            : result.secure_url;

          resolve({
            url: optimizedUrl,
            rawUrl: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes
          });
        }
      );

      uploadStream.end(fileBuffer);
    });
  }

  async deleteImage(publicId) {
    if (!publicId) return;

    if (!isConfigured()) {
      logger.info({ publicId }, 'Mock deleting Cloudinary image');
      return { result: 'ok' };
    }

    try {
      const result = await cloudinary.uploader.destroy(publicId);
      logger.info({ publicId, result }, 'Cloudinary image deleted');
      return result;
    } catch (err) {
      logger.error({ err: err.message, publicId }, 'Failed to delete image from Cloudinary');
      throw new AppError('Failed to remove image from storage', 500, ERROR_CODES.INTERNAL_ERROR);
    }
  }
}

module.exports = new CloudinaryService();
