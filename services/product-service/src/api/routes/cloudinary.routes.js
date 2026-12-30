const express = require('express');
const multer = require('multer');
const cloudinaryController = require('../controllers/cloudinary.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const router = express.Router();

// Memory storage for multer so bytes can be streamed to Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (allowedMime.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG and WEBP images are supported', 400, ERROR_CODES.BAD_REQUEST), false);
    }
  }
});

router.post(
  '/upload',
  authenticate,
  authorize('admin', 'superadmin'),
  upload.single('image'),
  cloudinaryController.uploadImage
);

router.delete(
  '/',
  authenticate,
  authorize('admin', 'superadmin'),
  cloudinaryController.deleteImage
);

module.exports = router;
