import { useEffect, useMemo, useState } from 'react';
import SaveBar from './SaveBar.jsx';
import { getImageInfo, editImage, rawUrl } from '../../api/files.api.js';
import { toMessage } from '../../api/client.js';

const DEFAULTS = {
  rotate: 0,
  flipX: false,
  flipY: false,
  grayscale: false,
  brightness: 1,
  saturation: 1,
  blur: 0,
  sharpen: false,
  crop: null,
  resizeWidth: '',
  format: 'keep',
  quality: 90,
};

/**
 * Image editor.
 *
 * Everything in the left panel is a live CSS preview — fast, no server round
 * trips while the user plays. Pressing Save sends the same numbers to sharp,
 * which does the real pixel work. The crop is expressed in natural image
 * pixels so the backend and the preview agree.
 */
export default function ImageEditor({ file, onSaved }) {
  const [info, setInfo] = useState(null);
  const [ops, setOps] = useState(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saveAsNew, setSaveAsNew] = useState(true);
  const [cropDraft, setCropDraft] = useState({ left: 0, top: 0, width: '', height: '' });

  useEffect(() => {
    getImageInfo(file.id)
      .then((d) => {
        setInfo(d);
        setCropDraft({ left: 0, top: 0, width: d.width, height: d.height });
      })
      .catch((e) => setError(toMessage(e)));
  }, [file.id]);

  const set = (patch) => setOps((prev) => ({ ...prev, ...patch }));

  const dirty = useMemo(
    () => JSON.stringify(ops) !== JSON.stringify(DEFAULTS),
    [ops],
  );

  /** CSS approximation of the pipeline, for instant feedback. */
  const previewStyle = {
    transform: [
      `rotate(${ops.rotate}deg)`,
      ops.flipX ? 'scaleX(-1)' : '',
      ops.flipY ? 'scaleY(-1)' : '',
    ].filter(Boolean).join(' '),
    filter: [
      ops.grayscale ? 'grayscale(1)' : '',
      ops.brightness !== 1 ? `brightness(${ops.brightness})` : '',
      ops.saturation !== 1 ? `saturate(${ops.saturation})` : '',
      ops.blur > 0 ? `blur(${ops.blur}px)` : '',
    ].filter(Boolean).join(' '),
    maxWidth: '100%',
    maxHeight: '58vh',
    objectFit: 'contain',
    transition: 'transform .2s ease, filter .2s ease',
  };

  const applyCrop = () => {
    const crop = {
      left: Number(cropDraft.left) || 0,
      top: Number(cropDraft.top) || 0,
      width: Number(cropDraft.width) || 0,
      height: Number(cropDraft.height) || 0,
    };
    if (crop.width <= 0 || crop.height <= 0) {
      setError('Crop width and height must be greater than zero.');
      return;
    }
    setError(null);
    set({ crop });
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const payload = {
        rotate: ops.rotate || undefined,
        flipX: ops.flipX || undefined,
        flipY: ops.flipY || undefined,
        grayscale: ops.grayscale || undefined,
        brightness: ops.brightness !== 1 ? ops.brightness : undefined,
        saturation: ops.saturation !== 1 ? ops.saturation : undefined,
        blur: ops.blur > 0 ? ops.blur : undefined,
        sharpen: ops.sharpen || undefined,
        crop: ops.crop || undefined,
        resize: ops.resizeWidth ? { width: Number(ops.resizeWidth) } : undefined,
        format: ops.format !== 'keep' ? ops.format : undefined,
        quality: ops.format === 'jpeg' || ops.format === 'webp' ? Number(ops.quality) : undefined,
        saveAsNew,
      };
      const data = await editImage(file.id, payload);
      setOps(DEFAULTS);
      onSaved(data.file, data.savedAsNew);
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card shadow-card">
      <div className="card-header bg-white d-flex align-items-center gap-2">
        <i className="bi bi-image text-brand-600" />
        <span className="fw-medium">Image editor</span>
        {info && (
          <span className="badge text-bg-light fw-normal ms-auto">
            {info.width} × {info.height} px · {info.format}
          </span>
        )}
      </div>

      <div className="card-body">
        {error && <div className="alert alert-danger py-2 text-sm">{error}</div>}

        <div className="row g-3">
          {/* ------------------------------ preview ------------------------------ */}
          <div className="col-lg-7">
            <div className="transparency-grid d-flex align-items-center justify-content-center rounded border p-3"
                 style={{ minHeight: '58vh', overflow: 'hidden' }}>
              <img src={rawUrl(file)} alt={file.originalName} style={previewStyle} />
            </div>
            <p className="text-secondary text-xs mt-2 mb-0">
              Live preview is a CSS approximation. Saving re-renders the real pixels on the server.
            </p>
          </div>

          {/* ------------------------------ controls ----------------------------- */}
          <div className="col-lg-5">
            <div className="mb-3">
              <span className="form-label text-sm d-block">Rotate &amp; flip</span>
              <div className="btn-group btn-group-sm w-100" role="group">
                <button className="btn btn-outline-secondary"
                        onClick={() => set({ rotate: (ops.rotate - 90 + 360) % 360 })}>
                  <i className="bi bi-arrow-counterclockwise" />
                </button>
                <button className="btn btn-outline-secondary"
                        onClick={() => set({ rotate: (ops.rotate + 90) % 360 })}>
                  <i className="bi bi-arrow-clockwise" />
                </button>
                <button className={`btn btn-outline-secondary ${ops.flipX ? 'active' : ''}`}
                        onClick={() => set({ flipX: !ops.flipX })}>
                  <i className="bi bi-symmetry-vertical" />
                </button>
                <button className={`btn btn-outline-secondary ${ops.flipY ? 'active' : ''}`}
                        onClick={() => set({ flipY: !ops.flipY })}>
                  <i className="bi bi-symmetry-horizontal" />
                </button>
              </div>
              <p className="text-secondary text-xs mt-1 mb-0">Rotation: {ops.rotate}°</p>
            </div>

            <div className="mb-3">
              <label className="form-label text-sm mb-1">
                Brightness <span className="text-secondary">{ops.brightness.toFixed(2)}×</span>
              </label>
              <input type="range" className="form-range" min="0.2" max="2" step="0.05"
                     value={ops.brightness}
                     onChange={(e) => set({ brightness: Number(e.target.value) })} />

              <label className="form-label text-sm mb-1">
                Saturation <span className="text-secondary">{ops.saturation.toFixed(2)}×</span>
              </label>
              <input type="range" className="form-range" min="0" max="3" step="0.05"
                     value={ops.saturation}
                     onChange={(e) => set({ saturation: Number(e.target.value) })} />

              <label className="form-label text-sm mb-1">
                Blur <span className="text-secondary">{ops.blur}</span>
              </label>
              <input type="range" className="form-range" min="0" max="20" step="0.5"
                     value={ops.blur}
                     onChange={(e) => set({ blur: Number(e.target.value) })} />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="gs"
                       checked={ops.grayscale} onChange={(e) => set({ grayscale: e.target.checked })} />
                <label className="form-check-label text-sm" htmlFor="gs">Grayscale</label>
              </div>
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="sh"
                       checked={ops.sharpen} onChange={(e) => set({ sharpen: e.target.checked })} />
                <label className="form-check-label text-sm" htmlFor="sh">Sharpen</label>
              </div>
            </div>

            <fieldset className="border rounded p-2 mb-3">
              <legend className="float-none w-auto px-1 text-sm mb-0">Crop (pixels)</legend>
              <div className="row g-2">
                {[
                  ['left', 'X'], ['top', 'Y'], ['width', 'Width'], ['height', 'Height'],
                ].map(([key, label]) => (
                  <div className="col-6" key={key}>
                    <label className="form-label text-xs mb-1">{label}</label>
                    <input
                      type="number" min="0" className="form-control form-control-sm"
                      value={cropDraft[key]}
                      onChange={(e) => setCropDraft((p) => ({ ...p, [key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
              <div className="d-flex gap-2 mt-2">
                <button className="btn btn-sm btn-outline-primary" onClick={applyCrop}>
                  <i className="bi bi-crop me-1" />Queue crop
                </button>
                {ops.crop && (
                  <button className="btn btn-sm btn-outline-danger" onClick={() => set({ crop: null })}>
                    Remove crop
                  </button>
                )}
              </div>
              {ops.crop && (
                <p className="text-success text-xs mb-0 mt-2">
                  Queued: {ops.crop.width}×{ops.crop.height} at ({ops.crop.left}, {ops.crop.top})
                </p>
              )}
            </fieldset>

            <div className="row g-2">
              <div className="col-6">
                <label className="form-label text-sm mb-1" htmlFor="rw">Resize width</label>
                <input id="rw" type="number" min="1" className="form-control form-control-sm"
                       placeholder={info ? String(info.width) : 'px'}
                       value={ops.resizeWidth}
                       onChange={(e) => set({ resizeWidth: e.target.value })} />
              </div>
              <div className="col-6">
                <label className="form-label text-sm mb-1" htmlFor="fmt">Output format</label>
                <select id="fmt" className="form-select form-select-sm"
                        value={ops.format} onChange={(e) => set({ format: e.target.value })}>
                  <option value="keep">Keep original</option>
                  <option value="png">PNG</option>
                  <option value="jpeg">JPEG</option>
                  <option value="webp">WebP</option>
                </select>
              </div>
              {(ops.format === 'jpeg' || ops.format === 'webp') && (
                <div className="col-12">
                  <label className="form-label text-sm mb-1">Quality {ops.quality}</label>
                  <input type="range" className="form-range" min="30" max="100"
                         value={ops.quality} onChange={(e) => set({ quality: Number(e.target.value) })} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <SaveBar
        saveAsNew={saveAsNew}
        onChangeSaveAsNew={setSaveAsNew}
        onSave={save}
        onReset={() => setOps(DEFAULTS)}
        busy={busy}
        dirty={dirty}
      />
    </div>
  );
}
