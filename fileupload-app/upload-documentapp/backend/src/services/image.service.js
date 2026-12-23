/** Image editing via sharp: crop, rotate, flip, resize, filters, format change. */
import sharp from 'sharp';
import { resolveStoredPath } from '../config/index.js';
import { ApiError } from '../utils/ApiError.js';

const OUTPUT_FORMATS = {
  png: { mime: 'image/png', ext: '.png' },
  jpeg: { mime: 'image/jpeg', ext: '.jpg' },
  webp: { mime: 'image/webp', ext: '.webp' },
};

export async function getImageInfo(record) {
  const meta = await sharp(resolveStoredPath(record)).metadata();
  return {
    width: meta.width,
    height: meta.height,
    format: meta.format,
    hasAlpha: Boolean(meta.hasAlpha),
    space: meta.space,
  };
}

/**
 * @param {object} record
 * @param {object} ops
 * @param {number}  [ops.rotate]      degrees, any multiple of 90 (or arbitrary)
 * @param {boolean} [ops.flipY]       mirror vertically
 * @param {boolean} [ops.flipX]       mirror horizontally
 * @param {{left:number,top:number,width:number,height:number}} [ops.crop]
 * @param {{width?:number,height?:number}} [ops.resize]
 * @param {boolean} [ops.grayscale]
 * @param {number}  [ops.brightness]  1 = unchanged
 * @param {number}  [ops.saturation]  1 = unchanged
 * @param {number}  [ops.blur]        sigma, 0 = off
 * @param {boolean} [ops.sharpen]
 * @param {'png'|'jpeg'|'webp'} [ops.format]
 * @param {number}  [ops.quality]     1-100, lossy formats only
 * @returns {Promise<{buffer:Buffer, mime:string, ext:string}>}
 */
export async function applyImageEdits(record, ops = {}) {
  /*
   * Two passes on purpose.
   *
   * sharp keeps only ONE rotation stage in a pipeline, and if .rotate() is
   * called before .extract() the rotation happens FIRST — so a crop expressed
   * in the coordinates the user saw would land in the wrong place. Pass 1
   * therefore settles orientation + crop and flushes to a buffer; pass 2 does
   * the user's rotation and everything after it.
   */

  // --- pass 1: EXIF orientation, then crop in the coordinates the user sees ---
  const normalised = await sharp(resolveStoredPath(record)).rotate().toBuffer();
  const base = await sharp(normalised).metadata();

  let stage1 = sharp(normalised);
  if (ops.crop) {
    const left = Math.max(0, Math.round(ops.crop.left ?? 0));
    const top = Math.max(0, Math.round(ops.crop.top ?? 0));
    const width = Math.round(ops.crop.width ?? 0);
    const height = Math.round(ops.crop.height ?? 0);
    if (width <= 0 || height <= 0) throw ApiError.badRequest('Crop width and height must be positive.');
    if (left + width > base.width || top + height > base.height) {
      throw ApiError.badRequest(`Crop is outside the image (${base.width}x${base.height}).`);
    }
    stage1 = stage1.extract({ left, top, width, height });
  }
  const cropped = ops.crop ? await stage1.toBuffer() : normalised;

  // --- pass 2: transforms, filters, output format ---
  let pipeline = sharp(cropped);

  if (ops.rotate) {
    pipeline = pipeline.rotate(Number(ops.rotate), { background: { r: 255, g: 255, b: 255, alpha: 0 } });
  }
  if (ops.flipY) pipeline = pipeline.flip();
  if (ops.flipX) pipeline = pipeline.flop();

  if (ops.resize?.width || ops.resize?.height) {
    pipeline = pipeline.resize({
      width: ops.resize.width ? Math.round(ops.resize.width) : null,
      height: ops.resize.height ? Math.round(ops.resize.height) : null,
      fit: 'inside',
      withoutEnlargement: false,
    });
  }

  if (ops.grayscale) pipeline = pipeline.grayscale();
  if (ops.brightness != null || ops.saturation != null) {
    pipeline = pipeline.modulate({
      brightness: Number(ops.brightness ?? 1),
      saturation: Number(ops.saturation ?? 1),
    });
  }
  if (ops.blur > 0) pipeline = pipeline.blur(Number(ops.blur));
  if (ops.sharpen) pipeline = pipeline.sharpen();

  const formatKey = OUTPUT_FORMATS[ops.format]
    ? ops.format
    : base.format === 'jpeg' ? 'jpeg' : base.format === 'webp' ? 'webp' : 'png';
  const target = OUTPUT_FORMATS[formatKey];
  const quality = Math.min(100, Math.max(1, Number(ops.quality) || 90));

  pipeline = formatKey === 'png'
    ? pipeline.png({ compressionLevel: 9 })
    : pipeline[formatKey]({ quality });

  return { buffer: await pipeline.toBuffer(), mime: target.mime, ext: target.ext };
}
