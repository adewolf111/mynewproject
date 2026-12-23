import { useFiles } from '../context/FilesContext.jsx';

const VARIANT = {
  success: { bg: 'text-bg-success', icon: 'bi-check-circle' },
  danger: { bg: 'text-bg-danger', icon: 'bi-exclamation-triangle' },
  info: { bg: 'text-bg-primary', icon: 'bi-info-circle' },
};

export default function Toasts() {
  const { toasts, dismissToast } = useFiles();

  return (
    <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1080 }}>
      {toasts.map((t) => {
        const v = VARIANT[t.variant] || VARIANT.info;
        return (
          <div key={t.id} className={`toast show align-items-center ${v.bg} border-0 mb-2 shadow-lift`}>
            <div className="d-flex">
              <div className="toast-body d-flex align-items-start gap-2">
                <i className={`bi ${v.icon} mt-1`} />
                <span className="text-sm">{t.message}</span>
              </div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                aria-label="Dismiss"
                onClick={() => dismissToast(t.id)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
