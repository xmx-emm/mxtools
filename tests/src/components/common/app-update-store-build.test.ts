import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../../../${path}`, import.meta.url), 'utf8');
const store = read('src/stores/app_update.ts');
const dialog = read('src/components/common/AppUpdateDialog.vue');
const section = read('src/components/settings/AppUpdateSection.vue');
const settings = read('src/views/SettingsView.vue');
const backend = read('src-tauri/src/app_update.rs');
const zh = read('src/i18n/locales/zh-CN/updates.ts');
const en = read('src/i18n/locales/en-US/updates.ts');

describe('Microsoft Store build updates', () => {
  it('checks the signed manifest but never downloads in Store builds', () => {
    expect(backend).toContain('if state != "ready" && state != "store"');
    expect(backend).toMatch(/if state == "store" \{\s*info\.store_ready = store_update_offered\(\)\.await;\s*\} else \{\s*\*PENDING/);
    expect(backend).toContain('GetAppAndOptionalStorePackageUpdatesAsync');
    expect(store).toContain("viaStore: state => state.info?.availability === 'store'");
    expect(store).toContain('if (!this.info?.version || this.busy || this.viaStore) return;');
  });

  it('sends Store users to the Microsoft Store instead of installing', () => {
    expect(store).toContain('void openUrl(MICROSOFT_STORE_MXTOOLS_URL);');
    for (const view of [dialog, section]) {
      expect(view).toContain('update.viaStore');
      expect(view).toContain('@click="update.openStore()"');
      expect(view).toContain("t('updates.openStore')");
      // The GitHub installer would leave a second, unmanaged copy beside the Store app.
      expect(view).toContain('v-if="!update.viaStore"');
    }
    expect(settings).toContain('<AppUpdateSection v-if="isStoreBuild !== null"/>');
  });

  it('explains that Store review can delay the release', () => {
    for (const view of [dialog, section]) {
      expect(view).toMatch(/'updates\.storeReady'[\s\S]*'updates\.storeReview'[\s\S]*'updates\.storeMaybeReview'/);
    }
    for (const locale of [zh, en]) {
      for (const key of ['openStore', 'storeReady', 'storeReview', 'storeMaybeReview']) expect(locale).toContain(`"${key}":`);
    }
    expect(zh).toContain('审核中');
  });
});
