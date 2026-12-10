/**
 * 轻量 Markdown 渲染：先整体转义，再只生成白名单标签，不接受任何原始 HTML。
 * 链接仅保留 http(s)，以 data-href 交给调用方用系统浏览器打开。
 */

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ESCAPES[char]!);
}

function safeUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** 行内语法：代码、链接、粗体、斜体、删除线。输入为未转义原文。 */
function renderInline(text: string): string {
  // 占位符使用私用区字符，转义与强调规则都不会改动它们。
  const codes: string[] = [];
  // 先抽出行内代码，避免其中的符号被当成强调语法。
  let source = text.replace(/`([^`\n]+)`/g, (_, code: string) => {
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\uE000${codes.length - 1}\uE000`;
  });
  const links: string[] = [];
  source = source.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label: string, href: string) => {
    const url = safeUrl(href);
    if (!url) return match;
    links.push(
      `<a href="${escapeHtml(url)}" data-href="${escapeHtml(url)}" title="${escapeHtml(url)}">${renderEmphasis(escapeHtml(label))}</a>`,
    );
    return `\uE001${links.length - 1}\uE001`;
  });
  let html = renderEmphasis(escapeHtml(source));
  html = html.replace(/\uE001(\d+)\uE001/g, (_, index: string) => links[Number(index)] ?? '');
  return html.replace(/\uE000(\d+)\uE000/g, (_, index: string) => codes[Number(index)] ?? '');
}

function renderEmphasis(html: string): string {
  return html
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)([\s\S]*?\S)__/g, '<strong>$1</strong>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
    .replace(/(^|[^*\w])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1<em>$2</em>');
}

const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const ORDERED = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE = /^\s*>\s?(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const FENCE = /^\s*```/;

/** 把 Markdown 渲染为安全的 HTML 片段。 */
export function renderMarkdownLite(source: string | null | undefined): string {
  const lines = (source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    out.push(`<p>${paragraph.map(renderInline).join('<br>')}</p>`);
    paragraph = [];
  };

  for (let index = 0; index < lines.length;) {
    const line = lines[index]!;
    if (FENCE.test(line)) {
      flushParagraph();
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !FENCE.test(lines[index]!)) {
        body.push(lines[index]!);
        index += 1;
      }
      index += 1;
      out.push(`<pre><code>${escapeHtml(body.join('\n'))}</code></pre>`);
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      index += 1;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      const level = heading[1]!.length + 2; // # -> h3，避免与页面标题层级冲突
      out.push(`<h${level}>${renderInline(heading[2]!)}</h${level}>`);
      index += 1;
      continue;
    }
    if (RULE.test(line)) {
      flushParagraph();
      out.push('<hr>');
      index += 1;
      continue;
    }
    if (QUOTE.test(line)) {
      flushParagraph();
      const body: string[] = [];
      while (index < lines.length && QUOTE.test(lines[index]!)) {
        body.push(QUOTE.exec(lines[index]!)![1]!);
        index += 1;
      }
      out.push(`<blockquote>${renderMarkdownLite(body.join('\n'))}</blockquote>`);
      continue;
    }
    const list = BULLET.test(line) ? BULLET : ORDERED.test(line) ? ORDERED : null;
    if (list) {
      flushParagraph();
      const items: string[] = [];
      while (index < lines.length && list.test(lines[index]!)) {
        items.push(`<li>${renderInline(list.exec(lines[index]!)![1]!)}</li>`);
        index += 1;
      }
      const tag = list === BULLET ? 'ul' : 'ol';
      out.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }
    paragraph.push(line);
    index += 1;
  }
  flushParagraph();
  return out.join('');
}

/** 去掉 Markdown 标记，得到卡片摘要用的纯文本。 */
export function markdownToPlainText(source: string | null | undefined): string {
  return (source ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\s*```.*$/gm, '')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/^\s*([-*_])(\s*\1){2,}\s*$/gm, '')
    .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1')
    .replace(/(\*\*|__|~~|`)/g, '')
    .replace(/(^|[^\w])[*_](?=\S)([^*_\n]*?\S)[*_](?!\w)/g, '$1$2')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
}
