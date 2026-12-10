import {describe, expect, it} from 'vitest';
import {graphicsQualityPresets} from '@/data/presets/apex_quick_preset.ts';
import {predictQuickPresetVideoValues} from '@/utils/game/apex_quick_preset.ts';
import {hasOutOfPresetVideoValues} from '@/utils/game/apex_store_helpers.ts';

describe('quick preset read-only prediction', () => {
  it('detects out-of-preset values with plain or quoted keys', () => {
    expect(hasOutOfPresetVideoValues({'setting.csm_cascade_res': '128'})).toBe(true);
    expect(hasOutOfPresetVideoValues({'"setting.csm_cascade_res"': '128'})).toBe(true);
    expect(hasOutOfPresetVideoValues({'setting.csm_cascade_res': '1024'})).toBe(false);
    expect(hasOutOfPresetVideoValues({})).toBe(false);
  });

  it('predicts on a copy without mutating the current values', () => {
    const base = {'setting.csm_cascade_res': '128'};
    const predicted = predictQuickPresetVideoValues(base, {
      enableGraphicsPreset: false, graphicsPresetId: '', videoOptions: {},
    });
    expect(predicted).not.toBe(base);
    expect(base).toEqual({'setting.csm_cascade_res': '128'});
  });

  it('applies the chosen graphics preset values on top of the base', () => {
    const preset = graphicsQualityPresets[0]!;
    const predicted = predictQuickPresetVideoValues({}, {
      enableGraphicsPreset: true, graphicsPresetId: preset.identifier, videoOptions: {},
    });
    for (const [key, value] of Object.entries(preset.values)) expect(predicted[key]).toBe(value);
    expect(hasOutOfPresetVideoValues(predicted)).toBe(
      hasOutOfPresetVideoValues({...preset.values}),
    );
  });
});
