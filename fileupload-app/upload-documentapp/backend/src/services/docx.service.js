/**
 * Word document read/write.
 *
 * Read  : mammoth turns the .docx into plain paragraphs (+ HTML for preview).
 * Write : the `docx` package builds a fresh, valid .docx from those paragraphs.
 *
 * NOTE this is a TEXT-level round trip. Tables, images and rich formatting in
 * the original are not preserved on save. Keeping "save as new" the default in
 * the UI means the user never loses the original by accident.
 */
import fs from 'node:fs/promises';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { resolveStoredPath } from '../config/index.js';

export async function readDocx(record) {
  const absPath = resolveStoredPath(record);
  const [{ value: text }, { value: html, messages }] = await Promise.all([
    mammoth.extractRawText({ path: absPath }),
    mammoth.convertToHtml({ path: absPath }),
  ]);

  return {
    paragraphs: text.split(/\r?\n/),
    html,
    warnings: messages.filter((m) => m.type === 'warning').map((m) => m.message),
  };
}

/** Lines that look like "# Heading" or "## Sub" become real Word headings. */
function toParagraph(line) {
  const heading = /^(#{1,3})\s+(.*)$/.exec(line);
  if (heading) {
    const levels = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3];
    return new Paragraph({ text: heading[2], heading: levels[heading[1].length - 1] });
  }
  return new Paragraph({
    children: [new TextRun({ text: line, size: 22 })], // size is half-points: 22 = 11pt
    spacing: { after: line.trim() ? 120 : 0 },
  });
}

export async function writeDocx(paragraphs, { title } = {}) {
  const lines = Array.isArray(paragraphs) ? paragraphs : String(paragraphs ?? '').split(/\r?\n/);

  const doc = new Document({
    title: title || 'Document',
    sections: [{
      properties: {},
      children: (lines.length ? lines : ['']).map(toParagraph),
    }],
  });

  return Packer.toBuffer(doc);
}

export async function writeDocxToPath(absPath, paragraphs, options) {
  await fs.writeFile(absPath, await writeDocx(paragraphs, options));
}
