import {describe, expect, it} from 'vitest';
import {aspectPresets} from '@/data/presets/apex_quick_preset.ts';
import {resolveGameResolution} from '@/utils/game/apex_quick_preset.ts';
import type {PrimaryDisplayInfo} from '@/types/apex_quick_preset.ts';

function screen(width: number, height: number): PrimaryDisplayInfo {
  return {width, height, aspectRatio: width / height, maxRefreshRate: 240};
}

describe('resolveGameResolution', () => {
  it('rounds the computed axis to a multiple of 10', () => {
    const qhd = screen(2560, 1440);
    expect(resolveGameResolution(qhd, 1.25, 'width')).toMatchObject({width: 2560, height: 2050});
    expect(resolveGameResolution(qhd, 1.3333, 'width')).toMatchObject({width: 2560, height: 1920});
    expect(resolveGameResolution(qhd, 1.25, 'height')).toMatchObject({width: 1800, height: 1440});
    expect(resolveGameResolution(qhd, 1.3333, 'height')).toMatchObject({width: 1920, height: 1440});
  });

  it('never yields a non-zero units digit for any preset on common screens', () => {
    for (const display of [screen(1920, 1080), screen(2560, 1440), screen(3440, 1440), screen(3840, 2160)]) {
      for (const preset of aspectPresets) {
        for (const axis of ['width', 'height'] as const) {
          const {width, height} = resolveGameResolution(display, preset.aspectValue, axis);
          expect(width % 10, `${preset.label} ${axis} on ${display.width}x${display.height}`).toBe(0);
          expect(height % 10, `${preset.label} ${axis} on ${display.width}x${display.height}`).toBe(0);
        }
      }
    }
  });

  it('keeps the locked axis at the native screen size', () => {
    const laptop = screen(1366, 768);
    expect(resolveGameResolution(laptop, 1.3333, 'width')).toMatchObject({width: 1366, height: 1020});
    expect(resolveGameResolution(laptop, 1.3333, 'height')).toMatchObject({width: 1020, height: 768});
  });
});
