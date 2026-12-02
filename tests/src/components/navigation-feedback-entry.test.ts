import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), 'utf8');
const nav = read('src/components/Navigation.vue');
const dialog = read('src/components/settings/FeedbackErrorDialog.vue');
const icons = read('src/icons/mdi-icons.ts');

describe('navigation quick feedback entry', () => {
  it('places the feedback entry above the downloads entry', () => {
    const feedback = nav.indexOf('<FeedbackErrorDialog>');
    const downloads = nav.indexOf('v-model="downloadPopoverOpen"');
    expect(feedback).toBeGreaterThan(-1);
    expect(feedback).toBeLessThan(downloads);
    expect(nav).toContain('prepend-icon="mdi-bug-outline"');
    expect(icons).toContain("'mdi-bug-outline': mdiBugOutline");
  });

  it('lets callers replace the dialog activator while keeping the settings button default', () => {
    expect(dialog).toContain('<slot name="activator" :props="props">');
  });
});
