import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

const read = (path: string) => readFileSync(resolve(path), 'utf8');

describe('inline number input height', () => {
  it('defines one 24px input role', () => {
    expect(read('src/assets/styles/global.css')).toContain('--app-control-height-input: 24px;');
  });

  it.each([
    ['apex', 'src/components/game/apex/common/ApexNumberInput.vue', '.apex_number_input {'],
    ['pubg', 'src/components/game/pubg/common/PubgNumberInput.vue', '.pubg_number_input {'],
  ])('%s number input uses the shared input height', (_game, path, selector) => {
    const source = read(path);
    const start = source.indexOf(selector);
    const rule = source.slice(start, source.indexOf('}', start));
    expect(rule).toContain('min-height: var(--app-control-height-input);');
    expect(rule).toContain('height: var(--app-control-height-input);');
  });
});
