import { useEffect, useMemo, useState } from 'react';
import SaveBar from './SaveBar.jsx';
import { getDocxText, editDocx } from '../../api/files.api.js';
import { toMessage } from '../../api/client.js';

/**
 * Word document editor.
 *
 * The round trip is TEXT-level: mammoth extracts the paragraphs, the user edits
 * them as lines, and the `docx` writer builds a fresh document. Formatting in
 * the original is therefore not preserved — which is why the panel says so and
 * why "save as a new copy" stays on by default.
 *
 * Lines starting with #, ## or ### become Word headings on save.
 */
export default function DocxEditor({ file, onSaved }) {
  const [original, setOriginal] = useState(null);
  const [text, setText] = useState('');
  const [html, setHtml] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [showPreview, setShowPreview] = useState(true);
  const [saveAsNew, setSaveAsNew] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getDocxText(file.id)
      .then((d) => {
        const joined = d.paragraphs.join('\n');
        setOriginal(joined);
        setText(joined);
        setHtml(d.html);
        setWarnings(d.warnings || []);
      })
      .catch((e) => setError(toMessage(e)));
  }, [file.id]);

  const dirty = original != null && text !== original;

  const stats = useMemo(() => {
    const lines = text.split('\n');
    return {
      lines: lines.length,
      words: text.trim() ? text.trim().split(/\s+/).length : 0,
      characters: text.length,
      headings: lines.filter((l) => /^#{1,3}\s+/.test(l)).length,
    };
  }, [text]);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await editDocx(file.id, { paragraphs: text.split('\n'), saveAsNew });
      setOriginal(text);
      onSaved(data.file, data.savedAsNew);
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (error && original == null) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (original == null) {
    return (
      <div className="text-center py-5 text-secondary">
        <span className="spinner-border spinner-border-sm me-2" />Extracting the document text…
      </div>
    );
  }

  return (
    <div className="card shadow-card">
      <div className="card-header bg-white d-flex flex-wrap align-items-center gap-2">
        <i className="bi bi-file-earmark-word text-primary" />
        <span className="fw-medium">Word document editor</span>
        <span className="badge text-bg-light fw-normal">
          {stats.words} words · {stats.lines} lines
        </span>
        <button
          className="btn btn-sm btn-outline-secondary ms-auto"
          onClick={() => setShowPreview((v) => !v)}
        >
          <i className={`bi ${showPreview ? 'bi-eye-slash' : 'bi-eye'} me-1`} />
          {showPreview ? 'Hide' : 'Show'} original
        </button>
      </div>

      <div className="card-body">
        {error && <div className="alert alert-danger py-2 text-sm">{error}</div>}

        <div className="alert alert-warning py-2 text-sm">
          <i className="bi bi-info-circle me-2" />
          This is a <strong>text-level</strong> editor. Saving rebuilds the .docx from the lines
          below, so tables, images and rich formatting in the original are not carried over.
          {warnings.length > 0 && (
            <span> The original contained {warnings.length} element(s) mammoth could not map.</span>
          )}
        </div>

        <div className="row g-3">
          <div className={showPreview ? 'col-lg-7' : 'col-12'}>
            <label className="form-label text-sm mb-1" htmlFor="docxText">
              Editable text — one paragraph per line
            </label>
            <textarea
              id="docxText"
              className="form-control font-mono"
              style={{ minHeight: '55vh', fontSize: '.9rem', lineHeight: 1.6 }}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck
            />
            <p className="text-secondary text-xs mt-2 mb-0">
              Prefix a line with <code>#</code>, <code>##</code> or <code>###</code> to make it a
              Word heading. {stats.headings > 0 && `${stats.headings} heading(s) detected.`}
            </p>
          </div>

          {showPreview && (
            <div className="col-lg-5">
              <span className="form-label text-sm d-block mb-1">Original document (read-only)</span>
              <div
                className="border rounded bg-white p-3"
                style={{ height: '55vh', overflowY: 'auto', fontSize: '.9rem' }}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          )}
        </div>
      </div>

      <SaveBar
        saveAsNew={saveAsNew}
        onChangeSaveAsNew={setSaveAsNew}
        onSave={save}
        onReset={() => setText(original)}
        busy={busy}
        dirty={dirty}
      >
        {dirty && <span className="text-warning text-sm"><i className="bi bi-pencil me-1" />Unsaved changes</span>}
      </SaveBar>
    </div>
  );
}
