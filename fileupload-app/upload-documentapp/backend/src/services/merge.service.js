/** Merge many files (any supported type) into one PDF, in the order given. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { config } from '../config/index.js';
import { toPdfBytes } from './convert.service.js';
import * as store from './store.service.js';
import { ApiError } from '../utils/ApiError.js';
import { KIND, safeBaseName } from '../utils/fileTypes.js';

export async function mergeFiles(fileIds, outputName = 'merged.pdf') {
  if (!Array.isArray(fileIds) || fileIds.length < 2) {
    throw ApiError.badRequest('Pick at least two files to merge.');
  }

  // Fetch records in the EXACT order the client asked for — order is the feature.
  const records = [];
  for (const id of fileIds) {
    const record = await store.getFile(id);
    if (!record) throw ApiError.notFound(`File ${id} not found.`);
    records.push(record);
  }

  const merged = await PDFDocument.create();
  const report = [];

  for (const record of records) {
    const bytes = await toPdfBytes(record);
    const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
    report.push({ id: record.id, name: record.originalName, pages: pages.length });
  }

  merged.setTitle(outputName);
  merged.setProducer('upload-documentapp');
  merged.setCreationDate(new Date());

  const storedName = `${randomUUID()}.pdf`;
  await fs.mkdir(config.paths.outputs, { recursive: true });
  await fs.writeFile(path.join(config.paths.outputs, storedName), await merged.save());

  let finalName = safeBaseName(outputName);
  if (!finalName.toLowerCase().endsWith('.pdf')) finalName += '.pdf';

  const record = await store.addFile({
    storedName,
    originalName: finalName,
    mime: 'application/pdf',
    kind: KIND.PDF,
    bucket: 'outputs',
    origin: 'merge',
    sourceIds: fileIds,
  });

  return { file: record, report, totalPages: merged.getPageCount() };
}
