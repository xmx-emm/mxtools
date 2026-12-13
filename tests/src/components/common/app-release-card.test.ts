import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const card = readFileSync(new URL('../../../../src/components/common/AppReleaseCard.vue', import.meta.url), 'utf8');
const section = readFileSync(new URL('../../../../src/components/settings/AppUpdateSection.vue', import.meta.url), 'utf8');

describe('AppReleaseCard contract', () => {
  it('shows a large version, date and the tagged what-is-new list', () => {
    expect(card).toContain("t('updates.productName')");
    expect(card).toContain("t('updates.released', {date})");
    expect(card).toContain("t('updates.notesTitle')");
    expect(card).toContain('parseReleaseNotes(props.notes)');
    expect(card).toContain('release-tag--${line.tone}');
  });

  it('stages the version inside tilted comet orbits with twinkling stars', () => {
    for (const part of ['release-orbits', 'release-comet--a', 'release-comet--b', 'release-star', 'release-glow']) expect(card).toContain(part);
    expect(card).not.toContain('releaseEffect');
    expect(card).toContain('@pointermove="track" @pointerleave="untrack"');
    expect(card).toContain('<path :d="SPARKLE"/>');
    expect(card).toContain('class="release-digit"');
    expect(card).toContain("t('updates.ready')");
    expect(card).toMatch(/v-if="showUpgrade"[\s\S]*?plain\(currentVersion!\)[\s\S]*?plain\(version\)/);
    expect(card).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('draws no effect that radiates out from the centre', () => {
    expect(card).not.toMatch(/repeating-conic-gradient|release-confetti|release-ring|release-rays/);
  });

  it('keeps long notes in an adaptive scroll region', () => {
    expect(card).toContain('class="release-notes" tabindex="0"');
    expect(card).toContain('max-height: min(42vh, 320px)');
    expect(card).toContain('scrollbar-gutter: stable');
  });

  it('is shared by the settings update section', () => {
    expect(section).toContain('<AppReleaseCard');
    expect(section).toContain(':date="update.info.date"');
  });
});
