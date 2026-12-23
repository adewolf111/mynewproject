import { useState } from 'react';
import FileCard from './FileCard.jsx';
import PreviewModal from './PreviewModal.jsx';
import { useFiles } from '../context/FilesContext.jsx';
import { deleteFile, convertToPdf } from '../api/files.api.js';
import { toMessage } from '../api/client.js';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'image', label: 'Images' },
  { key: 'pdf', label: 'PDFs' },
  { key: 'docx', label: 'Word' },
];

export default function FileGrid() {
  const {
    files, loading, error, selectedIds, toggleSelected,
    upsertFile, removeFileLocal, pushToast,
  } = useFiles();

  const [preview, setPreview] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);

  const visible = files
    .filter((f) => filter === 'all' || f.kind === filter)
    .filter((f) => f.originalName.toLowerCase().includes(search.trim().toLowerCase()));

  const handleDelete = async (file) => {
    if (!window.confirm(`Delete "${file.originalName}"? This cannot be undone.`)) return;
    setBusyId(file.id);
    try {
      await deleteFile(file.id);
      removeFileLocal(file.id);
      pushToast(`Deleted ${file.originalName}.`, 'info');
    } catch (e) {
      pushToast(toMessage(e), 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleConvert = async (file) => {
    setBusyId(file.id);
    try {
      const created = await convertToPdf(file.id);
      upsertFile(created);
      pushToast(`Created ${created.originalName}.`);
    } catch (e) {
      pushToast(toMessage(e), 'danger');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5 text-secondary">
        <span className="spinner-border spinner-border-sm me-2" />
        Loading your files…
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger">
        <i className="bi bi-exclamation-triangle me-2" />{error}
      </div>
    );
  }

  return (
    <>
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        <div className="btn-group btn-group-sm" role="group" aria-label="Filter by type">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`btn ${filter === f.key ? 'btn-primary bg-brand-600 border-0' : 'btn-outline-secondary'}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="ms-auto" style={{ maxWidth: 280, width: '100%' }}>
          <div className="input-group input-group-sm">
            <span className="input-group-text bg-white"><i className="bi bi-search" /></span>
            <input
              className="form-control"
              placeholder="Search by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card shadow-card">
          <div className="card-body text-center py-5">
            <i className="bi bi-inbox display-6 text-secondary" />
            <p className="mb-0 mt-2 text-secondary">
              {files.length === 0
                ? 'No files yet — upload something above.'
                : 'Nothing matches that filter.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xxl-4 g-3">
          {visible.map((file) => (
            <div className="col" key={file.id}>
              <FileCard
                file={file}
                selected={selectedIds.includes(file.id)}
                busy={busyId === file.id}
                onToggleSelect={toggleSelected}
                onPreview={setPreview}
                onDelete={handleDelete}
                onConvert={handleConvert}
              />
            </div>
          ))}
        </div>
      )}

      <PreviewModal file={preview} onClose={() => setPreview(null)} />
    </>
  );
}
