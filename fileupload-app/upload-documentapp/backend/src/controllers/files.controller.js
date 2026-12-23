import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import * as store from '../services/store.service.js';
import { toPdfBytes } from '../services/convert.service.js';
import { saveResult } from '../services/save.service.js';
import { resolveStoredPath } from '../config/index.js';
import { detectKind, KIND, safeBaseName } from '../utils/fileTypes.js';
import { ApiError } from '../utils/ApiError.js';

/** Load a record or throw a clean 404 — used by almost every route below. */
async function mustFind(id) {
  const record = await store.getFile(id);
  if (!record) throw ApiError.notFound(`File ${id} not found.`);
  return record;
}

export async function uploadFiles(req, res) {
  if (!req.files?.length) throw ApiError.badRequest('No files received. Send them under the "files" field.');

  const created = [];
  for (const file of req.files) {
    created.push(await store.addFile({
      storedName: file.filename,
      originalName: safeBaseName(file.originalname),
      mime: file.mimetype,
      kind: detectKind(file.mimetype, file.originalname),
      bucket: 'uploads',
      origin: 'upload',
    }));
  }

  res.status(201).json({ files: created, count: created.length });
}

export async function listFiles(_req, res) {
  res.json({ files: await store.listFiles() });
}

export async function getFile(req, res) {
  res.json({ file: await mustFind(req.params.id) });
}

/** Inline stream — what the preview pane and <img>/<iframe> tags point at. */
export async function streamFile(req, res) {
  const record = await mustFind(req.params.id);
  res.setHeader('Content-Type', record.mime);
  res.setHeader('Content-Length', record.size);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(record.originalName)}"`);
  res.setHeader('Cache-Control', 'no-cache');
  fs.createReadStream(resolveStoredPath(record)).pipe(res);
}

/** Same bytes, but as an attachment so the browser saves instead of rendering. */
export async function downloadFile(req, res) {
  const record = await mustFind(req.params.id);
  res.download(resolveStoredPath(record), record.originalName);
}

export async function convertToPdf(req, res) {
  const record = await mustFind(req.params.id);
  if (record.kind === KIND.PDF) return res.json({ file: record, alreadyPdf: true });

  const bytes = await toPdfBytes(record);
  const file = await saveResult({
    bytes,
    source: record,
    saveAsNew: true,
    ext: '.pdf',
    mime: 'application/pdf',
    kind: KIND.PDF,
    origin: 'convert',
    suffix: '(pdf)',
  });

  res.status(201).json({ file });
}

export async function deleteFile(req, res) {
  await mustFind(req.params.id);
  const removed = await store.removeFile(req.params.id);
  res.json({ deleted: removed.id, name: removed.originalName });
}

export { mustFind, randomUUID };
