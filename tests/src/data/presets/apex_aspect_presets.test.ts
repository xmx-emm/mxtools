import {describe, expect, it} from 'vitest';
import {
  ASPECT_CUSTOM_MAX,
  ASPECT_CUSTOM_MIN,
  aspectPresets,
  aspectRatioParts,
  aspectValueFromRatio,
  findAspectPresetByValue,
  formatAspectRatio,
  normalizeCustomAspectValue,
} from '@/data/presets/apex_quick_preset.ts';

describe('aspect presets', () => {
  it('offers common and ultrawide ratios with unique 4-decimal values', () => {
    const labels = aspectPresets.map(preset => preset.label);
    for (const label of ['4:3', '16:10', '16:9', '21:9', '32:9']) expect(labels).toContain(label);
    const values = aspectPresets.map(preset => preset.aspectValue);
    expect(new Set(values).size).toBe(values.length);
    for (const value of values) expect(Number(value.toFixed(4))).toBe(value);
  });

  it('computes and bounds custom ratios', () => {
    expect(aspectValueFromRatio(16, 9)).toBe(1.7778);
    expect(aspectValueFromRatio(9, 16)).toBeNull();
    expect(aspectValueFromRatio(50, 10)).toBeNull();
    expect(aspectValueFromRatio(0, 9)).toBeNull();
    expect(normalizeCustomAspectValue(ASPECT_CUSTOM_MIN - 0.1)).toBeNull();
    expect(normalizeCustomAspectValue(ASPECT_CUSTOM_MAX)).toBe(ASPECT_CUSTOM_MAX);
  });

  it('formats presets by label and custom values as integer ratios', () => {
    expect(formatAspectRatio(1.7778)).toBe('16:9');
    expect(findAspectPresetByValue(aspectValueFromRatio(32, 18)!)?.label).toBe('16:9');
    const custom = aspectValueFromRatio(18, 7)!;
    expect(findAspectPresetByValue(custom)).toBeUndefined();
    expect(formatAspectRatio(custom)).toBe('18:7');
    expect(aspectRatioParts(custom)).toMatchObject({width: 18, height: 7});
  });
});
