import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const panel = readFileSync(new URL('../../../../../../src/components/game/apex/preset/ApexOnlinePresetsPanel.vue', import.meta.url), 'utf8');
const apexPage = readFileSync(
  new URL('../../../../../../src/pages/game/ApexPage.vue', import.meta.url),
  'utf8',
);
const registry = readFileSync(
  new URL('../../../../../../src/icons/mdi-icons.ts', import.meta.url),
  'utf8',
);

describe('apex online presets contract', () => {
  it('exposes the toolbar entry without the beta gate or badge', () => {
    const entry = apexPage.match(/<div class="apex-toolbar-control-slot">\s*<v-btn[^>]*?class="apex-preset-btn apex-cloud-preset-btn"[\s\S]*?icon="mdi-cloud-outline"[\s\S]*?<\/v-btn>/);
    expect(entry, 'online presets toolbar entry').not.toBeNull();
    expect(entry![0]).not.toContain('betaFeaturesEnabled');
    expect(entry![0]).not.toContain('mx-beta-badge');
    expect(entry![0]).toContain('@click="open_online_presets"');
    expect(apexPage).not.toContain('ApexOnlinePresetsDialog');
  });

  it('distinguishes an empty search from an empty catalog', () => {
    expect(panel).toContain("t('apex.onlinePresets.emptySearch')");
    expect(panel).toContain("t('apex.onlinePresets.emptyList')");
    expect(panel).toContain('{{ empty_text }}');
  });

  it('uses anonymous use flow that lands in the existing import preview transaction', () => {
    expect(panel).toContain('onlinePresetUse(preset.id)');
    // Online payloads pass the shared boundary (parse + strip monitor geometry) before the preview.
    expect(panel).toContain('await openOnlinePresetSnapshot(result.payload)');
    expect(panel).toContain('parseOnlinePresetPayload(payload)');
  });

  it('gates publish, comment, and report on the online account state', () => {
    expect(panel).toContain('v-if="account"');
    expect(panel).toContain("t('apex.onlinePresets.publishLoginAction')");
    expect(panel).toContain("t('apex.onlinePresets.commentNeedLogin')");
    expect(panel).toContain('apex_store.build_config_snapshot({');
    expect(panel).toContain('buildPublishPayload(current, baseline)');
  });

  it('supports one-level replies through the server parentId contract', () => {
    expect(panel).toContain('function start_reply(comment: OnlinePresetComment, root: OnlinePresetComment = comment)');
    expect(panel).toContain('reply_to_id.value = root.id;');
    expect(panel).toContain("parentId: reply_to_id.value || undefined");
    expect(panel).toContain("t('apex.onlinePresets.replyAction')");
    expect(panel).toContain("t('apex.onlinePresets.replying', {name: reply_to_name})");
  });

  it('ignores stale list responses when filters or the view change', () => {
    expect(panel).toContain('let list_generation = 0;');
    expect(panel).toContain('let list_request_id = 0;');
    expect(panel).toContain('if (generation !== list_generation || request_id !== list_request_id) return;');
    expect(panel).toContain('if (request_id === list_request_id) loading.value = false;');
  });

  it('does not attach an older comment response to a newly expanded preset', () => {
    expect(panel).toContain('let comments_request_id = 0;');
    expect(panel).toContain('if (request_id !== comments_request_id || expanded_id.value !== preset.id) return;');
  });

  it('follows the shared segmented toggle contract for sorting', () => {
    expect(panel).toMatch(
      /v-btn-toggle[\s\S]{0,400}class="game-page-segmented-toggle"[\s\S]{0,400}variant="text"/,
    );
    expect(panel).toContain('divided');
    expect(panel).toContain('color="primary"');
  });

  it('only references icons registered in the mdi registry', () => {
    const icons = [
      ...panel.matchAll(/(?:icon|prepend-inner-icon|prepend-icon)="(mdi-[a-z0-9-]+)"/g),
      // Icons chosen in script helpers or ternaries are only visible as string literals.
      ...panel.matchAll(/'(mdi-[a-z0-9-]+)'/g),
    ].map((match) => match[1]);
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(registry, `icon ${icon} must be registered`).toContain(`'${icon}'`);
    }
    expect(registry).toContain("'mdi-cloud-outline'");
  });
});
