/**
 * The one place that answers: "save back over the original, or save a copy?"
 *
 * Both edit controllers and the converter go through here, so the versioning
 * and provenance rules stay identical everywhere.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config, resolveStoredPath } from '../config/index.js';
import * as store from './store.service.js';

/** "report.pdf" + ".docx" -> "report.docx";  "report" + ".pdf" -> "report.pdf" */
function swapExtension(name, ext) {
  return `${path.basename(name, path.extname(name))}${ext}`;
}

/** "report.pdf" -> "report (edited).pdf" */
function suffixName(name, suffix) {
  const ext = path.extname(name);
  return `${path.basename(name, ext)} ${suffix}${ext}`;
}

/**
 * @param {object} options
 * @param {Buffer|Uint8Array} options.bytes   the new file contents
 * @param {object} options.source             the record we edited
 * @param {boolean} options.saveAsNew         true = new record, false = overwrite
 * @param {string} options.ext                e.g. '.pdf'
 * @param {string} options.mime
 * @param {string} options.kind
 * @param {string} [options.origin='edit']
 * @param {string} [options.suffix='(edited)'] applied to the copy's display name
 * @param {string} [options.name]             explicit display name, wins over suffix
 */
export async function saveResult({
  bytes, source, saveAsNew, ext, mime, kind,
  origin = 'edit', suffix = '(edited)', name,
}) {
  const buffer = Buffer.from(bytes);

  if (saveAsNew) {
    const storedName = `${randomUUID()}${ext}`;
    await fs.mkdir(config.paths.outputs, { recursive: true });
    await fs.writeFile(path.join(config.paths.outputs, storedName), buffer);

    return store.addFile({
      storedName,
      originalName: name || suffixName(swapExtension(source.originalName, ext), suffix),
      mime,
      kind,
      bucket: 'outputs',
      origin,
      sourceIds: [source.id],
    });
  }

  // Overwrite in place. If the format changed we must also change the stored
  // filename, so remove the old bytes and point the record at the new file.
  const extChanged = source.ext !== ext;
  const storedName = extChanged ? `${path.basename(source.storedName, source.ext)}${ext}` : source.storedName;
  const absPath = path.join(config.paths[source.bucket], storedName);

  await fs.writeFile(absPath, buffer);
  if (extChanged) await fs.rm(resolveStoredPath(source), { force: true });

  return store.updateFile(source.id, {
    storedName,
    ext,
    mime,
    kind,
    originalName: name || (extChanged ? swapExtension(source.originalName, ext) : source.originalName),
  });
}
