import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from '../config/index.js';
import { isAccepted, safeBaseName } from '../utils/fileTypes.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Files land in storage/uploads under a UUID name. We never trust the
 * client-supplied filename on disk — it is kept only as display metadata.
 */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.paths.uploads),
  filename: (_req, file, cb) => {
    const ext = path.extname(safeBaseName(file.originalname)).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  if (!isAccepted(file.mimetype, file.originalname)) {
    return cb(ApiError.unsupported(
      `"${file.originalname}" is not an accepted type. Allowed: images, PDF, Word (.doc/.docx).`,
    ));
  }
  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSizeBytes,
    files: config.maxFilesPerUpload,
  },
});
