import {existsSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const root = new URL('../../../../../../', import.meta.url);
const panel = readFileSync(new URL('src/components/game/apex/preset/ApexOnlinePresetsPanel.vue', root), 'utf8');

describe('online preset fallback cover', () => {
  it('shows only the Apex logo over a scene, without text or scope icons', () => {
    const fallbacks = panel.match(/<span v-else class="online-preset-cover-fallback[^"]*" aria-hidden="true">[\s\S]*?<\/span>/g) ?? [];
    expect(fallbacks).toHaveLength(2);
    for (const fallback of fallbacks) {
      expect(fallback).toContain('<ApexLegendsIcon class="online-preset-cover-logo"');
      expect(fallback).not.toContain('{{');
      expect(fallback).not.toContain('v-for="scope');
    }
  });

  it('picks a bundled blurred game scene stably from the preset id', () => {
    const scenes = [...panel.matchAll(/import \w+ from '@\/(assets\/images\/apex\/cover_fallback\/[\w.]+\.webp)';/g)];
    expect(scenes.length).toBeGreaterThanOrEqual(3);
    for (const [, path] of scenes) expect(existsSync(new URL(`src/${path}`, root)), path).toBe(true);
    expect(panel).toContain('COVER_SCENES[coverFallbackHue(preset.id) % COVER_SCENES.length]');
    expect(panel).toMatch(/\.online-preset-cover-fallback \{[^}]*var\(--cover-scene\) center \/ cover/);
  });
});

describe('online preset card body', () => {
  it('keeps the description to one ellipsized line', () => {
    const desc = panel.match(/\n\.online-preset-desc \{[^}]*\}/)![0];
    expect(desc).toContain('white-space: nowrap');
    expect(desc).toContain('text-overflow: ellipsis');
    expect(desc).not.toContain('line-clamp');
  });

  it('reveals the card action button on hover or focus and while loading', () => {
    expect(panel).toMatch(/\.online-preset-card \.online-preset-use \{\n {2}visibility: hidden;\n {2}opacity: 0;/);
    expect(panel).toMatch(/\.online-preset-card:hover \.online-preset-use,\n\.online-preset-card:focus-within \.online-preset-use,\n\.online-preset-card \.online-preset-use\.v-btn--loading \{\n {2}visibility: visible;/);
  });
});

describe('online preset author card', () => {
  it('sets its own text colour because the menu overlay does not inherit the page colour', () => {
    const card = panel.match(/\n\.online-preset-author-card \{[^}]*\}/)![0];
    expect(card).toContain('color: rgb(var(--v-theme-on-surface));');
  });
});

describe('online preset detail author', () => {
  it('opens the author card on hover and filters by the author on click', () => {
    const author = panel.match(/<div class="online-preset-detail-author">[\s\S]*?<\/v-menu>/)![0];
    expect(author).toContain('class="online-preset-author is-detail"');
    expect(author).toContain('@click="filter_by_author_from_detail(detail_preset)"');
    expect(author).toContain('class="online-preset-author-card"');
    const handler = panel.match(/function filter_by_author_from_detail[\s\S]*?\n}\n/)![0];
    expect(handler).toMatch(/close_detail\(\);\n {2}filter_by_author\(preset\);/);
  });
});
