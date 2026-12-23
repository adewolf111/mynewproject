import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

export const config = {
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_MB || 25) * 1024 * 1024,
  maxFilesPerUpload: Number(process.env.MAX_FILES_PER_UPLOAD || 20),
  paths: {
    root: ROOT,
    storage: path.join(ROOT, 'storage'),
    uploads: path.join(ROOT, 'storage', 'uploads'),
    outputs: path.join(ROOT, 'storage', 'outputs'),
    db: path.join(ROOT, 'storage', 'db.json'),
  },
};

/** Resolve the absolute path of a stored file from its record. */
export function resolveStoredPath(record) {
  return path.join(config.paths[record.bucket], record.storedName);
}
