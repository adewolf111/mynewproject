# mynewproject

[![CI](https://github.com/adewolf111/mynewproject/actions/workflows/ci.yml/badge.svg)](https://github.com/adewolf111/mynewproject/actions/workflows/ci.yml)

A web app for uploading images, PDFs and Word documents. You can preview them,
merge any mix of them into one PDF, edit them, then save and download the result.

## What's in this repo

```
fileupload-app/upload-documentapp/
├── backend/    Node.js + Express API          (port 5000)
├── frontend/   React + Vite + Bootstrap/Tailwind  (port 5173)
├── infra/      Terraform for deploying to AWS
└── docs/       Development plan and API contract
```

Full details are in the
[app README](fileupload-app/upload-documentapp/README.md).

## Run it locally

You need Node.js 20 or newer. Use two terminals:

```bash
# terminal 1: API
cd fileupload-app/upload-documentapp/backend
npm install
npm run dev          # http://localhost:5000/api/health

# terminal 2: UI
cd fileupload-app/upload-documentapp/frontend
npm install
npm run dev          # http://localhost:5173
```

Then open http://localhost:5173.

## Tests

With the API running:

```bash
cd fileupload-app/upload-documentapp/backend
npm run samples      # creates sample image, PDF and Word files
npm run test:api     # 37 end-to-end API checks
```

GitHub Actions runs these tests and the frontend build on every push to
`main` and on every pull request.

## Before putting it online

The app has **no login**, so anyone who can reach it can upload, view and
delete files. Add authentication before deploying it publicly.
