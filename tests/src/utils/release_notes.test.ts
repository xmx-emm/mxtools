import {describe, expect, it} from 'vitest';
import {parseReleaseNotes} from '@/utils/release_notes.ts';

describe('parseReleaseNotes', () => {
  it('splits tagged lines into tag, tone and text', () => {
    expect(parseReleaseNotes('- 【上新】在线预设\n- 【修复】账户切换\n- 【优化】更小')).toEqual([
      {tag: '上新', tone: 'new', text: '在线预设'},
      {tag: '优化', tone: 'tune', text: '更小'},
      {tag: '修复', tone: 'fix', text: '账户切换'},
    ]);
  });

  it('keeps lines with the same tag together in 上新 → 优化 → 修复 order', () => {
    const tags = parseReleaseNotes('- 【修复】a\n- 【上新】b\n- 【优化】c\n- 【修复】d\n- 【上新】e\n- 【优化】f')
      .map(line => line.tag + line.text);
    expect(tags).toEqual(['上新b', '上新e', '优化c', '优化f', '修复a', '修复d']);
  });

  it('drops headings, tables and Markdown marks and keeps untagged lines', () => {
    expect(parseReleaseNotes('## 本次更新\n\n| a | b |\n- **加粗** 和 `代码` [链接](https://x.y)')).toEqual([
      {tag: '', tone: 'tune', text: '加粗 和 代码 链接'},
    ]);
  });

  it('handles empty notes, literal \\n separators and a line limit', () => {
    expect(parseReleaseNotes(null)).toEqual([]);
    expect(parseReleaseNotes('- a\\n- b')).toHaveLength(2);
    expect(parseReleaseNotes('a\nb\nc', 2)).toHaveLength(2);
  });
});
