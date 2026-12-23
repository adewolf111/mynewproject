import { api } from './client.js';

/* ------------------------------ files ------------------------------ */

export const listFiles = () => api.get('/files').then((r) => r.data.files);

export const getFile = (id) => api.get(`/files/${id}`).then((r) => r.data.file);

/**
 * @param {File[]} files
 * @param {(percent:number)=>void} [onProgress]
 */
export function uploadFiles(files, onProgress) {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));

  return api
    .post('/files', form, {
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    })
    .then((r) => r.data.files);
}

export const deleteFile = (id) => api.delete(`/files/${id}`).then((r) => r.data);

export const convertToPdf = (id) => api.post(`/files/${id}/to-pdf`).then((r) => r.data.file);

/** URLs the browser can point an <img>/<iframe>/<a> at directly. */
export const rawUrl = (file) => `/api/files/${file.id}/raw?v=${file.version}`;
export const downloadUrl = (id) => `/api/files/${id}/download`;

/* ------------------------------ merge ------------------------------ */

export const mergeFiles = (fileIds, outputName) =>
  api.post('/merge', { fileIds, outputName }).then((r) => r.data);

/* ------------------------------ edits ------------------------------ */

export const getPdfInfo = (id) => api.get(`/edit/pdf/${id}/info`).then((r) => r.data);
export const editPdf = (id, plan) => api.post(`/edit/pdf/${id}`, plan).then((r) => r.data);

export const getImageInfo = (id) => api.get(`/edit/image/${id}/info`).then((r) => r.data);
export const editImage = (id, ops) => api.post(`/edit/image/${id}`, ops).then((r) => r.data);

export const getDocxText = (id) => api.get(`/edit/docx/${id}/text`).then((r) => r.data);
export const editDocx = (id, payload) => api.post(`/edit/docx/${id}`, payload).then((r) => r.data);
