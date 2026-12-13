export type ReleaseNoteTone = 'new' | 'tune' | 'fix';
export interface ReleaseNoteLine {
  tag: string;
  tone: ReleaseNoteTone;
  text: string;
}

const TONES: Record<string, ReleaseNoteTone> = {
  上新: 'new', 新增: 'new', 适配: 'new', New: 'new',
  优化: 'tune', 改进: 'tune', Improved: 'tune',
  修复: 'fix', 安全: 'fix', Fixed: 'fix',
};

const TONE_ORDER: Record<ReleaseNoteTone, number> = {new: 0, tune: 1, fix: 2};

/**
 * Lines with the same tag stay together: tone order first (上新 → 优化 → 修复),
 * then tags in first-appearance order, keeping each tag's own line order.
 */
export function groupReleaseNotes(lines: ReleaseNoteLine[]): ReleaseNoteLine[] {
  const firstSeen = new Map<string, number>();
  lines.forEach((line, index) => { if (!firstSeen.has(line.tag)) firstSeen.set(line.tag, index); });
  return lines
    .map((line, index) => ({line, index}))
    .sort((a, b) => TONE_ORDER[a.line.tone] - TONE_ORDER[b.line.tone]
      || firstSeen.get(a.line.tag)! - firstSeen.get(b.line.tag)!
      || a.index - b.index)
    .map(({line}) => line);
}

/**
 * Release notes are plain text, one "- 【tag】text" line per entry. Headings,
 * blank lines and Markdown marks are dropped; untagged lines keep no badge.
 */
export function parseReleaseNotes(notes: string | null | undefined, limit = 12): ReleaseNoteLine[] {
  const lines: ReleaseNoteLine[] = [];
  for (const raw of (notes ?? '').split(/\r?\n|\\n/)) {
    if (/^\s*#/.test(raw) || /^\s*\|/.test(raw)) continue;
    let text = raw
      .replace(/^\s*(?:[·•\-*+]|\d+[.)])\s*/, '')
      .replace(/\*\*|__|`/g, '')
      .replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')
      .trim();
    if (!text) continue;
    let tag = '';
    const match = text.match(/^【([^】]{1,8})】\s*/);
    if (match) {
      tag = match[1];
      text = text.slice(match[0].length);
    }
    if (!text) continue;
    lines.push({tag, tone: TONES[tag] ?? 'tune', text});
    if (lines.length >= limit) break;
  }
  return groupReleaseNotes(lines);
}
