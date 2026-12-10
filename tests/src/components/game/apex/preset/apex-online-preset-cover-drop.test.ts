import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {apexMessages as zhApex} from '@/i18n/locales/zh-CN/apex.ts';

const read = (path: string) => readFileSync(new URL(`../../../../../../${path}`, import.meta.url), 'utf8');
const panel = read('src/components/game/apex/preset/ApexOnlinePresetsPanel.vue');
const windows = read('src/utils/windows.ts');

describe('online preset cover drop', () => {
  it('accepts a dropped image on both the publish and edit cover boxes', () => {
    for (const target of ['publish', 'edit']) {
      expect(panel).toContain(`@dragover="on_cover_dragover('${target}', $event)"`);
      expect(panel).toContain(`@drop="on_cover_drop('${target}', $event)"`);
      expect(panel).toContain(`:class="{'is-dragover': cover_drag_target === '${target}'}"`);
    }
  });

  it('shares one resize path for picked and dropped files and only takes images', () => {
    expect(panel).toContain('if (file) await apply_cover_file(cover_target, file);');
    const drop = panel.match(/async function on_cover_drop[\s\S]*?\n}\n/)![0];
    expect(drop).toContain("item.type.startsWith('image/')");
    expect(drop).toContain('await apply_cover_file(target, file);');
  });

  it('turns off native drag-drop for the presets window so the page receives drops', () => {
    const open = windows.match(/await openWebWindow\('apex-online-presets', \{[\s\S]*?\}\);/)![0];
    expect(open).toContain('dragDropEnabled: false');
  });

  it('mentions dropping in the cover hint', () => {
    expect(zhApex.apex.onlinePresets.coverHint).toContain('拖入');
  });
});
