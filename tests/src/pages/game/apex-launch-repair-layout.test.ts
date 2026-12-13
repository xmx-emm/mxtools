import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const pageSource = readFileSync(
  new URL('../../../../src/pages/game/ApexLaunchRepairPage.vue', import.meta.url),
  'utf8',
);
const templateSource = pageSource.slice(
  pageSource.indexOf('<template>'),
  pageSource.indexOf('<style scoped>'),
);

describe('Apex launch repair window layout', () => {
  it('leads with a progress hero that owns the primary action', () => {
    const hero = templateSource.split('class="apex-launch-repair-hero"')[1]?.split('</section>')[0] ?? '';
    expect(hero).toContain(':model-value="heroProgress"');
    expect(hero).toContain('{{ stageTitle }}');
    expect(hero).toContain("t('apexLaunchRepair.startCheck')");
    expect(hero).toContain("t('apexLaunchRepair.rescan')");
    expect(hero).toContain('@click="repairSelected"');
    expect(hero).toContain('@click="cancelScan"');
    expect(templateSource).toContain('class="apex-launch-repair-track"');
    expect(templateSource).not.toContain('apex-launch-repair-footer');
  });

  it('cancels a scan only after the in-flight check returns', () => {
    const scanBody = pageSource.split('async function scan()')[1]?.split('async function repairSelected')[0] ?? '';
    const afterDiagnose = scanBody.split('await diagnoseApexLaunchRepairCheck')[1] ?? '';
    expect(afterDiagnose).toContain('if (cancelRequested.value)');
    expect(afterDiagnose).toContain('finishCancelledScan(hadReport)');
    const finish = pageSource.split('function finishCancelledScan')[1]?.split('\n}\n')[0] ?? '';
    expect(finish).toMatch(/if \(hadReport\) \{\s*phase\.value = 'ready';/);
    expect(finish).toContain('clearReport()');
  });

  it('opens power repairs from their own entry with a separate selection', () => {
    expect(pageSource).toContain('action.recommended && !isApexLaunchRepairPowerAction(action.id)');
    const batchActions = pageSource.split('function batchActions')[1]?.split('\n}\n')[0] ?? '';
    expect(batchActions).toContain('!isApexLaunchRepairPowerAction(action.id)');
    const hero = templateSource.split('class="apex-launch-repair-hero"')[1]?.split('</section>')[0] ?? '';
    expect(hero).toContain('@click="powerDialog = true"');
    expect(templateSource).not.toContain('<section v-if="splitResults && powerActions.length"');
    const dialog = templateSource.split('<v-dialog v-model="powerDialog"')[1]?.split('</v-dialog>')[0] ?? '';
    expect(dialog).toContain('v-for="action in powerActions"');
    expect(dialog).toContain('togglePowerAction(action.id, $event)');
    expect(dialog).toContain('@click="repairPower"');
    expect(pageSource).toContain('return runRepair([...powerSelection.value]);');
  });

  it('keeps the window fixed while only the check table scrolls', () => {
    expect(pageSource).toMatch(/\.apex-launch-repair-window__body\s*\{[^}]*overflow: hidden;/s);
    expect(pageSource).toMatch(/\.apex-launch-repair-checks\s*\{[^}]*overflow-y: auto;/s);
    expect(pageSource.match(/overflow-y: auto;/g)).toHaveLength(1);
    expect(pageSource).toMatch(
      /\.apex-launch-repair-check,\s*\.apex-launch-repair-healthy-toggle\s*\{[^}]*grid-template-columns: var\(--alr-title-col\) minmax\(0, 1fr\) var\(--alr-status-col\);/s,
    );
  });

  it('uses the shared action height and styles every check status', () => {
    expect(pageSource).toMatch(/\.apex-launch-repair-command\.v-btn\s*\{[^}]*--app-control-height-action/s);
    expect(pageSource).toMatch(/\.apex-launch-repair-hero-action\.v-btn\s*\{[^}]*--app-control-height-action/s);
    expect(templateSource).toContain('class="apex-launch-repair-check__status"');

    const dialogSource = pageSource.slice(pageSource.indexOf('<v-dialog'));
    expect(dialogSource.match(/<v-btn/g)).toHaveLength(8);
    expect(dialogSource.match(/class="apex-launch-repair-command"/g)).toHaveLength(8);

    for (const status of ['checking', 'pass', 'info', 'warning', 'error']) {
      expect(pageSource).toContain(`.apex-launch-repair-check__status--${status}`);
    }
  });
});
