import { Router } from 'express';
import { upload } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as files from '../controllers/files.controller.js';
import * as edit from '../controllers/edit.controller.js';
import * as merge from '../controllers/merge.controller.js';
import { config } from '../config/index.js';

export const router = Router();

router.get('/health', (_req, res) => res.json({
  status: 'ok',
  uptimeSeconds: Math.round(process.uptime()),
  limits: {
    maxFileSizeMB: config.maxFileSizeBytes / 1024 / 1024,
    maxFilesPerUpload: config.maxFilesPerUpload,
  },
}));

/* ------------------------------- files CRUD ------------------------------- */
router.post('/files', upload.array('files', config.maxFilesPerUpload), asyncHandler(files.uploadFiles));
router.get('/files', asyncHandler(files.listFiles));
router.get('/files/:id', asyncHandler(files.getFile));
router.get('/files/:id/raw', asyncHandler(files.streamFile));
router.get('/files/:id/download', asyncHandler(files.downloadFile));
router.post('/files/:id/to-pdf', asyncHandler(files.convertToPdf));
router.delete('/files/:id', asyncHandler(files.deleteFile));

/* --------------------------------- merge --------------------------------- */
router.post('/merge', asyncHandler(merge.merge));

/* --------------------------------- edits --------------------------------- */
router.get('/edit/pdf/:id/info', asyncHandler(edit.pdfInfo));
router.post('/edit/pdf/:id', asyncHandler(edit.editPdf));

router.get('/edit/image/:id/info', asyncHandler(edit.imageInfo));
router.post('/edit/image/:id', asyncHandler(edit.editImage));

router.get('/edit/docx/:id/text', asyncHandler(edit.docxText));
router.post('/edit/docx/:id', asyncHandler(edit.editDocx));
