import { useEffect, useState } from 'react';
import { rawUrl, downloadUrl, getDocxText } from '../api/files.api.js';
import { toMessage } from '../api/client.js';
import { formatBytes, kindMeta } from '../utils/format.js';

/**
 * A plain-React modal (no Bootstrap JS needed) that renders each file kind the
 * way it should be read: <img> for images, <iframe> for the browser's own PDF
 * viewer, and mammoth-generated HTML for Word files.
 */
export default function PreviewModal({ file, onClose }) {
  const [docxHtml, setDocxHtml] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (file?.kind !== 'docx') return;
    setDocxHtml(null);
    setError(null);
    getDocxText(file.id)
      .then((d) => setDocxHtml(d.html))
      .catch((e) => setError(toMessage(e)));
  }, [file]);

  if (!file) return null;
  const meta = kindMeta(file.kind);

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title d-flex align-items-center gap-2 text-base">
                <i className={`bi ${meta.icon}`} />
                <span className="text-truncate" style={{ maxWidth: '50vw' }}>{file.originalName}</span>
                <span className="badge text-bg-light fw-normal">{formatBytes(file.size)}</span>
              </h5>
              <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
            </div>

            <div className="modal-body bg-light" style={{ minHeight: '60vh' }}>
              {error && <div className="alert alert-danger">{error}</div>}

              {file.kind === 'image' && (
                <div
                  className="transparency-grid d-flex align-items-center justify-content-center rounded p-2"
                  style={{ minHeight: '60vh' }}
                >
                  <img
                    src={rawUrl(file)}
                    alt={file.originalName}
                    style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
                  />
                </div>
              )}

              {file.kind === 'pdf' && (
                <iframe
                  title={file.originalName}
                  src={rawUrl(file)}
                  className="border-0 rounded"
                  style={{ width: '100%', height: '72vh' }}
                />
              )}

              {file.kind === 'docx' && (
                docxHtml == null
                  ? (
                    <div className="text-center py-5 text-secondary">
                      <span className="spinner-border spinner-border-sm me-2" />
                      Rendering document…
                    </div>
                  )
                  : (
                    <div
                      className="bg-white rounded p-4 mx-auto shadow-card"
                      style={{ maxWidth: 820 }}
                      dangerouslySetInnerHTML={{ __html: docxHtml }}
                    />
                  )
              )}
            </div>

            <div className="modal-footer">
              <a className="btn btn-success" href={downloadUrl(file.id)}>
                <i className="bi bi-download me-2" />Download
              </a>
              <button className="btn btn-secondary" onClick={onClose}>Close</button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" onClick={onClose} />
    </>
  );
}
