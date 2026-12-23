import { useCallback, useState } from 'react';

/**
 * Minimal HTML5 drag-and-drop reordering — no external DnD library.
 *
 * Usage:
 *   const drag = useDragList(ids, setIds);
 *   <li {...drag.itemProps(index)} className={drag.classFor(index)}>
 *
 * It reports the dragged index and the index being hovered so the caller can
 * style the drop target.
 */
export function useDragList(items, onReorder) {
  const [draggingIndex, setDraggingIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const move = useCallback((from, to) => {
    if (from === to || from == null || to == null) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onReorder(next);
  }, [items, onReorder]);

  const itemProps = useCallback((index) => ({
    draggable: true,
    onDragStart: (e) => {
      setDraggingIndex(index);
      e.dataTransfer.effectAllowed = 'move';
      // Firefox refuses to start a drag unless some data is set.
      e.dataTransfer.setData('text/plain', String(index));
    },
    onDragOver: (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setOverIndex(index);
    },
    onDragLeave: () => setOverIndex((cur) => (cur === index ? null : cur)),
    onDrop: (e) => {
      e.preventDefault();
      const from = draggingIndex ?? Number(e.dataTransfer.getData('text/plain'));
      move(from, index);
      setDraggingIndex(null);
      setOverIndex(null);
    },
    onDragEnd: () => {
      setDraggingIndex(null);
      setOverIndex(null);
    },
  }), [draggingIndex, move]);

  const classFor = useCallback((index) => [
    'page-chip',
    draggingIndex === index ? 'page-chip--dragging' : '',
    overIndex === index && draggingIndex !== index ? 'page-chip--over' : '',
  ].filter(Boolean).join(' '), [draggingIndex, overIndex]);

  /** Keyboard fallback so reordering is not mouse-only. */
  const nudge = useCallback((index, direction) => {
    const to = index + direction;
    if (to < 0 || to >= items.length) return;
    move(index, to);
  }, [items.length, move]);

  return { itemProps, classFor, nudge, draggingIndex, overIndex };
}
