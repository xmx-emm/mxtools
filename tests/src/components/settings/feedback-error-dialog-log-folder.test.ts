import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const dialog = readFileSync(new URL('../../../../src/components/settings/FeedbackErrorDialog.vue', import.meta.url), 'utf8');

describe('feedback dialog log folder', () => {
  it('does not open the log folder when creating the issue', () => {
    const create = dialog.match(/async function openGitHubIssue[\s\S]*?\r?\n}\r?\n/);
    expect(create, 'openGitHubIssue').not.toBeNull();
    expect(create![0]).not.toContain('openPath');
    expect(create![0]).not.toContain('getLogFolderPath');
  });

  it('opens the log folder only from its own button', () => {
    expect(dialog).toMatch(/<v-btn[^>]*@click="openLogFolder"[^>]*>\s*\{\{ t\('settings\.openLogFolder'\) \}\}/);
    expect(dialog).toMatch(/async function openLogFolder\(\) \{[\s\S]*?openPath\(await getLogFolderPath\(\)\)/);
  });
});
