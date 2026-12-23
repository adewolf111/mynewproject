import * as store from '../services/store.service.js';
import { getPdfInfo, applyPdfEdits } from '../services/pdf.service.js';
import { getImageInfo, applyImageEdits } from '../services/image.service.js';
import { readDocx, writeDocx } from '../services/docx.service.js';
import { saveResult } from '../services/save.service.js';
import { KIND } from '../utils/fileTypes.js';
import { ApiError } from '../utils/ApiError.js';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

async function mustFindOfKind(id, kind) {
  const record = await store.getFile(id);
  if (!record) throw ApiError.notFound(`File ${id} not found.`);
  if (record.kind !== kind) {
    throw ApiError.badRequest(`"${record.originalName}" is a ${record.kind} file; this editor handles ${kind} files.`);
  }
  return record;
}

/* ---------------------------------- PDF ---------------------------------- */

export async function pdfInfo(req, res) {
  const record = await mustFindOfKind(req.params.id, KIND.PDF);
  res.json({ file: record, ...(await getPdfInfo(record)) });
}

export async function editPdf(req, res) {
  const record = await mustFindOfKind(req.params.id, KIND.PDF);
  const { saveAsNew = true, ...plan } = req.body || {};

  const bytes = await applyPdfEdits(record, plan);
  const file = await saveResult({
    bytes, source: record, saveAsNew,
    ext: '.pdf', mime: 'application/pdf', kind: KIND.PDF,
  });

  res.json({ file, savedAsNew: Boolean(saveAsNew) });
}

/* --------------------------------- IMAGE --------------------------------- */

export async function imageInfo(req, res) {
  const record = await mustFindOfKind(req.params.id, KIND.IMAGE);
  res.json({ file: record, ...(await getImageInfo(record)) });
}

export async function editImage(req, res) {
  const record = await mustFindOfKind(req.params.id, KIND.IMAGE);
  const { saveAsNew = true, ...ops } = req.body || {};

  const { buffer, mime, ext } = await applyImageEdits(record, ops);
  const file = await saveResult({
    bytes: buffer, source: record, saveAsNew,
    ext, mime, kind: KIND.IMAGE,
  });

  res.json({ file, savedAsNew: Boolean(saveAsNew) });
}

/* ---------------------------------- DOCX --------------------------------- */

export async function docxText(req, res) {
  const record = await mustFindOfKind(req.params.id, KIND.DOCX);
  res.json({ file: record, ...(await readDocx(record)) });
}

export async function editDocx(req, res) {
  const record = await mustFindOfKind(req.params.id, KIND.DOCX);
  const { paragraphs, saveAsNew = true } = req.body || {};
  if (paragraphs == null) throw ApiError.badRequest('Send the edited text as "paragraphs" (array of lines or a string).');

  const buffer = await writeDocx(paragraphs, { title: record.originalName });
  const file = await saveResult({
    bytes: buffer, source: record, saveAsNew,
    ext: '.docx', mime: DOCX_MIME, kind: KIND.DOCX,
  });

  res.json({ file, savedAsNew: Boolean(saveAsNew) });
}
