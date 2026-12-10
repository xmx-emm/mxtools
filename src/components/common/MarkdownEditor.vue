<script setup lang="ts">
import {computed, nextTick, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {renderMarkdownLite} from '@/utils/markdown_lite.ts';

/**
 * Markdown 文本编辑器：格式工具栏、编辑/预览切换，以及铺满窗口的分栏编辑。
 * 内容仍以 Markdown 纯文本保存，预览与展示共用 renderMarkdownLite。
 */
const props = withDefaults(defineProps<{
  modelValue: string;
  label?: string;
  placeholder?: string;
  maxlength?: number;
  disabled?: boolean;
  rows?: number;
}>(), {
  label: '',
  placeholder: '',
  maxlength: undefined,
  disabled: false,
  rows: 5,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const {t} = useI18n();
const mode = ref<'write' | 'preview'>('write');
const maximized = ref(false);
const inline_input = ref<HTMLTextAreaElement | null>(null);
const full_input = ref<HTMLTextAreaElement | null>(null);

const preview_html = computed(() => renderMarkdownLite(props.modelValue));
const length = computed(() => props.modelValue.length);

type WrapKind = 'bold' | 'italic' | 'strike' | 'code';
type LineKind = 'heading' | 'bullet' | 'ordered' | 'quote';

const tools: {kind: WrapKind | LineKind | 'link'; icon: string; label: string; shortcut?: string}[] = [
  {kind: 'heading', icon: 'mdi-format-header-pound', label: 'markdownEditor.heading'},
  {kind: 'bold', icon: 'mdi-format-bold', label: 'markdownEditor.bold', shortcut: 'Ctrl+B'},
  {kind: 'italic', icon: 'mdi-format-italic', label: 'markdownEditor.italic', shortcut: 'Ctrl+I'},
  {kind: 'strike', icon: 'mdi-format-strikethrough', label: 'markdownEditor.strike'},
  {kind: 'bullet', icon: 'mdi-format-list-bulleted', label: 'markdownEditor.bullet'},
  {kind: 'ordered', icon: 'mdi-format-list-numbered', label: 'markdownEditor.ordered'},
  {kind: 'quote', icon: 'mdi-format-quote-close', label: 'markdownEditor.quote'},
  {kind: 'code', icon: 'mdi-code-tags', label: 'markdownEditor.code'},
  {kind: 'link', icon: 'mdi-link-variant', label: 'markdownEditor.link', shortcut: 'Ctrl+K'},
];

const WRAPS: Record<WrapKind, string> = {bold: '**', italic: '*', strike: '~~', code: '`'};

function tool_title(tool: (typeof tools)[number]): string {
  return tool.shortcut ? `${t(tool.label)} (${tool.shortcut})` : t(tool.label);
}

function active_input(): HTMLTextAreaElement | null {
  return maximized.value ? full_input.value : inline_input.value;
}

function commit(next: string, start: number, end: number) {
  const limited = props.maxlength ? next.slice(0, props.maxlength) : next;
  emit('update:modelValue', limited);
  void nextTick(() => {
    const input = active_input();
    if (!input) return;
    input.focus();
    input.setSelectionRange(Math.min(start, limited.length), Math.min(end, limited.length));
  });
}

function apply(kind: (typeof tools)[number]['kind']) {
  if (props.disabled) return;
  if (!maximized.value) mode.value = 'write';
  const input = active_input();
  const value = props.modelValue;
  const start = input?.selectionStart ?? value.length;
  const end = input?.selectionEnd ?? value.length;
  const selected = value.slice(start, end);

  if (kind === 'link') {
    const text = selected || t('markdownEditor.linkText');
    const url = 'https://';
    const inserted = `[${text}](${url})`;
    const url_start = start + text.length + 3;
    commit(value.slice(0, start) + inserted + value.slice(end), url_start, url_start + url.length);
    return;
  }

  if (kind === 'code' && selected.includes('\n')) {
    const inserted = `\n\`\`\`\n${selected}\n\`\`\`\n`;
    commit(value.slice(0, start) + inserted + value.slice(end), start + 5, start + 5 + selected.length);
    return;
  }

  if (kind in WRAPS) {
    const mark = WRAPS[kind as WrapKind];
    const before = value.slice(start - mark.length, start);
    const after = value.slice(end, end + mark.length);
    // 已被同一标记包住时再次点击即取消。
    if (selected && before === mark && after === mark) {
      commit(value.slice(0, start - mark.length) + selected + value.slice(end + mark.length), start - mark.length, end - mark.length);
      return;
    }
    const text = selected || t('markdownEditor.sampleText');
    commit(
      value.slice(0, start) + mark + text + mark + value.slice(end),
      start + mark.length,
      start + mark.length + text.length,
    );
    return;
  }

  // 行级格式：作用于选区覆盖的每一行；全部已带前缀时移除。
  const line_start = value.lastIndexOf('\n', start - 1) + 1;
  const next_break = value.indexOf('\n', end);
  const line_end = next_break === -1 ? value.length : next_break;
  const lines = value.slice(line_start, line_end).split('\n');
  const pattern = {
    heading: /^#{1,3}\s+/,
    bullet: /^[-*+]\s+/,
    ordered: /^\d+[.)]\s+/,
    quote: /^>\s?/,
  }[kind as LineKind];
  const all_prefixed = lines.every(line => pattern.test(line));
  const next_lines = lines.map((line, index) => {
    if (all_prefixed) return line.replace(pattern, '');
    const bare = line.replace(pattern, '');
    if (kind === 'heading') return `## ${bare}`;
    if (kind === 'bullet') return `- ${bare}`;
    if (kind === 'ordered') return `${index + 1}. ${bare}`;
    return `> ${bare}`;
  });
  const block = next_lines.join('\n');
  commit(value.slice(0, line_start) + block + value.slice(line_end), line_start, line_start + block.length);
}

function on_input(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
}

function on_keydown(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
  const key = event.key.toLowerCase();
  const kind = key === 'b' ? 'bold' : key === 'i' ? 'italic' : key === 'k' ? 'link' : null;
  if (!kind) return;
  event.preventDefault();
  apply(kind);
}

/** 预览中的链接不在 WebView 内跳转。 */
function on_preview_click(event: MouseEvent) {
  if ((event.target as HTMLElement | null)?.closest('a')) event.preventDefault();
}

function open_full() {
  maximized.value = true;
  void nextTick(() => full_input.value?.focus());
}
</script>

<template>
  <div class="md-editor" :class="{'is-disabled': disabled}">
    <div class="md-editor-head">
      <span class="md-editor-label">{{ label }}</span>
      <v-btn-toggle
        v-model="mode"
        class="game-page-segmented-toggle"
        density="compact"
        mandatory
        color="primary"
        variant="text"
        border
        divided
      >
        <v-btn size="small" value="write">{{ t('markdownEditor.write') }}</v-btn>
        <v-btn size="small" value="preview">{{ t('markdownEditor.preview') }}</v-btn>
      </v-btn-toggle>
    </div>

    <div class="md-editor-box">
      <div class="md-editor-toolbar" role="toolbar" :aria-label="t('markdownEditor.toolbar')">
        <button
          v-for="tool in tools"
          :key="tool.kind"
          type="button"
          class="md-editor-tool"
          :title="tool_title(tool)"
          :aria-label="t(tool.label)"
          :disabled="disabled || mode === 'preview'"
          @mousedown.prevent
          @click="apply(tool.kind)"
        >
          <v-icon :icon="tool.icon" size="16"/>
        </button>
        <span class="md-editor-toolbar-spacer"/>
        <button
          type="button"
          class="md-editor-tool"
          :title="t('markdownEditor.maximize')"
          :aria-label="t('markdownEditor.maximize')"
          :disabled="disabled"
          @click="open_full"
        >
          <v-icon icon="mdi-fullscreen" size="18"/>
        </button>
      </div>
      <textarea
        v-show="mode === 'write'"
        ref="inline_input"
        class="md-editor-input"
        :value="modelValue"
        :rows="rows"
        :maxlength="maxlength"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-label="label || undefined"
        @input="on_input"
        @keydown="on_keydown"
      />
      <!-- eslint-disable-next-line vue/no-v-html -- renderMarkdownLite 先整体转义，只输出白名单标签 -->
      <div
        v-if="mode === 'preview'"
        class="md-editor-preview md-markdown"
        :style="{minHeight: `${rows * 1.6 + 1}em`}"
        @click="on_preview_click"
        v-html="preview_html || `<p class='md-editor-empty'>${t('markdownEditor.empty')}</p>`"
      />
    </div>
    <div class="md-editor-foot">
      <span>{{ t('markdownEditor.hint') }}</span>
      <span v-if="maxlength" class="md-editor-count">{{ length }} / {{ maxlength }}</span>
    </div>

    <v-dialog v-model="maximized" fullscreen transition="fade-transition">
      <div class="md-editor-full">
        <header class="md-editor-full-head">
          <strong>{{ label || t('markdownEditor.write') }}</strong>
          <div class="md-editor-toolbar is-full" role="toolbar" :aria-label="t('markdownEditor.toolbar')">
            <button
              v-for="tool in tools"
              :key="tool.kind"
              type="button"
              class="md-editor-tool"
              :title="tool_title(tool)"
              :aria-label="t(tool.label)"
              :disabled="disabled"
              @mousedown.prevent
              @click="apply(tool.kind)"
            >
              <v-icon :icon="tool.icon" size="18"/>
            </button>
          </div>
          <span v-if="maxlength" class="md-editor-count">{{ length }} / {{ maxlength }}</span>
          <v-btn
            variant="tonal"
            color="primary"
            prepend-icon="mdi-fullscreen-exit"
            class="md-editor-full-done"
            @click="maximized = false"
          >
            {{ t('markdownEditor.done') }}
          </v-btn>
        </header>
        <div class="md-editor-full-body">
          <textarea
            ref="full_input"
            class="md-editor-input is-full"
            :value="modelValue"
            :maxlength="maxlength"
            :placeholder="placeholder"
            :disabled="disabled"
            :aria-label="label || undefined"
            @input="on_input"
            @keydown="on_keydown"
          />
          <!-- eslint-disable-next-line vue/no-v-html -- renderMarkdownLite 先整体转义，只输出白名单标签 -->
          <div
            class="md-editor-preview md-markdown is-full"
            @click="on_preview_click"
            v-html="preview_html || `<p class='md-editor-empty'>${t('markdownEditor.empty')}</p>`"
          />
        </div>
      </div>
    </v-dialog>
  </div>
</template>

<style scoped>
.md-editor {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.md-editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.md-editor-label {
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-size: 12px;
}

.md-editor-box {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: var(--app-radius-sm);
  transition: border-color var(--app-transition);
}

.md-editor-box:focus-within {
  border-color: rgb(var(--v-theme-primary));
}

.md-editor.is-disabled .md-editor-box {
  opacity: 0.6;
}

.md-editor-toolbar {
  display: flex;
  align-items: center;
  gap: 1px;
  padding: 3px 4px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-layer-muted);
}

.md-editor-toolbar.is-full {
  flex: 1 1 auto;
  border-bottom: 0;
  background: none;
}

.md-editor-toolbar-spacer {
  flex: 1 1 auto;
}

.md-editor-tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--app-control-height-input);
  height: var(--app-control-height-input);
  padding: 0;
  border: 0;
  border-radius: var(--app-radius-sm);
  color: rgba(var(--v-theme-on-surface), 0.68);
  background: none;
  cursor: pointer;
  transition: color var(--app-transition), background-color var(--app-transition);
}

.md-editor-tool:hover:not(:disabled) {
  color: rgb(var(--v-theme-on-surface));
  background: var(--app-hover);
}

.md-editor-tool:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.55);
  outline-offset: -1px;
}

.md-editor-tool:disabled {
  cursor: default;
  opacity: 0.4;
}

.md-editor-input {
  display: block;
  width: 100%;
  min-height: 0;
  padding: 8px 10px;
  border: 0;
  outline: none;
  color: rgb(var(--v-theme-on-surface));
  background: transparent;
  font: inherit;
  font-size: 13px;
  line-height: 1.6;
  resize: vertical;
}

.md-editor-input::placeholder {
  color: rgba(var(--v-theme-on-surface), 0.4);
}

.md-editor-preview {
  padding: 8px 10px;
  overflow: auto;
}

.md-editor-foot {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-size: 11px;
}

.md-editor-count {
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
}

.md-editor-full {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: rgb(var(--v-theme-surface));
}

.md-editor-full-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--app-border);
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 12px;
}

.md-editor-full-head strong {
  color: rgb(var(--v-theme-on-surface));
  font-size: 14px;
}

.md-editor-full-done.v-btn {
  height: var(--app-control-height-action) !important;
  letter-spacing: 0;
  text-transform: none;
}

.md-editor-full-body {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: 0;
}

.md-editor-input.is-full {
  height: 100%;
  padding: 16px 20px;
  font-size: 14px;
  resize: none;
}

.md-editor-preview.is-full {
  padding: 16px 20px;
  border-left: 1px solid var(--app-border);
  background: var(--app-layer-muted);
}

@media (max-width: 720px) {
  .md-editor-full-body {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
  }

  .md-editor-preview.is-full {
    border-top: 1px solid var(--app-border);
    border-left: 0;
  }
}
</style>
