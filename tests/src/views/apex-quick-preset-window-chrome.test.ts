import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('Apex quick preset window chrome', () => {
  it('hides the minimize button and requests rounded corners', () => {
    const view = read('src/views/ApexQuickPresetWindowView.vue');
    expect(view).toContain(':minimizable="false"');
    expect(view).toContain('applyWindowRoundedCorners()');
  });

  it('creates the native window without minimize support', () => {
    const windows = read('src/utils/windows.ts');
    const block = windows.slice(windows.indexOf('async function openApexQuickPresetWindow'));
    expect(block.slice(0, block.indexOf('emitApexQuickPresetAccount'))).toContain('minimizable: false');
  });

  it('keeps the minimize button optional in the shared title bar', () => {
    const bar = read('src/components/AppTopBar.vue');
    expect(bar).toContain('minimizable: true');
    expect(bar).toContain('v-if="props.minimizable"');
  });

  it('registers the rounded-corner command natively', () => {
    expect(read('src-tauri/src/lib.rs')).toContain('window_apply_rounded_corners,');
    expect(read('src/ipc/commands.ts')).toContain("'window_apply_rounded_corners'");
  });
});
