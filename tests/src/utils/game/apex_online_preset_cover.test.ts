import {describe, expect, it} from 'vitest';
import {
  COVER_MAX_BYTES,
  COVER_TARGET_BYTES,
  coverCropRect,
  coverFallbackHue,
  dataUrlBytes,
  formatCompactCount,
  pickCoverEncoding,
} from '@/utils/game/apex_online_preset_cover.ts';

function dataUrlOfBytes(bytes: number): string {
  return `data:image/webp;base64,${Buffer.alloc(bytes).toString('base64')}`;
}

describe('apex online preset cover', () => {
  it('crops wide and tall sources to a centered 16:9 rect', () => {
    expect(coverCropRect(1920, 800)).toEqual({sx: 249, sy: 0, sw: 1422, sh: 800});
    expect(coverCropRect(1000, 1000)).toEqual({sx: 0, sy: 219, sw: 1000, sh: 563});
  });

  it('measures decoded data URL bytes including padding', () => {
    for (const size of [1, 2, 3, 1000]) expect(dataUrlBytes(dataUrlOfBytes(size))).toBe(size);
  });

  it('picks the first encoding under the soft target', () => {
    const big = dataUrlOfBytes(COVER_TARGET_BYTES + 10);
    const small = dataUrlOfBytes(COVER_TARGET_BYTES - 10);
    const smaller = dataUrlOfBytes(1000);
    expect(pickCoverEncoding([big, small, smaller])).toBe(small);
  });

  it('falls back to the smallest encoding under the hard limit, or null', () => {
    const a = dataUrlOfBytes(COVER_TARGET_BYTES + 3000);
    const b = dataUrlOfBytes(COVER_TARGET_BYTES + 1000);
    expect(pickCoverEncoding([a, b])).toBe(b);
    expect(pickCoverEncoding([dataUrlOfBytes(COVER_MAX_BYTES + 1)])).toBeNull();
    expect(pickCoverEncoding([])).toBeNull();
  });

  it('keeps a stable fallback hue and compact counts', () => {
    expect(coverFallbackHue('preset-1')).toBe(coverFallbackHue('preset-1'));
    expect(coverFallbackHue('preset-1')).toBeGreaterThanOrEqual(0);
    expect(coverFallbackHue('preset-1')).toBeLessThan(360);
    expect(formatCompactCount(9999, 'en-US')).toBe('9999');
    expect(formatCompactCount(12840, 'en-US')).toBe('12.8K');
  });
});
