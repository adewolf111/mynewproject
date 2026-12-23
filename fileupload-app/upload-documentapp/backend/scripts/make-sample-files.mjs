/**
 * Dev helper: generates one sample image, PDF and Word file so you can test
 * upload / merge / edit without hunting for files.
 *
 *   npm run samples      -> writes into backend/samples/
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Document, Packer, Paragraph, HeadingLevel } from 'docx';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples');
await fs.mkdir(OUT, { recursive: true });

// 1. An image
await sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: 37, g: 99, b: 235 } } })
  .composite([{
    input: Buffer.from(
      `<svg width="1200" height="800"><text x="60" y="420" font-size="96" font-family="Arial" fill="white">sample image</text></svg>`,
    ),
  }])
  .png()
  .toFile(path.join(OUT, 'sample-image.png'));

// 2. A three-page PDF
const pdf = await PDFDocument.create();
const font = await pdf.embedFont(StandardFonts.HelveticaBold);
['Page One', 'Page Two', 'Page Three'].forEach((label, i) => {
  const page = pdf.addPage([595.28, 841.89]);
  page.drawText(label, { x: 60, y: 740, size: 36, font, color: rgb(0.1, 0.2, 0.5) });
  page.drawText(`This is page ${i + 1} of the sample PDF.`, { x: 60, y: 690, size: 14, font });
});
await fs.writeFile(path.join(OUT, 'sample-report.pdf'), await pdf.save());

// 3. A Word document
const doc = new Document({
  sections: [{
    children: [
      new Paragraph({ text: 'Quarterly Notes', heading: HeadingLevel.HEADING_1 }),
      new Paragraph('First paragraph with a reasonable amount of text so word wrapping is visible when this document is converted to PDF.'),
      new Paragraph(''),
      new Paragraph('Second paragraph with an em dash — and “smart quotes” to prove the character sanitiser works.'),
    ],
  }],
});
await fs.writeFile(path.join(OUT, 'sample-notes.docx'), await Packer.toBuffer(doc));

console.log('Samples written to', OUT);
