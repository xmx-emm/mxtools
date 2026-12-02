import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const source = readFileSync('src/components/game/apex/launch/ApexSelectLaunchOptions.vue', 'utf8').replace(/\r\n/g, '\n');

function rule(selector: string): string {
  const start = source.indexOf(`\n${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
}

describe('Apex inline input labels', () => {
  it('sizes letterbox aspect fields by content instead of a zero flex basis', () => {
    const field = rule('.letterbox_aspect_field');
    expect(field).toContain('flex: 0 1 auto');
    expect(field).not.toContain('flex: 1 1 0');
  });

  it('gives width/height and aspect labels one shared size and color', () => {
    const shared = rule('.input_inline_label,\n.letterbox_aspect_label');
    expect(shared).toContain('font-size: 13px');
    expect(shared).toContain('var(--v-medium-emphasis-opacity)');
    const inline = rule('.letterbox_aspect_inline');
    expect(inline).not.toContain('color:');
    expect(inline).not.toContain('font-size:');
  });
});
