/**
 * Normalisation layer: turn ANY supported file into PDF bytes.
 *
 * This is what makes "merge an image with a Word file with a PDF" possible —
 * merging only ever has to deal with PDFs.
 */
import fs from 'node:fs/promises';
import sharp from 'sharp';
import mammoth from 'mammoth';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { KIND } from '../utils/fileTypes.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveStoredPath } from '../config/index.js';

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 56; // ~2cm

/** Helvetica is WinAnsi-only; swap the common typographic characters, drop the rest. */
function toWinAnsi(text) {
  return String(text)
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[–—−]/g, '-')
    .replace(/…/g, '...')
    .replace(/ /g, ' ')
    .replace(/[•●]/g, '-')
    .replace(/\t/g, '    ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
}

/** Greedy word-wrap measured with the real font metrics. */
function wrapLine(text, font, size, maxWidth) {
  const words = toWinAnsi(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [''];

  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    // A single word longer than the line: hard-break it character by character.
    if (font.widthOfTextAtSize(word, size) > maxWidth) {
      let chunk = '';
      for (const ch of word) {
        if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth) {
          lines.push(chunk);
          chunk = ch;
        } else chunk += ch;
      }
      current = chunk;
    } else current = word;
  }
  if (current) lines.push(current);
  return lines;
}

/** Lay plain paragraphs out onto A4 pages. Used for DOCX and for text stamps. */
export async function paragraphsToPdfBytes(paragraphs, { title } = {}) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const size = 11;
  const leading = size * 1.45;
  const usableWidth = A4.width - MARGIN * 2;

  let page = pdf.addPage([A4.width, A4.height]);
  let y = A4.height - MARGIN;

  const newPageIfNeeded = (needed) => {
    if (y - needed >= MARGIN) return;
    page = pdf.addPage([A4.width, A4.height]);
    y = A4.height - MARGIN;
  };

  if (title) {
    const heading = toWinAnsi(title);
    page.drawText(heading, { x: MARGIN, y: y - 16, size: 16, font: bold, color: rgb(0.1, 0.1, 0.1) });
    y -= 16 + leading * 1.6;
  }

  for (const paragraph of paragraphs.length ? paragraphs : ['']) {
    if (!String(paragraph).trim()) {
      y -= leading; // blank line = paragraph spacing
      newPageIfNeeded(leading);
      continue;
    }
    for (const line of wrapLine(paragraph, font, size, usableWidth)) {
      newPageIfNeeded(leading);
      page.drawText(line, { x: MARGIN, y: y - size, size, font, color: rgb(0.12, 0.12, 0.12) });
      y -= leading;
    }
    y -= leading * 0.4;
  }

  return pdf.save();
}

/** One image -> a one-page PDF, scaled to fit A4 (landscape if the image is wide). */
async function imageToPdfBytes(absPath) {
  // Re-encode through sharp so GIF/BMP/TIFF/WebP all arrive as PNG, which pdf-lib embeds.
  const png = await sharp(absPath).rotate().png().toBuffer();
  const meta = await sharp(png).metadata();

  const pdf = await PDFDocument.create();
  const landscape = meta.width > meta.height;
  const pageW = landscape ? A4.height : A4.width;
  const pageH = landscape ? A4.width : A4.height;
  const page = pdf.addPage([pageW, pageH]);

  const embedded = await pdf.embedPng(png);
  const scale = Math.min(
    (pageW - MARGIN) / embedded.width,
    (pageH - MARGIN) / embedded.height,
    1,
  );
  const w = embedded.width * scale;
  const h = embedded.height * scale;
  page.drawImage(embedded, { x: (pageW - w) / 2, y: (pageH - h) / 2, width: w, height: h });

  return pdf.save();
}

async function docxToPdfBytes(absPath, displayName) {
  const { value } = await mammoth.extractRawText({ path: absPath });
  const paragraphs = value.split(/\r?\n/);
  return paragraphsToPdfBytes(paragraphs, { title: displayName });
}

/**
 * @param {object} record a store record
 * @returns {Promise<Uint8Array>} PDF bytes for that file
 */
export async function toPdfBytes(record) {
  const absPath = resolveStoredPath(record);

  switch (record.kind) {
    case KIND.PDF:
      return fs.readFile(absPath);
    case KIND.IMAGE:
      return imageToPdfBytes(absPath);
    case KIND.DOCX:
      return docxToPdfBytes(absPath, record.originalName);
    default:
      throw ApiError.unsupported(`Cannot convert "${record.originalName}" (${record.kind}) to PDF.`);
  }
}
