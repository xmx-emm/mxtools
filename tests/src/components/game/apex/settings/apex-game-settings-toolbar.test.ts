import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

const source = readFileSync(resolve('src/components/game/apex/settings/ApexGameSettings.vue'), 'utf8');

describe('Apex game settings toolbar', () => {
  it('puts the search field before the section switcher', () => {
    const toolbar = source.indexOf('<div class="settings-toolbar">');
    const search = source.indexOf('class="mx-search-field settings-search"', toolbar);
    const sections = source.indexOf('<div class="settings-sections-shell">', toolbar);
    expect(toolbar).toBeGreaterThan(-1);
    expect(search).toBeGreaterThan(toolbar);
    expect(search).toBeLessThan(sections);
  });
});
