'use strict';

const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../utils/errors');

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_EXTENSIONS = Object.freeze({
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
});

const UPLOAD_ROOT = path.resolve(
  __dirname,
  '..',
  '..',
  process.env.UPLOAD_DIR || 'uploads'
);

if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

/**
 * Storage adapter abstraction so local disk storage can be swapped with S3/Cloudinary
 * without changing upload controllers or routes.
 */
const localStorageAdapter = {
  name: 'local',
  multerStorage: multer.diskStorage({
    destination(_req, _file, cb) {
      cb(null, UPLOAD_ROOT);
    },
    filename(_req, file, cb) {
      const ext = ALLOWED_MIME_EXTENSIONS[file.mimetype];
      if (!ext) {
        return cb(new AppError('Unsupported image type. Allowed: jpeg, png, webp, gif', { statusCode: 400, errCode: 2 }));
      }
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  getPublicUrl(file) {
    return `/uploads/${file.filename}`;
  },
};

function fileFilter(_req, file, cb) {
  if (ALLOWED_MIME_EXTENSIONS[file.mimetype]) {
    return cb(null, true);
  }
  return cb(
    new AppError('Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed.', {
      statusCode: 400,
      errCode: 2,
    })
  );
}

const uploadImageMiddleware = multer({
  storage: localStorageAdapter.multerStorage,
  limits: {
    fileSize: MAX_UPLOAD_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});

module.exports = {
  UPLOAD_ROOT,
  MAX_UPLOAD_SIZE_BYTES,
  ALLOWED_MIME_EXTENSIONS,
  storageAdapter: localStorageAdapter,
  uploadImageMiddleware,
};
