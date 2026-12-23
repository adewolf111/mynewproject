# upload-documentapp — Development Plan

## 1. What we are building

A web app where a user can:

| # | Capability | How |
|---|-----------|-----|
| 1 | Upload image / PDF / Word files | Drag-and-drop multi-upload, validated server side |
| 2 | Preview them | Inline viewer per file type |
| 3 | **Merge** several files into one document | Everything normalised to PDF, then stitched |
| 4 | **Edit** a file | Image transforms, PDF page surgery, DOCX text editing |
| 5 | **Save back** the change | Overwrite in place, or save as a new version |
| 6 | **Download** the result | Any file, any version |

## 2. Architecture

```
                 HTTP / JSON + multipart
  ┌──────────────────────┐            ┌──────────────────────────┐
  │  FRONTEND (React)    │ ─────────▶ │  BACKEND (Node/Express)  │
  │  Vite + Bootstrap    │ ◀───────── │                          │
  │  + Tailwind          │            │  multer   → upload       │
  └──────────────────────┘            │  sharp    → images       │
         port 5173                    │  pdf-lib  → PDF          │
                                      │  mammoth  → read DOCX    │
                                      │  docx     → write DOCX   │
                                      └──────────┬───────────────┘
                                                 │  port 5000
                                      ┌──────────▼───────────────┐
                                      │  storage/                │
                                      │   uploads/  originals    │
                                      │   outputs/  merged+edits │
                                      │   db.json   metadata     │
                                      └──────────────────────────┘
```

### Key design decision: PDF is the common denominator
You cannot meaningfully "merge" a JPG with a DOCX in their own formats.
So the pipeline is **normalise → merge**: every input is converted to PDF
pages first (`convert.service.js`), then `pdf-lib` concatenates them.

### Key design decision: Bootstrap + Tailwind together
Both ship a CSS reset and some class names collide (`.container`, `.shadow`,
`.border`, `.rounded`). We therefore:
- Load **Bootstrap first** and let its Reboot be the only reset.
- Run Tailwind with `preflight: false` (no second reset).
- Scope Tailwind with `important: '#root'` so a Tailwind utility always wins
  a collision, without spraying `!important` everywhere.

Division of labour: **Bootstrap** = structure & components (navbar, grid,
modal, buttons, cards). **Tailwind** = fine-grained styling (spacing, colour,
typography tweaks).

## 3. Data model — one record per file

```js
{
  id:           "uuid",
  originalName: "contract.pdf",
  storedName:   "uuid.pdf",
  ext:          ".pdf",
  mime:         "application/pdf",
  kind:         "pdf" | "image" | "docx" | "other",
  size:         182334,
  bucket:       "uploads" | "outputs",
  origin:       "upload" | "merge" | "convert" | "edit",
  sourceIds:    ["uuid", ...],   // provenance for merged/converted files
  version:      1,
  createdAt:    "ISO",
  updatedAt:    "ISO"
}
```

## 4. API contract

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | liveness |
| POST | `/api/files` | multipart upload (field `files`, many) |
| GET | `/api/files` | list all records |
| GET | `/api/files/:id` | one record |
| GET | `/api/files/:id/raw` | stream inline (preview) |
| GET | `/api/files/:id/download` | stream as attachment |
| POST | `/api/files/:id/to-pdf` | convert a copy to PDF |
| DELETE | `/api/files/:id` | delete record + bytes |
| POST | `/api/merge` | `{fileIds[], outputName}` → merged PDF |
| GET | `/api/edit/pdf/:id/info` | page count + sizes |
| POST | `/api/edit/pdf/:id` | reorder / rotate / delete pages, stamp text |
| POST | `/api/edit/image/:id` | rotate, flip, crop, resize, filters, format |
| GET | `/api/edit/docx/:id/text` | paragraphs + HTML preview |
| POST | `/api/edit/docx/:id` | write paragraphs back to .docx |

Every edit accepts `saveAsNew: true|false` — that is the "save back vs save a
copy" switch.

## 5. Build stages (follow in this order)

| Stage | Work | Verify by |
|---|---|---|
| 0 | Folders, plan, git ignore | `tree` |
| 1 | Backend skeleton: express app, config, error handler, `/api/health` | `curl /api/health` |
| 2 | JSON metadata store (`store.service`) | unit-ish call |
| 3 | Upload endpoint with multer + MIME whitelist | upload via curl |
| 4 | List / get / raw / download / delete | curl each |
| 5 | Convert service (image→PDF, docx→PDF, pdf passthrough) | `/to-pdf` |
| 6 | Merge service + endpoint | merge 2 files |
| 7 | PDF edit service (pages + text stamp) | reorder pages |
| 8 | Image edit service (sharp) | rotate an image |
| 9 | DOCX read/write service | edit a paragraph |
| 10 | Frontend scaffold: Vite + React + Router + Bootstrap + Tailwind | `npm run dev` |
| 11 | API client + global file context | network tab |
| 12 | Upload UI (drag-drop + progress) | upload in browser |
| 13 | Library grid + preview modal + download/delete | browse |
| 14 | Merge page (select + reorder + merge) | produce merged PDF |
| 15 | Editors: Image / PDF / DOCX | round-trip an edit |
| 16 | Polish: toasts, empty states, errors, README | manual pass |

## 6. How to run

```bash
# terminal 1
cd backend  && npm install && npm run dev     # http://localhost:5000

# terminal 2
cd frontend && npm install && npm run dev     # http://localhost:5173
```

## 7. Deliberate limitations (be aware)

- DOCX editing is **text-level**: `mammoth` extracts paragraphs, the `docx`
  writer rebuilds the file. Complex formatting, tables and images are not
  round-tripped. Full fidelity needs LibreOffice/OnlyOffice headless.
- DOCX→PDF rendering lays out plain paragraphs in Helvetica; it is not a
  pixel-perfect Word renderer.
- Storage is the local filesystem + a JSON index. Swap `store.service.js` for
  Postgres/S3 when you outgrow it — nothing else needs to change.
- No authentication. Add it before exposing this to the internet.
