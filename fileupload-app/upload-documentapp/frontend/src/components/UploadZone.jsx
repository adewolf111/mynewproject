import { useCallback, useRef, useState } from 'react';
import { uploadFiles } from '../api/files.api.js';
import { toMessage } from '../api/client.js';
import { useFiles } from '../context/FilesContext.jsx';
import { formatBytes, kindMeta } from '../utils/format.js';

const ACCEPT = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.tif,.tiff,.pdf,.doc,.docx';

export default function UploadZone() {
  const { upsertFile, pushToast } = useFiles();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState([]);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);

  const addToQueue = useCallback((fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    setQueue((prev) => {
      // De-duplicate by name+size so a double drop doesn't queue twice.
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}`));
      return [...prev, ...incoming.filter((f) => !seen.has(`${f.name}:${f.size}`))];
    });
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    addToQueue(e.dataTransfer.files);
  };

  const send = async () => {
    if (!queue.length) return;
    setBusy(true);
    setProgress(0);
    try {
      const created = await uploadFiles(queue, setProgress);
      created.forEach(upsertFile);
      pushToast(`Uploaded ${created.length} file${created.length === 1 ? '' : 's'}.`);
      setQueue([]);
    } catch (e) {
      pushToast(toMessage(e), 'danger');
    } finally {
      setBusy(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="card shadow-card">
      <div className="card-body">
        <h2 className="h5 mb-1">Upload files</h2>
        <p className="text-secondary text-sm mb-3">
          Images, PDF and Word documents. Up to 25&nbsp;MB each, 20 files at a time.
        </p>

        <div
          role="button"
          tabIndex={0}
          className={`dropzone rounded-3 text-center p-5 mb-3 ${dragging ? 'dropzone--active' : 'bg-light'}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        >
          <i className="bi bi-cloud-arrow-up display-5 text-brand-500" />
          <p className="mb-1 mt-2 fw-medium">Drop files here, or click to browse</p>
          <p className="text-secondary text-xs mb-0">PNG · JPG · WEBP · GIF · BMP · TIFF · PDF · DOC · DOCX</p>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="d-none"
          onChange={(e) => addToQueue(e.target.files)}
        />

        {queue.length > 0 && (
          <>
            <ul className="list-group list-group-flush mb-3 border rounded">
              {queue.map((f, i) => {
                const kind = f.type.startsWith('image/') ? 'image'
                  : f.type === 'application/pdf' ? 'pdf'
                    : /\.docx?$/i.test(f.name) ? 'docx' : 'other';
                return (
                  <li key={`${f.name}-${f.size}-${i}`}
                      className="list-group-item d-flex align-items-center gap-3">
                    <i className={`bi ${kindMeta(kind).icon} text-brand-600`} />
                    <span className="flex-grow-1 text-truncate text-sm">{f.name}</span>
                    <span className="text-secondary text-xs">{formatBytes(f.size)}</span>
                    <button
                      className="btn btn-sm btn-link text-danger p-0"
                      disabled={busy}
                      onClick={() => setQueue((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label={`Remove ${f.name}`}
                    >
                      <i className="bi bi-x-lg" />
                    </button>
                  </li>
                );
              })}
            </ul>

            {busy && (
              <div className="progress mb-3" style={{ height: 6 }}>
                <div className="progress-bar bg-brand-500" style={{ width: `${progress}%` }} />
              </div>
            )}

            <div className="d-flex gap-2">
              <button className="btn btn-primary bg-brand-600 border-0" onClick={send} disabled={busy}>
                {busy
                  ? <><span className="spinner-border spinner-border-sm me-2" />Uploading {progress}%</>
                  : <><i className="bi bi-upload me-2" />Upload {queue.length} file{queue.length === 1 ? '' : 's'}</>}
              </button>
              <button className="btn btn-outline-secondary" onClick={() => setQueue([])} disabled={busy}>
                Clear
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
