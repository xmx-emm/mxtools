import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../../../${path}`, import.meta.url), 'utf8');
const progress = read('src/components/common/AppUpdateProgress.vue');
const store = read('src/stores/app_update.ts');
const dialog = read('src/components/common/AppUpdateDialog.vue');
const section = read('src/components/settings/AppUpdateSection.vue');
const backend = read('src-tauri/src/app_update.rs');

describe('App update progress stages', () => {
  it('shows download, verify and install as ordered steps', () => {
    expect(progress).toMatch(/phase: 'downloading'[\s\S]*phase: 'verifying'[\s\S]*phase: 'installing'/);
    expect(progress).toContain("t('updates.progressVerifying')");
    expect(progress).toContain("t('updates.progressInstalling')");
    expect(progress).toContain('update.percent.toFixed(0)');
  });

  it('moves the store through a verifying phase reported by the backend', () => {
    expect(store).toContain("'downloading' | 'verifying' | 'installing'");
    expect(store).toContain("listen('app-update-verifying'");
    expect(store).toContain("['checking', 'downloading', 'verifying', 'installing']");
    expect(backend).toContain('"app-update-verifying"');
  });

  it('is rendered by the settings card and the dialog, which stays open while busy', () => {
    expect(section).toContain('<AppUpdateProgress/>');
    expect(dialog).toContain('<AppUpdateProgress');
    expect(dialog).toContain(':persistent="update.busy"');
    expect(dialog).not.toMatch(/async function install\(\) \{[\s\S]*?open\.value = false;[\s\S]*?\n\}/);
  });

  it('starts the update directly without a redundant confirmation hint', () => {
    expect(section).not.toContain('v-model="confirm"');
    expect(section).not.toContain('installHint');
    expect(dialog).not.toContain('dialogHint');
  });
});
