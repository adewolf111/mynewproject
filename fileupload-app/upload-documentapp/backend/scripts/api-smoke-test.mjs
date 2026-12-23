/**
 * End-to-end API check. Start the server, then:  npm run test:api
 * Exercises: upload -> list -> convert -> merge -> pdf edit -> image edit -> docx edit -> download -> delete
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.API || 'http://localhost:5000/api';
const SAMPLES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples');
let pass = 0, fail = 0;

function check(label, condition, extra = '') {
  if (condition) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; console.log(`  FAIL  ${label} ${extra}`); }
}

async function json(method, url, body) {
  const res = await fetch(BASE + url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

/* 0. health */
const health = await json('GET', '/health');
check('health responds ok', health.data.status === 'ok', JSON.stringify(health.data));

/* 1. upload all three sample types at once */
const form = new FormData();
for (const name of ['sample-image.png', 'sample-report.pdf', 'sample-notes.docx']) {
  const buf = await fs.readFile(path.join(SAMPLES, name));
  form.append('files', new Blob([buf]), name);
}
const up = await fetch(BASE + '/files', { method: 'POST', body: form });
const upData = await up.json();
check('upload returns 201', up.status === 201, JSON.stringify(upData));
check('upload stored 3 files', upData.files?.length === 3);

const byName = Object.fromEntries((upData.files || []).map((f) => [f.originalName, f]));
const img = byName['sample-image.png'];
const pdf = byName['sample-report.pdf'];
const docx = byName['sample-notes.docx'];
check('image kind detected', img?.kind === 'image', img?.kind);
check('pdf kind detected', pdf?.kind === 'pdf', pdf?.kind);
check('docx kind detected', docx?.kind === 'docx', docx?.kind);

/* 2. rejection of an unsupported type */
const badForm = new FormData();
badForm.append('files', new Blob([Buffer.from('#!/bin/sh\necho hi')]), 'script.sh');
const bad = await fetch(BASE + '/files', { method: 'POST', body: badForm });
check('unsupported type rejected with 415', bad.status === 415, String(bad.status));

/* 3. list */
const list = await json('GET', '/files');
check('list includes uploads', list.data.files.length >= 3);

/* 4. convert docx -> pdf */
const conv = await json('POST', `/files/${docx.id}/to-pdf`);
check('docx converted to pdf', conv.status === 201 && conv.data.file.kind === 'pdf', JSON.stringify(conv.data));

/* 5. merge image + pdf + docx, in that order */
const merged = await json('POST', '/merge', {
  fileIds: [img.id, pdf.id, docx.id],
  outputName: 'combined',
});
check('merge returns 201', merged.status === 201, JSON.stringify(merged.data));
check('merge names output .pdf', merged.data.file?.originalName === 'combined.pdf', merged.data.file?.originalName);
check('merge total pages = 1 + 3 + docx pages', merged.data.totalPages >= 5, String(merged.data.totalPages));
check('merge records provenance', merged.data.file?.sourceIds?.length === 3);

/* 6. refuse a one-file merge */
const badMerge = await json('POST', '/merge', { fileIds: [img.id] });
check('single-file merge rejected', badMerge.status === 400, String(badMerge.status));

/* 7. pdf info + edit: delete page 2, reverse the rest, rotate, stamp */
const info = await json('GET', `/edit/pdf/${pdf.id}/info`);
check('pdf info reports 3 pages', info.data.pageCount === 3, String(info.data.pageCount));

const pdfEdit = await json('POST', `/edit/pdf/${pdf.id}`, {
  deletePages: [1],
  pageOrder: [2, 0],
  rotatePages: { 0: 90 },
  stamps: [{ page: 0, text: 'DRAFT', x: 200, y: 400, size: 48 }],
  saveAsNew: true,
});
check('pdf edit saved as new', pdfEdit.status === 200 && pdfEdit.data.file.id !== pdf.id);
const editedInfo = await json('GET', `/edit/pdf/${pdfEdit.data.file.id}/info`);
check('edited pdf has 2 pages', editedInfo.data.pageCount === 2, String(editedInfo.data.pageCount));
check('rotation applied', editedInfo.data.pages?.some((p) => p.rotation === 90), JSON.stringify(editedInfo.data.pages));

/* 8. image edit: crop + rotate + grayscale + format change, overwrite in place */
const imgInfo = await json('GET', `/edit/image/${img.id}/info`);
check('image info 1200x800', imgInfo.data.width === 1200 && imgInfo.data.height === 800);

const imgEdit = await json('POST', `/edit/image/${img.id}`, {
  crop: { left: 100, top: 100, width: 600, height: 400 },
  rotate: 90,
  grayscale: true,
  format: 'jpeg',
  quality: 80,
  saveAsNew: false,
});
check('image edit overwrote in place', imgEdit.data.file?.id === img.id, JSON.stringify(imgEdit.data));
check('image extension switched to .jpg', imgEdit.data.file?.ext === '.jpg', imgEdit.data.file?.ext);
check('image version bumped', imgEdit.data.file?.version === 2, String(imgEdit.data.file?.version));
const imgInfo2 = await json('GET', `/edit/image/${img.id}/info`);
check('crop+rotate gives 400x600', imgInfo2.data.width === 400 && imgInfo2.data.height === 600,
  `${imgInfo2.data.width}x${imgInfo2.data.height}`);

/* 9. out-of-bounds crop rejected */
const badCrop = await json('POST', `/edit/image/${img.id}`, { crop: { left: 0, top: 0, width: 99999, height: 10 } });
check('out-of-bounds crop rejected', badCrop.status === 400, String(badCrop.status));

/* 10. docx read + write back */
const text = await json('GET', `/edit/docx/${docx.id}/text`);
check('docx text extracted', text.data.paragraphs?.some((p) => p.includes('Quarterly Notes')), JSON.stringify(text.data.paragraphs));
check('docx html produced', typeof text.data.html === 'string' && text.data.html.includes('<'));

const docxEdit = await json('POST', `/edit/docx/${docx.id}`, {
  paragraphs: ['# Edited Heading', 'A brand new paragraph written by the test.'],
  saveAsNew: false,
});
check('docx saved back in place', docxEdit.data.file?.id === docx.id, JSON.stringify(docxEdit.data));
const text2 = await json('GET', `/edit/docx/${docx.id}/text`);
check('docx round-trip kept the new text',
  text2.data.paragraphs?.some((p) => p.includes('brand new paragraph')), JSON.stringify(text2.data.paragraphs));

/* 11. wrong editor for the type */
const wrongEditor = await json('POST', `/edit/pdf/${img.id}`, {});
check('pdf editor refuses an image', wrongEditor.status === 400, String(wrongEditor.status));

/* 12. download + raw stream */
const dl = await fetch(`${BASE}/files/${merged.data.file.id}/download`);
const dlBuf = Buffer.from(await dl.arrayBuffer());
check('download returns a real PDF', dlBuf.subarray(0, 5).toString() === '%PDF-', dlBuf.subarray(0, 8).toString());
check('download sets attachment header',
  /attachment/i.test(dl.headers.get('content-disposition') || ''), dl.headers.get('content-disposition'));

const raw = await fetch(`${BASE}/files/${img.id}/raw`);
check('raw stream is inline', /inline/i.test(raw.headers.get('content-disposition') || ''));
check('raw stream content-type matches', raw.headers.get('content-type') === 'image/jpeg', raw.headers.get('content-type'));

/* 13. 404s */
check('unknown file is 404', (await json('GET', '/files/does-not-exist')).status === 404);
check('unknown route is 404', (await json('GET', '/nope')).status === 404);

/* 14. delete */
const del = await json('DELETE', `/files/${conv.data.file.id}`);
check('delete works', del.status === 200 && del.data.deleted === conv.data.file.id);
check('deleted file is gone', (await json('GET', `/files/${conv.data.file.id}`)).status === 404);

console.log(`\n  ${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
