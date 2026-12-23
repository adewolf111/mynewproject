import { Link } from 'react-router-dom';
import { rawUrl, downloadUrl } from '../api/files.api.js';
import { formatBytes, formatDate, kindMeta, ORIGIN_META } from '../utils/format.js';

/** Thumbnail area: real preview for images, a big glyph for everything else. */
function Thumb({ file }) {
  if (file.kind === 'image') {
    return (
      <div className="transparency-grid d-flex align-items-center justify-content-center overflow-hidden rounded-top"
           style={{ height: 150 }}>
        <img src={rawUrl(file)} alt={file.originalName}
             className="w-full h-full" style={{ objectFit: 'contain' }} loading="lazy" />
      </div>
    );
  }
  const meta = kindMeta(file.kind);
  return (
    <div className="d-flex align-items-center justify-content-center bg-light rounded-top" style={{ height: 150 }}>
      <i className={`bi ${meta.icon} text-secondary`} style={{ fontSize: '3rem' }} />
    </div>
  );
}

export default function FileCard({ file, selected, onToggleSelect, onPreview, onDelete, onConvert, busy }) {
  const meta = kindMeta(file.kind);
  const origin = ORIGIN_META[file.origin] || ORIGIN_META.upload;

  return (
    <div className={`card h-100 shadow-card ${selected ? 'border-brand-500 border-2' : ''}`}>
      <div className="position-relative">
        <Thumb file={file} />

        <div className="position-absolute top-0 start-0 m-2 bg-white rounded px-1">
          <input
            className="form-check-input m-0"
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(file.id)}
            aria-label={`Select ${file.originalName} for merging`}
          />
        </div>

        <span className={`badge ${meta.badge} position-absolute top-0 end-0 m-2`}>{meta.label}</span>

        {file.version > 1 && (
          <span className="badge text-bg-dark position-absolute bottom-0 end-0 m-2">v{file.version}</span>
        )}
      </div>

      <div className="card-body py-3">
        <p className="fw-medium text-sm mb-1 text-truncate" title={file.originalName}>
          {file.originalName}
        </p>
        <p className="text-secondary text-xs mb-0">
          <i className={`bi ${origin.icon} me-1`} />{origin.label}
          {' · '}{formatBytes(file.size)}
          {' · '}{formatDate(file.updatedAt)}
        </p>
      </div>

      <div className="card-footer bg-white border-top-0 pt-0 pb-3">
        <div className="d-flex flex-wrap gap-1">
          <button className="btn btn-sm btn-outline-secondary" onClick={() => onPreview(file)}>
            <i className="bi bi-eye me-1" />View
          </button>

          <Link className="btn btn-sm btn-outline-primary" to={`/edit/${file.id}`}>
            <i className="bi bi-pencil-square me-1" />Edit
          </Link>

          <a className="btn btn-sm btn-outline-success" href={downloadUrl(file.id)}>
            <i className="bi bi-download me-1" />Get
          </a>

          <div className="dropdown ms-auto">
            <button className="btn btn-sm btn-light" data-bs-toggle="dropdown" aria-label="More actions" disabled={busy}>
              <i className="bi bi-three-dots" />
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              {file.kind !== 'pdf' && (
                <li>
                  <button className="dropdown-item" onClick={() => onConvert(file)}>
                    <i className="bi bi-arrow-repeat me-2" />Save a PDF copy
                  </button>
                </li>
              )}
              <li>
                <button className="dropdown-item text-danger" onClick={() => onDelete(file)}>
                  <i className="bi bi-trash me-2" />Delete
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
