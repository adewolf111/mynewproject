import { NavLink } from 'react-router-dom';
import { useFiles } from '../context/FilesContext.jsx';

const LINKS = [
  { to: '/', label: 'Library', icon: 'bi-collection' },
  { to: '/merge', label: 'Merge', icon: 'bi-layers' },
];

export default function Navbar() {
  const { files, selectedIds } = useFiles();

  return (
    <nav className="navbar navbar-expand-md bg-white border-bottom sticky-top">
      <div className="container-xl">
        <NavLink className="navbar-brand d-flex align-items-center gap-2 fw-semibold" to="/">
          <span className="d-inline-flex align-items-center justify-content-center rounded bg-brand-500 text-white"
                style={{ width: 32, height: 32 }}>
            <i className="bi bi-file-earmark-arrow-up" />
          </span>
          <span>upload<span className="text-brand-600">-document</span>app</span>
        </NavLink>

        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav">
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="nav">
          <ul className="navbar-nav me-auto">
            {LINKS.map((l) => (
              <li className="nav-item" key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `nav-link d-flex align-items-center gap-2 ${isActive ? 'fw-semibold text-brand-700' : ''}`}
                >
                  <i className={`bi ${l.icon}`} />
                  {l.label}
                  {l.to === '/merge' && selectedIds.length > 0 && (
                    <span className="badge rounded-pill text-bg-primary">{selectedIds.length}</span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <span className="text-secondary text-sm">
            <i className="bi bi-hdd me-1" />
            {files.length} file{files.length === 1 ? '' : 's'} stored
          </span>
        </div>
      </div>
    </nav>
  );
}
