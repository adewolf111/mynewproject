import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { config } from '../config/index.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `No route for ${req.method} ${req.originalUrl}`));
}

/* eslint-disable-next-line no-unused-vars -- Express needs the 4-arg shape */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const map = {
      LIMIT_FILE_SIZE: `File too large. Maximum is ${config.maxFileSizeBytes / 1024 / 1024}MB.`,
      LIMIT_FILE_COUNT: `Too many files. Maximum is ${config.maxFilesPerUpload} per upload.`,
      LIMIT_UNEXPECTED_FILE: 'Unexpected form field — upload files under the "files" field.',
    };
    return res.status(400).json({ error: map[err.code] || err.message, code: err.code });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
}
