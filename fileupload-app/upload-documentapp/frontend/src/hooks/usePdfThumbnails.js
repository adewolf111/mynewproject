import { useEffect, useState } from 'react';

/**
 * Renders every page of a PDF to a small data-URL thumbnail with pdf.js.
 *
 * Why client-side: the server would otherwise need a rasteriser (poppler or a
 * headless browser) just to draw previews. pdf.js already ships a renderer and
 * the browser has a canvas, so the work happens where the pixels are needed.
 *
 * Returns { thumbs, loading, failed } — `failed` lets the caller fall back to
 * plain numbered placeholders instead of breaking the editor.
 */
export function usePdfThumbnails(url, pageCount, maxWidth = 150) {
  const [thumbs, setThumbs] = useState([]);
  const [loading, setLoading] = useState(Boolean(url));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url || !pageCount) return undefined;

    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setThumbs([]);

    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        // Vite turns this into a hashed asset URL and serves the worker from
        // our own origin, which keeps it working offline and behind a proxy.
        const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

        const doc = await pdfjs.getDocument({ url }).promise;
        const rendered = [];

        for (let n = 1; n <= doc.numPages; n += 1) {
          if (cancelled) break;
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: maxWidth / base.width });

          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
          rendered.push(canvas.toDataURL('image/png'));

          // Publish progressively so long documents show something immediately.
          if (!cancelled) setThumbs([...rendered]);
        }

        if (!cancelled) setLoading(false);
      } catch (err) {
        console.warn('PDF thumbnail rendering failed:', err);
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [url, pageCount, maxWidth]);

  return { thumbs, loading, failed };
}
