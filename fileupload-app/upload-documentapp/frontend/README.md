# Frontend — upload-documentapp

React (Vite) + Bootstrap 5 + Tailwind CSS 3.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
```

The backend must be running on port 5000. Vite proxies `/api/*` to it
(`vite.config.js`), so the browser only ever talks to one origin — no CORS
problems in development, and the same relative URLs work in production.

## Bootstrap and Tailwind in the same app

They overlap (both ship a reset; both define `.container`, `.border`,
`.shadow`, `.rounded`, `.fixed`). The three settings that make them coexist:

1. `src/index.css` imports **Bootstrap first**, then the Tailwind layers.
2. `tailwind.config.js` sets `corePlugins: { preflight: false }` — Tailwind
   contributes no reset, so Bootstrap Reboot is the only one.
3. `tailwind.config.js` sets `important: '#root'` — every utility is emitted as
   `#root .p-4`, which outranks Bootstrap's single-class selectors on the names
   they share, without `!important` everywhere.

Division of labour: **Bootstrap** = structure and components (grid, navbar,
cards, modals, buttons, forms). **Tailwind** = fine-grained styling (spacing,
colour, typography, shadows).

## Folder map

```
src/
  main.jsx                mounts React, loads CSS + Bootstrap's JS bundle
  App.jsx                 routes
  index.css               Bootstrap + Tailwind + app-level CSS
  api/
    client.js             the axios instance + error-to-message helper
    files.api.js          one function per endpoint — the only place URLs appear
  context/FilesContext.jsx  file list, merge selection, toasts
  hooks/
    useDragList.js        HTML5 drag reordering (no DnD library)
    usePdfThumbnails.js   pdf.js page thumbnails, rendered in-browser
  components/
    Navbar, Toasts, UploadZone, FileCard, FileGrid, PreviewModal
    editors/SaveBar.jsx       shared "save a copy / overwrite" control
    editors/ImageEditor.jsx   live CSS preview, sharp does the real work
    editors/PdfEditor.jsx     drag pages, rotate, delete, stamp text
    editors/DocxEditor.jsx    text-level Word editing with original preview
  pages/
    LibraryPage.jsx       upload + browse
    MergePage.jsx         order files, merge to one PDF
    EditPage.jsx          picks the editor for the file's kind
  utils/format.js         bytes/dates/type metadata
```

## Where the state lives

`FilesContext` is the single source of truth for the file list, the merge
selection (its **order is the merge order**) and toasts. Editors keep their own
local draft state and only call `onSaved` once the server confirms — so an
in-progress edit never pollutes the shared list.
