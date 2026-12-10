import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {ONLINE_PRESET_PREVIEW_ITEMS, onlinePresetPreviewPayload} from '@/utils/game/apex_online_preset_preview.ts';
import {snapshotDetails} from '@/utils/game/apex_snapshot_details.ts';
import {apexMessages as zhApex} from '@/i18n/locales/zh-CN/apex.ts';
import {apexMessages as enApex} from '@/i18n/locales/en-US/apex.ts';

const read = (path: string) => readFileSync(new URL(`../../../../../../${path}`, import.meta.url), 'utf8');
const panel = read('src/components/game/apex/preset/ApexOnlinePresetsPanel.vue');
const section = read('src/components/game/apex/preset/ApexSnapshotSection.vue');

describe('online preset detail config', () => {
  it('reads the public detail, which does not count a use', () => {
    const loader = panel.match(/async function load_detail_config[\s\S]*?\n}\n/);
    expect(loader, 'load_detail_config').not.toBeNull();
    expect(loader![0]).toContain('onlinePresetDetail(id)');
    expect(loader![0]).not.toContain('onlinePresetUse');
    expect(loader![0]).toContain('request_id === detail_config_request');
  });

  it('lists changed items per block with read-only sections', () => {
    expect(panel).toMatch(/<ApexSnapshotSection[^>]*?v-for="block in detail_config_blocks"[^>]*?readonly/);
    expect(section).toContain('<input v-if="!readonly"');
  });

  it('preview payload matches each fixture preset scope', () => {
    for (const preset of ONLINE_PRESET_PREVIEW_ITEMS) {
      const snapshot = onlinePresetPreviewPayload(preset.id)!;
      expect(snapshotDetails(snapshot, 'launch').length > 0).toBe(preset.scopes.includes('launchOptions'));
      expect(snapshotDetails(snapshot, 'video').length > 0).toBe(preset.scopes.includes('videoConfig'));
    }
  });

  it('defines the detail config strings in both locales', () => {
    for (const locale of [zhApex, enApex]) {
      const strings = locale.apex.onlinePresets as Record<string, unknown>;
      for (const key of ['detailConfig', 'detailConfigCount', 'detailConfigLoading', 'detailConfigEmpty', 'detailConfigHint']) {
        expect(typeof strings[key], key).toBe('string');
      }
    }
  });
});

describe('online preset card cover meta', () => {
  it('shows a two-digit-year date and icon-only scopes left of it', () => {
    const stats = panel.match(/<span class="online-preset-cover-stats">[\s\S]*?\n {12}<\/span>\n/);
    expect(stats, 'cover stats').not.toBeNull();
    expect(stats![0]).toMatch(/online-preset-cover-scopes[\s\S]*online-preset-cover-date/);
    expect(stats![0]).toContain(':title="scope_label(scope)"');
    expect(stats![0]).toContain('format_short_date(');
    expect(panel).toContain("year: '2-digit'");
  });

  it('lets the cover like count toggle the like without opening the detail', () => {
    const like = panel.match(/<button[^>]*?class="online-preset-cover-stat online-preset-cover-like"[\s\S]*?<\/button>/);
    expect(like, 'cover like button').not.toBeNull();
    expect(like![0]).toContain(`@click.stop="toggle_like('preset', preset)"`);
    expect(like![0]).toContain(':aria-pressed="preset.liked === true"');
    expect(like![0]).toContain(':disabled="is_removed(preset)"');
  });
});

describe('snapshot section expand animation', () => {
  it('animates the details content height and the chevron', () => {
    expect(section).toContain('interpolate-size: allow-keywords');
    expect(section).toMatch(/\.snapshot-section::details-content \{[^}]*block-size: 0;[^}]*transition: block-size/);
    expect(section).toContain('.snapshot-section[open]::details-content { block-size: auto;');
    expect(section).toContain('.section-chevron { transition: transform');
    expect(section).toContain('prefers-reduced-motion: reduce');
  });
});
