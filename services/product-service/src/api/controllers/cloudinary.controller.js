const cloudinaryService = require('../../business/cloudinary.service');
const { asyncHandler, sendSuccess, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No image file uploaded', 400, ERROR_CODES.BAD_REQUEST);
  }

  const { folder } = req.body;
  const targetFolder = folder || 'ecommerce/general';

  const result = await cloudinaryService.uploadImage(req.file.buffer, targetFolder);
  return sendSuccess(res, { image: result }, 'Image uploaded successfully to Cloudinary', 201);
});

const deleteImage = asyncHandler(async (req, res) => {
  const { publicId } = req.body;
  if (!publicId) {
    throw new AppError('publicId is required to delete an image', 400, ERROR_CODES.BAD_REQUEST);
  }

  const result = await cloudinaryService.deleteImage(publicId);
  return sendSuccess(res, { result }, 'Image deleted successfully from Cloudinary');
});

module.exports = {
  uploadImage,
  deleteImage
};
