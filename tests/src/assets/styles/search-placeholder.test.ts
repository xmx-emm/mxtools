import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

const css = readFileSync(resolve('src/assets/styles/search.css'), 'utf8');

describe('search field placeholder', () => {
  it('targets the Vuetify input itself and stays faint', () => {
    expect(css).toContain('--mx-search-placeholder: rgba(var(--v-theme-on-surface), 0.38);');
    expect(css).toMatch(/\.mx-search-field input\.v-field__input::placeholder,[\s\S]*?color: var\(--mx-search-placeholder\);[\s\S]*?font-weight: 400;/);
  });
});
