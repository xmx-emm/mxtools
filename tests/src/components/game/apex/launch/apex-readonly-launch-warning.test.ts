import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {apexMessages as zhApex} from '@/i18n/locales/zh-CN/apex.ts';
import {apexMessages as enApex} from '@/i18n/locales/en-US/apex.ts';

const read = (path: string) => readFileSync(new URL(`../../../../../../${path}`, import.meta.url), 'utf8');
const warning = read('src/components/game/apex/launch/ApexReadonlyLaunchWarning.vue');
const page = read('src/pages/game/ApexPage.vue');

describe('apex read-only launch warning', () => {
  it('shows only while videoconfig.txt is read-only and refreshes the flag on mount', () => {
    expect(warning).toContain('v-if="apex_store.is_videoconfig_readonly"');
    expect(warning).toContain('apex_store.load_videoconfig_readonly()');
    expect(warning).toContain('icon="mdi-alert-circle"');
  });

  it('offers a quick unlock button inside the hover card', () => {
    expect(warning).toMatch(/<v-menu[\s\S]*?open-on-hover/);
    expect(warning).toMatch(/<v-btn[^>]*@click="unlock"[^>]*>\s*\{\{ t\('apex\.unlockConfig'\) \}\}/);
    expect(warning).toContain('apex_store.set_videoconfig_readonly(false)');
  });

  it('sits left of every Start Apex button group', () => {
    const matches = page.match(/<ApexReadonlyLaunchWarning\/>\s*<v-btn-group density="compact" divided>\s*<ApexStart\/>/g) ?? [];
    expect(matches.length).toBe(3);
  });

  it('defines the warning strings in both locales', () => {
    for (const locale of [zhApex, enApex]) {
      const strings = locale.apex as Record<string, unknown>;
      expect(typeof strings.readonlyLaunchWarningTitle).toBe('string');
      expect(typeof strings.readonlyLaunchWarning).toBe('string');
    }
  });
});
