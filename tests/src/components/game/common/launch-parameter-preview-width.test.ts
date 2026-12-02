import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

const sources = {
  apex: 'src/components/game/apex/launch/ApexSelectLaunchOptions.vue',
  pubg: 'src/components/game/pubg/PubgSelectLaunchOptions.vue',
};

describe('launch parameter preview width', () => {
  it.each(Object.entries(sources))('%s preview uses all free row width before truncating', (_game, path) => {
    const source = readFileSync(resolve(path), 'utf8');
    const rule = source.match(/\n\.parameter_info \{([\s\S]*?)\}/)?.[1] ?? '';
    expect(rule).toContain('flex: 0 1 auto;');
    expect(rule).toContain('min-width: 0;');
    expect(rule).not.toMatch(/max-width:\s*\d+%/);
  });

  it('marks selected Apex rows without a decorative side bar', () => {
    const source = readFileSync(resolve(sources.apex), 'utf8');
    expect(source).not.toMatch(/v-list-item--active\)::before/);
  });

  it('shows no PUBG validation notice above the option list', () => {
    const source = readFileSync(resolve(sources.pubg), 'utf8');
    expect(source).not.toContain('validationNotice');
  });
});
