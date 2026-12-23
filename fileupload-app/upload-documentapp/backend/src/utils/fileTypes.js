import path from 'node:path';

export const KIND = {
  IMAGE: 'image',
  PDF: 'pdf',
  DOCX: 'docx',
  OTHER: 'other',
};

/** MIME types we accept on upload, mapped to our internal "kind". */
export const ALLOWED_MIME = {
  'image/png': KIND.IMAGE,
  'image/jpeg': KIND.IMAGE,
  'image/jpg': KIND.IMAGE,
  'image/webp': KIND.IMAGE,
  'image/gif': KIND.IMAGE,
  'image/bmp': KIND.IMAGE,
  'image/tiff': KIND.IMAGE,
  'application/pdf': KIND.PDF,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': KIND.DOCX,
  'application/msword': KIND.DOCX,
};

const EXT_KIND = {
  '.png': KIND.IMAGE, '.jpg': KIND.IMAGE, '.jpeg': KIND.IMAGE,
  '.webp': KIND.IMAGE, '.gif': KIND.IMAGE, '.bmp': KIND.IMAGE,
  '.tif': KIND.IMAGE, '.tiff': KIND.IMAGE,
  '.pdf': KIND.PDF,
  '.docx': KIND.DOCX, '.doc': KIND.DOCX,
};

/**
 * Decide the kind from MIME first, falling back to the extension — browsers
 * sometimes send application/octet-stream for perfectly good .docx files.
 */
export function detectKind(mime, filename) {
  return ALLOWED_MIME[mime] || EXT_KIND[path.extname(filename).toLowerCase()] || KIND.OTHER;
}

export function isAccepted(mime, filename) {
  return detectKind(mime, filename) !== KIND.OTHER;
}

/** Strip directory parts and anything that could escape the storage folder. */
export function safeBaseName(name) {
  return path.basename(String(name)).replace(/[^\w\-. ()\[\]]/g, '_').slice(0, 180) || 'file';
}
