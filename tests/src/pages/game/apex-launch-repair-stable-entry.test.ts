import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

function source(relativePath: string): string {
  return readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8');
}

const routerSource = source('../../../../src/router.ts');
const apexPageSource = source('../../../../src/pages/game/ApexPage.vue');
const repairPageSource = source('../../../../src/pages/game/ApexLaunchRepairPage.vue');
const catalogSource = source('../../../../src/pages/windows/AppRepairPage.vue');

describe('Apex Launch Repair stable entry', () => {
  it('is reachable from the toolbar, catalog and route without the Beta switch', () => {
    expect(apexPageSource).toMatch(/<div class="apex-toolbar-control-slot">\s*<v-btn[^>]*class="apex-preset-btn apex-repair-preset-btn"[^>]*@click="open_launch_repair"\s*>\s*<span class="apex-heart" aria-hidden="true">/);
    expect(apexPageSource).not.toContain('apex-beta-tool-slot');
    expect(catalogSource).toMatch(
      /target: 'apex-launch',[\s\S]{0,200}descriptionKey: 'appRepair\.catalog\.apexLaunchDescription',\s*\},/,
    );
    expect(routerSource).toMatch(
      /path: '\/repair-apex-launch',\s*component: ApexLaunchRepairPage,\s*meta: \{repairToolTarget: 'apex-launch'\},/,
    );
  });

  it('shows no Beta badge on the toolbar or the repair page', () => {
    expect(apexPageSource).not.toContain('apex-toolbar-beta-badge');
    expect(repairPageSource).not.toContain('mx-beta-badge');
  });
});
