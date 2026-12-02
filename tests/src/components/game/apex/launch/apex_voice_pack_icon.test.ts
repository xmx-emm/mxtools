import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const source = readFileSync('src/components/game/apex/launch/ApexSelectLaunchOptions.vue', 'utf8');
const icons = readFileSync('src/icons/mdi-icons.ts', 'utf8');

describe('voice pack status icon', () => {
  it('switches icon with the download state', () => {
    expect(source).toContain(':icon="voice_pack_icon.icon"');
    for (const icon of ['mdi-download', 'mdi-check-circle', 'mdi-information-outline']) {
      expect(source).toContain(`'${icon}'`);
      expect(icons).toContain(`'${icon}'`);
    }
    expect(source).not.toContain('mdi-information-variant');
  });
});
