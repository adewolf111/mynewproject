# Backend — upload-documentapp API

Node.js + Express. No database: file bytes live on disk, metadata lives in
`storage/db.json`.

## Run

```bash
npm install
cp .env.example .env     # already done if you cloned with .env
npm run dev              # node --watch, restarts on save
```

API root: `http://localhost:5000/api`

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | start with auto-restart |
| `npm start` | start once (production) |
| `npm run samples` | write a sample image/PDF/Word file into `samples/` for testing |
| `npm run test:api` | 37-check end-to-end test of every endpoint (server must be running) |

## Folder map

```
server.js                 entry point
src/
  app.js                  express app assembly (middleware order lives here)
  config/index.js         env vars + all storage paths in one place
  routes/index.js         every route, one file — the API at a glance
  controllers/            request/response only: parse input, call a service
  services/               all the real work, no knowledge of HTTP
    store.service.js      the JSON metadata store (swap this for a real DB)
    convert.service.js    anything -> PDF bytes  (the merge enabler)
    merge.service.js      many files -> one PDF
    pdf.service.js        page delete/reorder/rotate/stamp
    image.service.js      sharp pipeline
    docx.service.js       mammoth (read) + docx (write)
    save.service.js       "overwrite vs save a copy" + versioning
  middleware/
    upload.js             multer: disk storage, UUID names, MIME whitelist
    errorHandler.js       turns thrown errors into clean JSON responses
  utils/                  ApiError, asyncHandler, file-type detection
storage/
  uploads/                originals, named by UUID
  outputs/                merged / converted / edited results
  db.json                 the metadata index
```

## The layering rule

`routes -> controllers -> services`. Controllers never touch `fs` or `sharp`;
services never touch `req`/`res`. That is why `test:api` can cover the whole
surface without mocking anything, and why the storage layer is replaceable.

## Why `saveAsNew` defaults to true

Every edit endpoint takes `saveAsNew`. When true (the default) the result
becomes a new record whose `sourceIds` points at the original. When false the
bytes are overwritten in place and `version` increments. The UI keeps the
toggle on by default so an edit can never silently destroy an upload.
