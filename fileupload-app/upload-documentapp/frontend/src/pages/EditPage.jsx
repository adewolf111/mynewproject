import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ImageEditor from '../components/editors/ImageEditor.jsx';
import PdfEditor from '../components/editors/PdfEditor.jsx';
import DocxEditor from '../components/editors/DocxEditor.jsx';
import { useFiles } from '../context/FilesContext.jsx';
import { getFile, downloadUrl } from '../api/files.api.js';
import { toMessage } from '../api/client.js';
import { formatBytes, formatDate, kindMeta } from '../utils/format.js';

/**
 * Picks the editor that matches the file's kind. Each editor owns its own
 * state and calls back here when a save succeeds, so this page only has to
 * deal with loading the record and reacting to the result.
 */
const EDITORS = {
  image: ImageEditor,
  pdf: PdfEditor,
  docx: DocxEditor,
};

export default function EditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { files, upsertFile, pushToast } = useFiles();

  const [file, setFile] = useState(() => files.find((f) => f.id === id) || null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch even if we have a cached copy: a direct link or a browser refresh
    // must work, and the cached record may be stale after an edit elsewhere.
    getFile(id).then(setFile).catch((e) => setError(toMessage(e)));
  }, [id]);

  const handleSaved = (saved, savedAsNew) => {
    upsertFile(saved);
    if (savedAsNew) {
      pushToast(`Saved a new copy: ${saved.originalName}`);
      navigate(`/edit/${saved.id}`);
    } else {
      setFile(saved);
      pushToast(`Saved over ${saved.originalName} (version ${saved.version}).`);
    }
  };

  if (error) {
    return (
      <>
        <div className="alert alert-danger"><i className="bi bi-exclamation-triangle me-2" />{error}</div>
        <Link className="btn btn-outline-secondary" to="/">Back to library</Link>
      </>
    );
  }

  if (!file) {
    return (
      <div className="text-center py-5 text-secondary">
        <span className="spinner-border spinner-border-sm me-2" />Loading file…
      </div>
    );
  }

  const Editor = EDITORS[file.kind];
  const meta = kindMeta(file.kind);

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <div className="min-w-0">
          <h1 className="h4 mb-1 d-flex align-items-center gap-2">
            <i className={`bi ${meta.icon}`} />
            <span className="text-truncate">{file.originalName}</span>
            {file.version > 1 && <span className="badge text-bg-dark">v{file.version}</span>}
          </h1>
          <p className="text-secondary text-sm mb-0">
            {meta.label} · {formatBytes(file.size)} · updated {formatDate(file.updatedAt)}
          </p>
        </div>

        <div className="ms-auto d-flex gap-2">
          <a className="btn btn-outline-success" href={downloadUrl(file.id)}>
            <i className="bi bi-download me-1" />Download
          </a>
          <Link className="btn btn-outline-secondary" to="/">
            <i className="bi bi-arrow-left me-1" />Library
          </Link>
        </div>
      </div>

      {file.sourceIds?.length > 0 && (
        <p className="text-secondary text-xs mb-3">
          <i className="bi bi-diagram-2 me-1" />
          Derived from {file.sourceIds.length} source file{file.sourceIds.length === 1 ? '' : 's'}
          {' '}({file.origin}).
        </p>
      )}

      {Editor
        ? <Editor file={file} onSaved={handleSaved} />
        : (
          <div className="alert alert-warning">
            There is no editor for <strong>{file.kind}</strong> files. You can still download it.
          </div>
        )}
    </>
  );
}
