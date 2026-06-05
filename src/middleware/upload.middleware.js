const multer = require('multer');

const fileFilter = (_req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

module.exports = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize:
      parseInt(process.env.MAX_FILE_SIZE_MB || '20') * 1024 * 1024,
  },
});