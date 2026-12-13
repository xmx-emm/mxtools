import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const workflow = readFileSync(new URL('../../.github/workflows/publish-signed-release.yml', import.meta.url), 'utf8');

describe('signed release triggers', () => {
  it('publishes from a pushed version tag as well as the manual dispatch', () => {
    expect(workflow).toMatch(/push:\n\s+tags: \['v\[0-9\]\+\.\[0-9\]\+\.\[0-9\]\+'\]/);
    expect(workflow).toContain('workflow_dispatch:');
    expect(workflow).toContain("startsWith(github.ref, 'refs/tags/v')");
    expect(workflow).toContain("github.ref == 'refs/heads/master'");
  });

  it('rejects a tag that does not match the app version or is not on master', () => {
    expect(workflow).toContain('fetch-depth: 0');
    expect(workflow).toContain('if ($env:GITHUB_REF_NAME -ne "v$version")');
    expect(workflow).toContain('git merge-base --is-ancestor $env:GITHUB_SHA origin/master');
    const guard = workflow.indexOf('git merge-base --is-ancestor');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(workflow.indexOf('npm run "build window release"'));
  });

  it('builds the Store MSIX only after publishing and never lets it block the release', () => {
    const publish = workflow.indexOf('./scripts/publish-signed-release.ps1');
    const msix = workflow.indexOf('npm run "build window msix" -- --skip-build');
    expect(msix).toBeGreaterThan(publish);
    expect(workflow.slice(publish, msix)).toContain('continue-on-error: true');
    expect(workflow).toContain('name: microsoft-store-msix');
  });
});
