import {describe, expect, it} from 'vitest';
import {markdownToPlainText, renderMarkdownLite} from '@/utils/markdown_lite.ts';

describe('renderMarkdownLite', () => {
  it('escapes raw HTML before applying markdown', () => {
    const html = renderMarkdownLite('<img src=x onerror=alert(1)> **b**');
    expect(html).toBe('<p>&lt;img src=x onerror=alert(1)&gt; <strong>b</strong></p>');
  });

  it('renders headings one level down, lists, quotes, rules and fences', () => {
    expect(renderMarkdownLite('# T')).toBe('<h3>T</h3>');
    expect(renderMarkdownLite('- a\n- b')).toBe('<ul><li>a</li><li>b</li></ul>');
    expect(renderMarkdownLite('1. a\n2. b')).toBe('<ol><li>a</li><li>b</li></ol>');
    expect(renderMarkdownLite('> q')).toBe('<blockquote><p>q</p></blockquote>');
    expect(renderMarkdownLite('---')).toBe('<hr>');
    expect(renderMarkdownLite('```\n<b>*x*</b>\n```')).toBe('<pre><code>&lt;b&gt;*x*&lt;/b&gt;</code></pre>');
  });

  it('keeps inline code literal and joins paragraph lines with <br>', () => {
    expect(renderMarkdownLite('`**x**` and *y*\nnext')).toBe('<p><code>**x**</code> and <em>y</em><br>next</p>');
    expect(renderMarkdownLite('~~gone~~')).toBe('<p><del>gone</del></p>');
  });

  it('only links http(s) urls', () => {
    expect(renderMarkdownLite('[a](https://e.com/x)')).toContain('<a href="https://e.com/x" data-href="https://e.com/x"');
    expect(renderMarkdownLite('[a](javascript:alert(1))')).not.toContain('<a');
  });

  it('returns an empty string for empty input', () => {
    expect(renderMarkdownLite('')).toBe('');
    expect(renderMarkdownLite(null)).toBe('');
  });
});

describe('markdownToPlainText', () => {
  it('strips markdown syntax and collapses whitespace', () => {
    expect(markdownToPlainText('## Title\n- **bold** item\n> [link](https://e.com)\n\n`code` _em_'))
      .toBe('Title bold item link code em');
  });
});
