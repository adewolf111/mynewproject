import { Link } from 'react-router-dom';
import UploadZone from '../components/UploadZone.jsx';
import FileGrid from '../components/FileGrid.jsx';
import { useFiles } from '../context/FilesContext.jsx';

export default function LibraryPage() {
  const { files, selectedIds } = useFiles();

  return (
    <div className="row g-4">
      <div className="col-xl-4">
        <UploadZone />

        <div className="card shadow-card mt-3">
          <div className="card-body">
            <h3 className="h6 mb-2"><i className="bi bi-lightbulb me-2 text-warning" />What you can do</h3>
            <ol className="text-sm text-secondary mb-0 ps-3">
              <li className="mb-1">Upload images, PDFs and Word files.</li>
              <li className="mb-1">Tick the boxes on any two files, then merge them into one PDF.</li>
              <li className="mb-1">Open <strong>Edit</strong> on a file to change it and save back or save a copy.</li>
              <li>Download any version at any time.</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="col-xl-8">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <div>
            <h1 className="h4 mb-1">Your library</h1>
            <p className="text-secondary text-sm mb-0">
              {files.length} file{files.length === 1 ? '' : 's'} stored.
              {' '}Tick files to queue them for merging.
            </p>
          </div>

          {selectedIds.length > 0 && (
            <Link to="/merge" className="btn btn-primary bg-brand-600 border-0 ms-auto">
              <i className="bi bi-layers me-2" />
              Merge {selectedIds.length} selected
            </Link>
          )}
        </div>

        <FileGrid />
      </div>
    </div>
  );
}
