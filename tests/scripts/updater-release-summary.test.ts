import {mkdtemp, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
// @ts-expect-error release script intentionally remains plain JavaScript
import {releaseNotesFor, releaseSummary} from '../../scripts/updater-manifest.mjs';

describe('Updater release summary', () => {
  it('keeps only the tagged lines of the 本次更新 section', () => {
    const markdown = [
      '# 萌新工具箱 0.1.4', '', '前言。', '',
      '## 本次更新', '', '- 【上新】在线预设', '- 普通说明不进入摘要', '- 【修复】账户切换', '',
      '## 亮点', '', '- 【优化】后面章节不读',
    ].join('\r\n');
    expect(releaseSummary(markdown)).toBe('- 【上新】在线预设\n- 【修复】账户切换');
  });

  it('reads docs/releases/{version}.md and tolerates a missing file', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'mx-notes-'));
    await mkdir(path.join(root, 'docs/releases'), {recursive: true});
    await writeFile(path.join(root, 'docs/releases/9.9.9.md'), '## 本次更新\n- 【优化】更快\n');
    expect(await releaseNotesFor(root, '9.9.9')).toBe('- 【优化】更快');
    expect(await releaseNotesFor(root, '1.0.0')).toBe('');
  });

  it('summarizes the current release draft', async () => {
    const summary = await releaseNotesFor(path.resolve(import.meta.dirname, '../..'), '0.1.4');
    expect(summary.split('\n').length).toBeGreaterThanOrEqual(3);
    const lines: string[] = summary.split('\n');
    expect(lines.every(line => /^- 【[^】]+】\S/.test(line))).toBe(true);
    // Same tags must be consecutive in the source, not only after client-side grouping.
    const tags = lines.map(line => line.match(/【([^】]+)】/)![1]);
    const blocks = tags.filter((tag, index) => tag !== tags[index - 1]);
    expect(new Set(blocks).size).toBe(blocks.length);
  });
});
