'use strict';

const { storageAdapter } = require('../config/upload');

function handleUploadImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        errCode: 1,
        errMessage: 'No image file provided (expected multipart field "file")',
      });
    }

    const url = storageAdapter.getPublicUrl(req.file);
    return res.status(201).json({
      errCode: 0,
      errMessage: 'OK',
      url,
      file: {
        filename: req.file.filename,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  handleUploadImage,
};
