const logger        = require('../utils/logger');
const { sendError } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  logger.error(`${req.method} ${req.originalUrl} — ${err.message}`);

  if (err.code === 'LIMIT_FILE_SIZE')
    return sendError(res, `File too large. Max: ${process.env.MAX_FILE_SIZE_MB || 20}MB`, 413);
  if (err.message === 'Only PDF files are allowed')
    return sendError(res, err.message, 415);
  if (err.isJoi)
    return sendError(res, 'Validation error', 422, err.details.map(d => d.message));
  if (err.code === 'ER_DUP_ENTRY')
    return sendError(res, 'Duplicate entry', 409);

  const status  = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'Internal server error' : err.message;

  return sendError(res, message, status);
};

const notFound = (req, res) =>
  sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);

module.exports = { errorHandler, notFound };