import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as filesApi from '../api/files.api.js';
import { toMessage } from '../api/client.js';

const FilesContext = createContext(null);

/**
 * One source of truth for the file list, the merge selection and toasts.
 * Every page reads from here, so an upload on one page is visible on another
 * without a refetch-per-component dance.
 */
export function FilesProvider({ children }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, variant = 'success') => {
    const id = crypto.randomUUID();
    setToasts((t) => [...t, { id, message, variant }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      setFiles(await filesApi.listFiles());
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  /** Merge selection keeps insertion order — that order IS the merge order. */
  const toggleSelected = useCallback((id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const clearSelection = useCallback(() => setSelectedIds([]), []);

  const setSelectionOrder = useCallback((ids) => setSelectedIds(ids), []);

  /** Replace one record in place (after an edit) or prepend it (after a create). */
  const upsertFile = useCallback((file) => {
    setFiles((prev) => {
      const i = prev.findIndex((f) => f.id === file.id);
      if (i === -1) return [file, ...prev];
      const next = [...prev];
      next[i] = file;
      return next;
    });
  }, []);

  const removeFileLocal = useCallback((id) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }, []);

  const value = useMemo(() => ({
    files, loading, error, refresh,
    selectedIds, toggleSelected, clearSelection, setSelectionOrder,
    upsertFile, removeFileLocal,
    toasts, pushToast, dismissToast,
  }), [files, loading, error, refresh, selectedIds, toggleSelected, clearSelection,
    setSelectionOrder, upsertFile, removeFileLocal, toasts, pushToast, dismissToast]);

  return <FilesContext.Provider value={value}>{children}</FilesContext.Provider>;
}

export function useFiles() {
  const ctx = useContext(FilesContext);
  if (!ctx) throw new Error('useFiles must be used inside <FilesProvider>');
  return ctx;
}
