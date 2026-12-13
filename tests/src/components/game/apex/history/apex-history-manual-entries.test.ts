import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {apexMessages as zhApex} from '@/i18n/locales/zh-CN/apex.ts';
import {apexMessages as enApex} from '@/i18n/locales/en-US/apex.ts';

const source = readFileSync(
  fileURLToPath(new URL('../../../../../../src/components/game/apex/history/ApexConfigHistoryDialog.vue', import.meta.url)),
  'utf8',
);
const commands = readFileSync(
  fileURLToPath(new URL('../../../../../../src/ipc/commands.ts', import.meta.url)),
  'utf8',
);

describe('Apex history manual entries and names', () => {
  it('offers an add action and a labelled rename action per row', () => {
    expect(source).toMatch(/class="history-add-action"[\s\S]*?@click="openAdd"/);
    const rename = source.match(/<v-btn[\s\S]*?icon="mdi-pencil-outline"[\s\S]*?\/>/)?.[0];
    expect(rename).toContain(':aria-label="t(\'apex.history.rename\')"');
    expect(rename).toContain('@click="openRename(entry)"');
  });

  it('shows the alias as the row title and keeps the source as context', () => {
    expect(source).toContain('return entry.alias || t(apexHistorySourceKey(entry.source));');
    expect(source).toMatch(/v-if="entry\.alias">\{\{ t\(apexHistorySourceKey\(entry\.source\)\) \}\}/);
  });

  it('calls the native snapshot and rename commands', () => {
    expect(commands).toContain("ipcInvoke<ApexConfigHistoryEntry>('create_apex_config_snapshot', args)");
    expect(commands).toContain("ipcInvoke<ApexConfigHistoryEntry>('rename_apex_config_history', args)");
  });

  it('localizes the manual source and new error keys in both locales', () => {
    for (const locale of [zhApex, enApex] as const) {
      const history = locale.apex.history as unknown as Record<string, unknown> & {
        sources: Record<string, string>;
        errors: Record<string, string>;
      };
      expect(history.sources.manual).toBeTruthy();
      for (const key of ['add', 'addTitle', 'rename', 'renameTitle', 'aliasLabel', 'snapshotSuccess', 'restoreManualConfirm']) {
        expect(history[key], key).toBeTruthy();
      }
      for (const key of ['invalidAlias', 'emptySnapshot', 'pinnedLimit']) {
        expect(history.errors[key], key).toBeTruthy();
      }
    }
  });
});
