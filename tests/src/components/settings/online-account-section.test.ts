import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const source = ['components/settings/OnlineAccountSection.vue', 'components/settings/OnlineLoginDialog.vue', 'composables/useOnlineAccount.ts']
  .map(path => readFileSync(new URL(`../../../../src/${path}`, import.meta.url), 'utf8'))
  .join('\n');
const settingsView = readFileSync(
  new URL('../../../../src/views/SettingsView.vue', import.meta.url),
  'utf8',
);
const registry = readFileSync(new URL('../../../../src/icons/mdi-icons.ts', import.meta.url), 'utf8');

describe('online account section contract', () => {
  it('is always shown in the settings general panel without a beta gate', () => {
    expect(settingsView).toContain('<OnlineAccountSection/>');
    expect(source).not.toContain('mx-beta-badge');
  });

  it('signs in through the native in-app account window without credential fields', () => {
    expect(source).toContain('const result = await onlineAuthLogin();');
    expect(source).not.toContain('openUrl(');
    expect(source).not.toContain('onlineAuthStartDeviceLogin');
    expect(source).toContain('account.displayName || account.email');
    expect(source).not.toMatch(/type="email"|type="password"/);
  });

  it('closes the native login window whenever the dialog closes', () => {
    expect(source).toContain('function closeDialog()');
    expect(source).toContain('void onlineAuthCancelLogin().catch(() => undefined);');
    expect(source).toContain("if (code === 'online_auth.cancelled')");
  });

  it('runs the OIDC exchange natively with PKCE in an isolated login window', () => {
    const commands = readFileSync(new URL('../../../../src/ipc/commands.ts', import.meta.url), 'utf8');
    const native = readFileSync(new URL('../../../../src-tauri/src/online/auth.rs', import.meta.url), 'utf8');
    const lib = readFileSync(new URL('../../../../src-tauri/src/lib.rs', import.meta.url), 'utf8');
    const capabilities = readFileSync(new URL('../../../../src-tauri/capabilities/permissions.json', import.meta.url), 'utf8');
    expect(commands).toContain("ipcInvoke<OnlineAccount>('online_auth_login');");
    expect(native).toContain('.incognito(true)');
    expect(native).toContain('.minimizable(false)');
    expect(native).toContain('.maximizable(false)');
    expect(native).toContain('.initialization_script(&login_frame)');
    expect(native).toContain('.decorations(false)');
    expect(native).toContain('if is_same_target(url, CANCEL_URI) {');
    expect(native).toContain('.on_navigation(move |url| {');
    expect(native).toContain('("code_verifier", &verifier)');
    expect(native).toContain('.append_pair("code_challenge_method", "S256")');
    expect(lib).toContain('            online_auth_login,');
    expect(capabilities).not.toContain('account-login-window');
  });

  it('keeps browser preview truthful without native IPC calls', () => {
    expect(source).toContain("ref<AccountState>(isTauriRuntime ? 'checking' : 'browser')");
    expect(source).toContain("t('settings.onlineAccountBrowserOnly')");
    expect(source).toMatch(/if \(isTauriRuntime && !initialRefresh\) \{\s+initialRefresh = refreshAccount\(\);/);
  });

  it('only references icons that exist in the mdi registry', () => {
    const icons = [...source.matchAll(/(?:icon|prepend-icon)="(mdi-[a-z0-9-]+)"/g)].map(
      (match) => match[1],
    );
    for (const icon of icons) {
      expect(registry, `icon ${icon} must be registered`).toContain(`'${icon}'`);
    }
  });

  it('maps native login errors to dialog states', () => {
    expect(source).toContain("code === 'online_auth.denied'");
    expect(source).toContain("code === 'online_auth.expired' ? 'expired' : 'failed'");
  });
});
