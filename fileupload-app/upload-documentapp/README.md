# upload-documentapp

Upload images, PDFs and Word documents. Merge them into one PDF, edit them,
save the change back or as a copy, and download the result.

```
upload-documentapp/
├── backend/      Node.js + Express API  (port 5000)
├── frontend/     React + Bootstrap + Tailwind  (port 5173)
└── docs/
    └── DEVELOPMENT-PLAN.md    the staged plan this was built from
```

## Quick start

Two terminals.

```bash
# terminal 1 — API
cd backend
npm install
npm run dev            # http://localhost:5000/api/health

# terminal 2 — UI
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Open **http://localhost:5173**.

No test files handy? `cd backend && npm run samples` writes a sample image,
PDF and Word document into `backend/samples/`.

## What it does

| Feature | Where | How it works |
|---|---|---|
| **Upload** | Library page | Drag-and-drop or browse, many at once, with a progress bar. Server validates the MIME type and stores the bytes under a UUID. |
| **Preview** | View button | Images inline, PDFs in the browser's own viewer, Word rendered to HTML by mammoth. |
| **Merge** | Merge page | Each file is converted to PDF pages, then joined. Drag the rows to set the order. |
| **Edit an image** | Edit → image | Crop, rotate, flip, resize, brightness/saturation/blur, grayscale, sharpen, format change. Live CSS preview; sharp does the real render on save. |
| **Edit a PDF** | Edit → PDF | Reorder pages by dragging real page thumbnails, rotate, delete, stamp text. |
| **Edit a Word file** | Edit → Word | Text-level editing with the original shown alongside. `#`/`##`/`###` lines become Word headings. |
| **Save** | Every editor | A toggle: save as a new copy (default) or overwrite the original and bump its version. |
| **Download** | Everywhere | Any file, any version, as an attachment. |

## The one design decision worth knowing

**PDF is the common denominator.** You cannot merge a JPG with a DOCX in their
own formats, so every input is first normalised to PDF pages
(`backend/src/services/convert.service.js`) and only then concatenated. That
single choice is what makes "merge any file with any other file" possible, and
it is also why a Word file gains an `(pdf)` copy when you convert it.

## Tech stack

**Frontend** — React 18, Vite, React Router, Bootstrap 5 (structure and
components), Tailwind CSS 3 (fine-grained styling), axios, pdf.js for page
thumbnails.

**Backend** — Node.js, Express, multer (uploads), pdf-lib (PDF creation and
page surgery), sharp (images), mammoth (read .docx), docx (write .docx).

Bootstrap and Tailwind overlap, so they are configured to coexist deliberately
— see `frontend/README.md` for the three settings that do it.

## Verifying it works

```bash
# with the API running:
cd backend && npm run test:api
```

37 checks covering upload, type rejection, listing, conversion, merge ordering
and page counts, PDF page surgery, image crop/rotate/format change, DOCX
round-trip, overwrite-vs-copy semantics, download headers, 404s and delete.

## Known limitations

- **Word editing is text-level.** mammoth extracts paragraphs and the `docx`
  writer rebuilds the file, so tables, images and rich formatting are not
  round-tripped. Full fidelity needs headless LibreOffice or OnlyOffice.
- **DOCX→PDF rendering is plain.** Paragraphs are laid out in Helvetica on A4;
  it is not a pixel-perfect Word renderer.
- **No authentication.** Add it before putting this on the internet.
- **Storage is local disk + a JSON index.** Fine for one machine. Swap
  `backend/src/services/store.service.js` for Postgres/S3 to scale — nothing
  else needs to change.

## Documentation

- `docs/DEVELOPMENT-PLAN.md` — architecture, data model, API contract, and the
  16 build stages in order.
- `backend/README.md` — folder map and the layering rule.
- `frontend/README.md` — folder map and the Bootstrap/Tailwind setup.
