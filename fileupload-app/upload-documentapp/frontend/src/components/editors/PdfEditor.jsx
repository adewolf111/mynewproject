import { useEffect, useMemo, useState } from 'react';
import SaveBar from './SaveBar.jsx';
import { getPdfInfo, editPdf, rawUrl } from '../../api/files.api.js';
import { toMessage } from '../../api/client.js';
import { useDragList } from '../../hooks/useDragList.js';
import { usePdfThumbnails } from '../../hooks/usePdfThumbnails.js';

/**
 * PDF page editor.
 *
 * State is deliberately kept in terms of ORIGINAL page indexes:
 *   order    – original indexes in their new sequence
 *   removed  – a Set of original indexes to drop
 *   rotation – { originalIndex: degrees }
 * The backend speaks the same language, so the plan sent on save is a direct
 * serialisation of what you see.
 */
export default function PdfEditor({ file, onSaved }) {
  const [info, setInfo] = useState(null);
  const [order, setOrder] = useState([]);
  const [removed, setRemoved] = useState(new Set());
  const [rotation, setRotation] = useState({});
  const [stampText, setStampText] = useState('');
  const [stampPage, setStampPage] = useState(0);
  const [saveAsNew, setSaveAsNew] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getPdfInfo(file.id)
      .then((d) => {
        setInfo(d);
        setOrder(d.pages.map((p) => p.index));
        setRemoved(new Set());
        setRotation({});
      })
      .catch((e) => setError(toMessage(e)));
  }, [file.id]);

  const { thumbs, loading: thumbsLoading, failed: thumbsFailed } =
    usePdfThumbnails(rawUrl(file), info?.pageCount);

  const drag = useDragList(order, setOrder);

  const kept = order.filter((i) => !removed.has(i));
  const dirty = useMemo(() => {
    if (!info) return false;
    const original = info.pages.map((p) => p.index);
    return removed.size > 0
      || Object.values(rotation).some(Boolean)
      || stampText.trim().length > 0
      || order.join(',') !== original.join(',');
  }, [info, order, removed, rotation, stampText]);

  const reset = () => {
    if (!info) return;
    setOrder(info.pages.map((p) => p.index));
    setRemoved(new Set());
    setRotation({});
    setStampText('');
    setError(null);
  };

  const toggleRemoved = (index) => {
    setRemoved((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index); else next.add(index);
      return next;
    });
  };

  const rotate = (index, delta) => {
    setRotation((prev) => ({ ...prev, [index]: (((prev[index] || 0) + delta) % 360 + 360) % 360 }));
  };

  const save = async () => {
    if (kept.length === 0) {
      setError('You must keep at least one page.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const plan = {
        deletePages: [...removed],
        pageOrder: kept,
        rotatePages: Object.fromEntries(Object.entries(rotation).filter(([, deg]) => deg)),
        stamps: stampText.trim()
          ? [{ page: Number(stampPage) || 0, text: stampText.trim(), x: 60, y: 60, size: 36, opacity: 0.6 }]
          : [],
        saveAsNew,
      };
      const data = await editPdf(file.id, plan);
      onSaved(data.file, data.savedAsNew);
      setStampText('');
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (error && !info) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!info) {
    return (
      <div className="text-center py-5 text-secondary">
        <span className="spinner-border spinner-border-sm me-2" />Reading the document…
      </div>
    );
  }

  return (
    <div className="card shadow-card">
      <div className="card-header bg-white d-flex flex-wrap align-items-center gap-2">
        <i className="bi bi-file-earmark-pdf text-danger" />
        <span className="fw-medium">PDF page editor</span>
        <span className="badge text-bg-light fw-normal">
          {kept.length} of {info.pageCount} page{info.pageCount === 1 ? '' : 's'} kept
        </span>
        {thumbsLoading && !thumbsFailed && (
          <span className="text-secondary text-xs ms-auto">
            <span className="spinner-border spinner-border-sm me-1" />
            rendering previews {thumbs.length}/{info.pageCount}
          </span>
        )}
      </div>

      <div className="card-body">
        {error && <div className="alert alert-danger py-2 text-sm">{error}</div>}

        <p className="text-secondary text-sm">
          Drag pages to reorder, rotate them, or mark them for removal. Nothing changes on
          disk until you save.
        </p>

        {thumbsFailed && (
          <div className="alert alert-warning py-2 text-sm">
            Page previews could not be rendered in this browser — the page numbers below still
            reorder, rotate and delete correctly.
          </div>
        )}

        <div className="d-flex flex-wrap gap-3">
          {order.map((originalIndex, position) => {
            const page = info.pages[originalIndex];
            const isRemoved = removed.has(originalIndex);
            const deg = rotation[originalIndex] || 0;
            const thumb = thumbs[originalIndex];

            return (
              <div
                key={originalIndex}
                {...drag.itemProps(position)}
                className={`${drag.classFor(position)} border rounded bg-white p-2 text-center ${isRemoved ? 'opacity-50 border-danger' : ''}`}
                style={{ width: 172 }}
              >
                <div className="d-flex align-items-center justify-content-center bg-light rounded mb-2 overflow-hidden"
                     style={{ height: 180 }}>
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`Page ${page.number}`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        transform: `rotate(${(page.rotation + deg) % 360}deg)`,
                        transition: 'transform .2s ease',
                      }}
                    />
                  ) : (
                    <span className="text-secondary">
                      {thumbsFailed
                        ? <i className="bi bi-file-earmark-text" style={{ fontSize: '2rem' }} />
                        : <span className="spinner-border spinner-border-sm" />}
                    </span>
                  )}
                </div>

                <p className="text-xs mb-1">
                  <span className="fw-medium">#{position + 1}</span>
                  <span className="text-secondary"> (was p{page.number})</span>
                  {deg !== 0 && <span className="text-brand-600"> · {deg}°</span>}
                </p>

                <div className="btn-group btn-group-sm w-100">
                  <button className="btn btn-outline-secondary" onClick={() => rotate(originalIndex, -90)}
                          aria-label={`Rotate page ${page.number} left`}>
                    <i className="bi bi-arrow-counterclockwise" />
                  </button>
                  <button className="btn btn-outline-secondary" onClick={() => rotate(originalIndex, 90)}
                          aria-label={`Rotate page ${page.number} right`}>
                    <i className="bi bi-arrow-clockwise" />
                  </button>
                  <button className={`btn ${isRemoved ? 'btn-danger' : 'btn-outline-danger'}`}
                          onClick={() => toggleRemoved(originalIndex)}
                          aria-label={`${isRemoved ? 'Restore' : 'Remove'} page ${page.number}`}>
                    <i className={`bi ${isRemoved ? 'bi-arrow-counterclockwise' : 'bi-trash'}`} />
                  </button>
                </div>

                <div className="btn-group btn-group-sm w-100 mt-1">
                  <button className="btn btn-light" onClick={() => drag.nudge(position, -1)}
                          disabled={position === 0} aria-label="Move page earlier">
                    <i className="bi bi-arrow-left" />
                  </button>
                  <button className="btn btn-light" onClick={() => drag.nudge(position, 1)}
                          disabled={position === order.length - 1} aria-label="Move page later">
                    <i className="bi bi-arrow-right" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <fieldset className="border rounded p-3 mt-4">
          <legend className="float-none w-auto px-2 h6 mb-0">Stamp text onto a page</legend>
          <div className="row g-2 align-items-end">
            <div className="col-md-7">
              <label className="form-label text-sm mb-1" htmlFor="stampText">Text</label>
              <input id="stampText" className="form-control form-control-sm"
                     placeholder="e.g. DRAFT — not for circulation"
                     value={stampText} onChange={(e) => setStampText(e.target.value)} />
            </div>
            <div className="col-md-5">
              <label className="form-label text-sm mb-1" htmlFor="stampPage">On page (after reordering)</label>
              <select id="stampPage" className="form-select form-select-sm"
                      value={stampPage} onChange={(e) => setStampPage(e.target.value)}>
                {kept.map((_, i) => (
                  <option key={i} value={i}>Page {i + 1}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-secondary text-xs mb-0 mt-2">
            Drawn bottom-left in semi-transparent red at 36pt.
          </p>
        </fieldset>
      </div>

      <SaveBar
        saveAsNew={saveAsNew}
        onChangeSaveAsNew={setSaveAsNew}
        onSave={save}
        onReset={reset}
        busy={busy}
        dirty={dirty}
      />
    </div>
  );
}
