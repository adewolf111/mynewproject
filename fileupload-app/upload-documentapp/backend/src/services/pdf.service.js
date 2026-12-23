/** PDF page surgery: inspect, delete, reorder, rotate, stamp text. */
import fs from 'node:fs/promises';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { resolveStoredPath } from '../config/index.js';
import { ApiError } from '../utils/ApiError.js';

async function load(record) {
  const bytes = await fs.readFile(resolveStoredPath(record));
  return PDFDocument.load(bytes, { ignoreEncryption: true });
}

export async function getPdfInfo(record) {
  const pdf = await load(record);
  return {
    pageCount: pdf.getPageCount(),
    pages: pdf.getPages().map((p, index) => ({
      index,
      number: index + 1,
      width: Math.round(p.getWidth()),
      height: Math.round(p.getHeight()),
      rotation: p.getRotation().angle,
    })),
  };
}

/**
 * Apply an edit plan and return the new PDF bytes.
 *
 * @param {object} record
 * @param {object} plan
 * @param {number[]} [plan.deletePages]  zero-based indexes to drop
 * @param {number[]} [plan.pageOrder]    zero-based indexes, the new order (applied after deletes)
 * @param {Record<number,number>} [plan.rotatePages]  {pageIndex: degrees} relative rotation
 * @param {Array}  [plan.stamps]         [{page, text, x, y, size, color}]
 */
export async function applyPdfEdits(record, plan = {}) {
  const source = await load(record);
  const total = source.getPageCount();

  const deleted = new Set((plan.deletePages || []).map(Number).filter((n) => n >= 0 && n < total));
  if (deleted.size >= total) throw ApiError.badRequest('You cannot delete every page.');

  let order = (plan.pageOrder || source.getPageIndices())
    .map(Number)
    .filter((i) => Number.isInteger(i) && i >= 0 && i < total && !deleted.has(i));

  // Anything the client forgot to mention keeps its original position at the end.
  for (const i of source.getPageIndices()) {
    if (!deleted.has(i) && !order.includes(i)) order.push(i);
  }
  if (!order.length) throw ApiError.badRequest('The resulting document would have no pages.');

  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, order);

  const rotations = plan.rotatePages || {};
  copied.forEach((page, newIndex) => {
    const originalIndex = order[newIndex];
    const delta = Number(rotations[originalIndex] ?? rotations[newIndex] ?? 0);
    if (delta) {
      const next = (page.getRotation().angle + delta) % 360;
      page.setRotation(degrees(next < 0 ? next + 360 : next));
    }
    out.addPage(page);
  });

  if (plan.stamps?.length) {
    const font = await out.embedFont(StandardFonts.HelveticaBold);
    const pages = out.getPages();
    for (const stamp of plan.stamps) {
      const page = pages[Number(stamp.page) || 0];
      if (!page) continue;
      const size = Number(stamp.size) || 14;
      page.drawText(String(stamp.text ?? '').slice(0, 300), {
        x: Number(stamp.x) || 40,
        y: Number(stamp.y) || 40,
        size,
        font,
        color: rgb(...(stamp.color || [0.85, 0.12, 0.12])),
        opacity: stamp.opacity ?? 1,
      });
    }
  }

  out.setProducer('upload-documentapp');
  out.setModificationDate(new Date());
  return out.save();
}
