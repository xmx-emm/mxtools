/**
 * Online preset cover helpers: client-side resize before upload, the
 * generated fallback for presets without a cover, and compact counters for
 * the dense card grid.
 */

export const COVER_WIDTH = 640;
export const COVER_HEIGHT = 360;
/** Must stay below the server and Rust limit (200 KB decoded). */
export const COVER_MAX_BYTES = 190 * 1024;
/**
 * 封面走对象存储与每次列表加载，按“够清晰即可”压缩：卡片最宽约 300 CSS px，
 * 640×360 足够 2 倍屏显示；WebP 质量从 0.78 起逐级降低，首个不超过此软目标的
 * 结果即被采用，复杂画面再退到硬上限内体积最小的一档。
 */
export const COVER_TARGET_BYTES = 36 * 1024;
export const COVER_QUALITIES = [0.78, 0.7, 0.62, 0.55, 0.48] as const;
export const COVER_ACCEPT = 'image/png,image/jpeg,image/webp';

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Centered crop of the source to the 16:9 cover ratio ("object-fit: cover"). */
export function coverCropRect(width: number, height: number): CropRect {
  const ratio = COVER_WIDTH / COVER_HEIGHT;
  if (width / height > ratio) {
    const sw = Math.round(height * ratio);
    return {sx: Math.round((width - sw) / 2), sy: 0, sw, sh: height};
  }
  const sh = Math.round(width / ratio);
  return {sx: 0, sy: Math.round((height - sh) / 2), sw: width, sh};
}

/** Decoded byte size of a base64 data URL. */
export function dataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor(base64.length * 3 / 4) - padding;
}

/**
 * 从若干质量档的编码结果中选出上传用的一档：第一个不超过软目标的结果；
 * 都超过时取硬上限内最小的一档；仍然超限返回 null。
 */
export function pickCoverEncoding(candidates: readonly string[]): string | null {
  let smallest: string | null = null;
  for (const dataUrl of candidates) {
    const bytes = dataUrlBytes(dataUrl);
    if (bytes <= COVER_TARGET_BYTES) return dataUrl;
    if (bytes <= COVER_MAX_BYTES && (!smallest || bytes < dataUrlBytes(smallest))) smallest = dataUrl;
  }
  return smallest;
}

/**
 * Crops and scales a picked image to 640×360 WebP (JPEG where WebP encoding is
 * unavailable) and compresses it as far as it stays clear; see
 * `COVER_TARGET_BYTES`. Rejects with `apex.onlinePresets.coverTooLarge` when
 * even the lowest quality is too big (e.g. pure noise).
 */
export async function resizeCoverImage(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = COVER_WIDTH;
    canvas.height = COVER_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('apex.onlinePresets.coverInvalid');
    const {sx, sy, sw, sh} = coverCropRect(bitmap.width, bitmap.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, COVER_WIDTH, COVER_HEIGHT);
    const webp = canvas.toDataURL('image/webp', COVER_QUALITIES[0]).startsWith('data:image/webp');
    const type = webp ? 'image/webp' : 'image/jpeg';
    const candidates: string[] = [];
    for (const quality of COVER_QUALITIES) {
      const dataUrl = canvas.toDataURL(type, quality);
      candidates.push(dataUrl);
      // 已经达到软目标就不必继续降质量。
      if (dataUrlBytes(dataUrl) <= COVER_TARGET_BYTES) break;
    }
    const picked = pickCoverEncoding(candidates);
    if (!picked) throw new Error('apex.onlinePresets.coverTooLarge');
    return picked;
  } finally {
    bitmap.close();
  }
}

/** Stable hue per preset so a cover-less card keeps the same generated look. */
export function coverFallbackHue(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

/** 12840 → "1.3万" / "12.8K"; small numbers stay exact. */
export function formatCompactCount(value: number, locale: string): string {
  if (value < 10_000) return String(value);
  return new Intl.NumberFormat(locale, {notation: 'compact', maximumFractionDigits: 1}).format(value);
}
