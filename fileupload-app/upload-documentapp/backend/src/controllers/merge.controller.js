import { mergeFiles } from '../services/merge.service.js';

export async function merge(req, res) {
  const { fileIds, outputName } = req.body || {};
  const result = await mergeFiles(fileIds, outputName || 'merged-document.pdf');
  res.status(201).json(result);
}
