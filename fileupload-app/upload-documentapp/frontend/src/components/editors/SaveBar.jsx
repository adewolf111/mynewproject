/**
 * The save control shared by all three editors.
 *
 * "Save as a new copy" is the default everywhere: an edit should never be able
 * to destroy the original by accident. Switching the toggle off overwrites in
 * place and bumps the record's version.
 */
export default function SaveBar({
  saveAsNew, onChangeSaveAsNew, onSave, onReset,
  busy, dirty, children,
}) {
  return (
    <div className="card-footer bg-white">
      <div className="d-flex flex-wrap align-items-center gap-3">
        <div className="form-check form-switch mb-0">
          <input
            className="form-check-input"
            type="checkbox"
            role="switch"
            id="saveAsNew"
            checked={saveAsNew}
            onChange={(e) => onChangeSaveAsNew(e.target.checked)}
            disabled={busy}
          />
          <label className="form-check-label text-sm" htmlFor="saveAsNew">
            {saveAsNew
              ? <>Save as a <strong>new copy</strong></>
              : <>Overwrite the <strong>original</strong></>}
          </label>
        </div>

        {children}

        <div className="ms-auto d-flex gap-2">
          {onReset && (
            <button className="btn btn-outline-secondary" onClick={onReset} disabled={busy || !dirty}>
              <i className="bi bi-arrow-counterclockwise me-1" />Reset
            </button>
          )}
          <button className="btn btn-primary bg-brand-600 border-0" onClick={onSave} disabled={busy || !dirty}>
            {busy
              ? <><span className="spinner-border spinner-border-sm me-2" />Saving…</>
              : <><i className="bi bi-save me-2" />Save changes</>}
          </button>
        </div>
      </div>

      {!saveAsNew && (
        <p className="text-danger text-xs mb-0 mt-2">
          <i className="bi bi-exclamation-triangle me-1" />
          Overwriting replaces the stored file. There is no undo.
        </p>
      )}
    </div>
  );
}
