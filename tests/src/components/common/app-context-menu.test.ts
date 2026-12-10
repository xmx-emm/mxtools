import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const source = readFileSync(
  new URL('../../../../src/components/common/AppContextMenu.vue', import.meta.url),
  'utf8',
);
const appSource = readFileSync(new URL('../../../../src/App.vue', import.meta.url), 'utf8');

describe('App context menu', () => {
  it('replaces the native menu with a single reload entry', () => {
    expect(source).toContain('event.preventDefault()');
    expect(source).toContain('window.location.reload()');
    expect(source.match(/<v-list-item/g)).toHaveLength(1);
    expect(source).toContain('prepend-icon="mdi-refresh"');
    expect(source).toContain("t('common.refresh')");
  });

  it('respects component handlers and keeps native editing menus in text fields', () => {
    expect(source).toContain('if (event.defaultPrevented || isEditable(event.target)) return;');
    expect(source).toContain("closest('input, textarea");
  });

  it('is mounted once at the app root', () => {
    expect(appSource).toContain("import('@/components/common/AppContextMenu.vue')");
    expect(appSource.match(/<AppContextMenu\/>/g)).toHaveLength(1);
  });
});
