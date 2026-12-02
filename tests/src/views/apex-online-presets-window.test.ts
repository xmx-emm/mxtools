import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import permissions from '../../../src-tauri/capabilities/permissions.json';

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const view = read('src/views/ApexOnlinePresetsWindowView.vue');
const router = read('src/router.ts');
const windows = read('src/utils/windows.ts');
const apexPage = read('src/pages/game/ApexPage.vue');

describe('Apex online presets window', () => {
  it('opens as its own decorated-free window instead of a dialog on the Apex page', () => {
    expect(permissions.windows).toContain('apex-online-presets-window');
    expect(windows).toContain("await openWebWindow('apex-online-presets', {");
    expect(windows).toContain('await emitApexOnlinePresetsAccount(accountKey)');
    expect(apexPage).toContain('openApexOnlinePresetsWindow(apex_store.launcher_selection_key)');
    expect(apexPage).not.toContain('ApexOnlinePresetsDialog');
  });

  it('routes the window path and keeps it out of the main window restore list', () => {
    expect(router).toContain("{ path: '/apex-online-presets', component: ApexOnlinePresetsWindowView }");
    expect(router).toMatch(/RESTORE_LAST_ROUTE_EXCLUDED_PATHS[\s\S]*?'\/apex-online-presets'/);
    expect(router).toMatch(/toPathOnly === '\/apex-online-presets'[\s\S]{0,200}openApexOnlinePresetsWindow\(\)/);
  });

  it('hosts the panel with its own login dialog because HomeView is not mounted there', () => {
    expect(view).toContain('<ApexOnlinePresetsPanel v-if="ready"/>');
    expect(view).toContain('<OnlineLoginDialog/>');
    expect(view).toContain('listenApexOnlinePresetsAccount');
  });
});
