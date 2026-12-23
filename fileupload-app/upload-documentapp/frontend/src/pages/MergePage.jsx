import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFiles } from '../context/FilesContext.jsx';
import { useDragList } from '../hooks/useDragList.js';
import { mergeFiles, downloadUrl } from '../api/files.api.js';
import { toMessage } from '../api/client.js';
import { formatBytes, kindMeta } from '../utils/format.js';

/**
 * Merge workspace.
 *
 * The list order is the merge order, so reordering is the primary interaction —
 * drag the rows, or use the arrow buttons for keyboard/touch.
 */
export default function MergePage() {
  const { files, selectedIds, setSelectionOrder, toggleSelected, clearSelection, upsertFile, pushToast } = useFiles();
  const navigate = useNavigate();

  const [outputName, setOutputName] = useState('merged-document.pdf');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  // Map ids -> records, dropping any id whose file was deleted meanwhile.
  const chosen = selectedIds.map((id) => files.find((f) => f.id === id)).filter(Boolean);
  const drag = useDragList(selectedIds, setSelectionOrder);

  const unselected = files.filter((f) => !selectedIds.includes(f.id));

  const run = async () => {
    setBusy(true);
    setResult(null);
    try {
      const data = await mergeFiles(selectedIds, outputName.trim() || 'merged-document.pdf');
      upsertFile(data.file);
      setResult(data);
      pushToast(`Merged ${data.report.length} files into ${data.totalPages} pages.`);
    } catch (e) {
      pushToast(toMessage(e), 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <div>
          <h1 className="h4 mb-1">Merge into one PDF</h1>
          <p className="text-secondary text-sm mb-0">
            Images, PDFs and Word files are each converted to PDF pages, then joined in the order below.
          </p>
        </div>
        <Link to="/" className="btn btn-outline-secondary btn-sm ms-auto">
          <i className="bi bi-arrow-left me-1" />Back to library
        </Link>
      </div>

      <div className="row g-3">
        {/* ---------------------------- merge order ---------------------------- */}
        <div className="col-lg-7">
          <div className="card shadow-card h-100">
            <div className="card-header bg-white d-flex align-items-center">
              <span className="fw-medium">
                Merge order
                <span className="badge text-bg-light ms-2">{chosen.length} selected</span>
              </span>
              {chosen.length > 0 && (
                <button className="btn btn-sm btn-link text-danger ms-auto p-0" onClick={clearSelection}>
                  Clear all
                </button>
              )}
            </div>

            <div className="card-body">
              {chosen.length === 0 ? (
                <div className="text-center text-secondary py-5">
                  <i className="bi bi-layers display-6" />
                  <p className="mb-0 mt-2">Pick at least two files from the list on the right.</p>
                </div>
              ) : (
                <ol className="list-group list-group-numbered">
                  {chosen.map((file, index) => {
                    const meta = kindMeta(file.kind);
                    return (
                      <li
                        key={file.id}
                        {...drag.itemProps(index)}
                        className={`list-group-item d-flex align-items-center gap-2 ${drag.classFor(index)}`}
                      >
                        <i className="bi bi-grip-vertical text-secondary" aria-hidden="true" />
                        <i className={`bi ${meta.icon} text-brand-600`} />
                        <span className="flex-grow-1 text-truncate text-sm" title={file.originalName}>
                          {file.originalName}
                        </span>
                        <span className="badge text-bg-light fw-normal">{meta.label}</span>

                        <div className="btn-group btn-group-sm">
                          <button
                            className="btn btn-outline-secondary"
                            onClick={() => drag.nudge(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move ${file.originalName} up`}
                          >
                            <i className="bi bi-arrow-up" />
                          </button>
                          <button
                            className="btn btn-outline-secondary"
                            onClick={() => drag.nudge(index, 1)}
                            disabled={index === chosen.length - 1}
                            aria-label={`Move ${file.originalName} down`}
                          >
                            <i className="bi bi-arrow-down" />
                          </button>
                          <button
                            className="btn btn-outline-danger"
                            onClick={() => toggleSelected(file.id)}
                            aria-label={`Remove ${file.originalName} from the merge`}
                          >
                            <i className="bi bi-x-lg" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="card-footer bg-white">
              <label className="form-label text-sm mb-1" htmlFor="outputName">Output file name</label>
              <div className="input-group">
                <input
                  id="outputName"
                  className="form-control"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="merged-document.pdf"
                />
                <button
                  className="btn btn-primary bg-brand-600 border-0"
                  onClick={run}
                  disabled={busy || chosen.length < 2}
                >
                  {busy
                    ? <><span className="spinner-border spinner-border-sm me-2" />Merging…</>
                    : <><i className="bi bi-layers me-2" />Merge {chosen.length || ''}</>}
                </button>
              </div>
              {chosen.length === 1 && (
                <p className="text-secondary text-xs mb-0 mt-2">Select one more file — merging needs at least two.</p>
              )}
            </div>
          </div>

          {result && (
            <div className="alert alert-success mt-3">
              <p className="fw-medium mb-2">
                <i className="bi bi-check-circle me-2" />
                {result.file.originalName} — {result.totalPages} pages
              </p>
              <ul className="small mb-3">
                {result.report.map((r, i) => (
                  <li key={`${r.id}-${i}`}>{r.name} → {r.pages} page{r.pages === 1 ? '' : 's'}</li>
                ))}
              </ul>
              <div className="d-flex flex-wrap gap-2">
                <a className="btn btn-sm btn-success" href={downloadUrl(result.file.id)}>
                  <i className="bi bi-download me-1" />Download
                </a>
                <button className="btn btn-sm btn-outline-primary" onClick={() => navigate(`/edit/${result.file.id}`)}>
                  <i className="bi bi-pencil-square me-1" />Edit the merged PDF
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------- available files ------------------------- */}
        <div className="col-lg-5">
          <div className="card shadow-card h-100">
            <div className="card-header bg-white fw-medium">Available files</div>
            <div className="card-body p-0" style={{ maxHeight: '32rem', overflowY: 'auto' }}>
              {unselected.length === 0 ? (
                <p className="text-secondary text-sm text-center py-4 mb-0">
                  {files.length === 0 ? 'Nothing uploaded yet.' : 'Everything is already in the merge.'}
                </p>
              ) : (
                <ul className="list-group list-group-flush">
                  {unselected.map((file) => {
                    const meta = kindMeta(file.kind);
                    return (
                      <li key={file.id} className="list-group-item d-flex align-items-center gap-2">
                        <i className={`bi ${meta.icon} text-secondary`} />
                        <span className="flex-grow-1 text-truncate text-sm" title={file.originalName}>
                          {file.originalName}
                        </span>
                        <span className="text-secondary text-xs">{formatBytes(file.size)}</span>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => toggleSelected(file.id)}
                          aria-label={`Add ${file.originalName} to the merge`}
                        >
                          <i className="bi bi-plus-lg" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
