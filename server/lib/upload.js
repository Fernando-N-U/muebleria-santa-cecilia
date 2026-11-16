const fs = require('node:fs');
const crypto = require('node:crypto');
const multer = require('multer');
const config = require('../config');

fs.mkdirSync(config.uploadsDir, { recursive: true });

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, config.uploadsDir),
  filename: (req, file, callback) => {
    const extension = EXTENSIONS[file.mimetype] || '.jpg';
    callback(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadBytes },
  fileFilter: (req, file, callback) => {
    if (!EXTENSIONS[file.mimetype]) {
      callback(new Error('Formato de imagen no permitido. Usa JPG, PNG o WEBP.'));
      return;
    }
    callback(null, true);
  }
});

function uploadSingle(field) {
  const middleware = upload.single(field);
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (!error) {
        next();
        return;
      }
      const message =
        error.code === 'LIMIT_FILE_SIZE'
          ? 'La imagen supera el tamaño máximo permitido (6 MB).'
          : error.message;
      res.status(400).json({ error: message });
    });
  };
}

function uploadedPath(file) {
  return file ? `/uploads/${file.filename}` : null;
}

function removeUploaded(file) {
  if (!file?.path) return;
  fs.promises.unlink(file.path).catch(() => {});
}

module.exports = { uploadSingle, uploadedPath, removeUploaded };
