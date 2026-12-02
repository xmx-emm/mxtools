import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../../../src/${path}`, import.meta.url), 'utf8');
const navigation = read('components/Navigation.vue');
const topBar = read('components/AppTopBar.vue');
const homeView = read('views/HomeView.vue');
const composable = read('composables/useOnlineAccount.ts');

describe('navigation account entry', () => {
  it('turns the sidebar brand slot into the online account login entry', () => {
    expect(navigation).toContain("import {useOnlineAccount} from '@/composables/useOnlineAccount.ts';");
    expect(navigation).toContain('@click="onAccountEntry"');
    expect(navigation).toContain('else void startLogin();');
    expect(navigation).not.toContain("router.push('/dashboard')");
    expect(navigation).not.toContain('128x128.png');
  });

  it('mounts one shared login dialog in the main window', () => {
    expect(homeView).toContain('<OnlineLoginDialog />');
    expect(composable).toContain('let initialRefresh: Promise<void> | null = null;');
  });

  it('uses the main-window title bar icon as the home button', () => {
    expect(topBar).toContain('class="title-bar-app-mark title-bar-home"');
    expect(topBar).toContain("void router.push('/dashboard')");
    expect(topBar).toMatch(/\.title-bar-home \{[^}]*app-region: no-drag;/s);
  });
});
