import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const dialog = readFileSync('src/components/game/apex/preset/ApexQuickPresetDialog.vue', 'utf8');
const menu = readFileSync('src/components/game/common/AspectPreset.vue', 'utf8');

function rule(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
}

describe('quick preset overview header', () => {
  it('uses a neutral surface instead of a primary tint', () => {
    const overview = rule(dialog, '.quick-preset-overview-section');
    expect(overview).toContain('background: var(--app-layer-raised)');
    expect(overview).toContain('border-bottom: 1px solid var(--app-border)');
    expect(overview).not.toContain('--v-theme-primary');
  });

  it('aligns every value row to the compact control height', () => {
    expect(rule(dialog, '.info-val')).toContain('min-height: var(--app-control-height-compact)');
  });
});

describe('aspect pickers share the custom ratio input', () => {
  it('renders plain preset labels and the custom input in both pickers', () => {
    for (const source of [dialog, menu]) {
      expect(source).toContain('<ApexAspectCustomInput');
      expect(source).toMatch(/{{ item.label }}|:title="item.label"/);
      expect(source).not.toContain('t(item.label)');
    }
  });
});

describe('quick preset custom aspect option', () => {
  it('shows the custom ratio input only after the custom toggle is selected', () => {
    expect(dialog).toContain('<v-btn :value="ASPECT_CUSTOM_OPTION" size="small">');
    expect(dialog).toMatch(/<ApexAspectCustomInput\s+v-if="aspect_custom_mode"\s+hide-label/);
  });
});

describe('quick preset aspect line layout', () => {
  it('gives the preset toggle its own row before the custom input', () => {
    expect(dialog).toContain('quick-preset-setting-line quick-preset-aspect-line');
    expect(rule(dialog, '.quick-preset-aspect-line')).toContain('flex-wrap: wrap');
    expect(rule(dialog, '.quick-preset-aspect-line > .quick-preset-segment-scroll')).toContain('flex-basis: 100%');
  });
});
