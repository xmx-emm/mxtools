import {computed, ref} from 'vue';
import {useToast} from 'vue-toastification';
import i18n from '@/i18n/i18n.ts';
import {
  onlineAuthCancelLogin,
  onlineAuthGetAccount,
  onlineAuthGetAvatar,
  onlineAuthLogin,
  onlineAuthLogout,
} from '@/ipc/commands.ts';
import {IpcCommandError} from '@/ipc/error.ts';
import {emit, listen} from '@tauri-apps/api/event';
import type {OnlineAccount} from '@/types/online.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
export const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

export type AccountState = 'browser' | 'checking' | 'loggedOut' | 'loggedIn' | 'error';
export type LoginStage = 'waiting' | 'denied' | 'expired' | 'failed';

// 主窗口内的侧栏入口与设置页共享同一份账号状态和同一个登录流程，
// 避免两处各自打开登录窗口或各自持有过期的账号资料。
const accountState = ref<AccountState>(isTauriRuntime ? 'checking' : 'browser');
const account = ref<OnlineAccount | null>(null);
const avatarSrc = ref<string | null>(null);
const loggingOut = ref(false);
const dialogOpen = ref(false);
const loginStage = ref<LoginStage>('waiting');
const loginError = ref('');
let avatarGeneration = 0;
let loginGeneration = 0;
let initialRefresh: Promise<void> | null = null;

/** 登录/退出可能发生在任一窗口（主窗口、在线预设窗口），用事件让其它窗口重新读取账号。 */
const ACCOUNT_CHANGED_EVENT = 'mx-online-account-changed';
const windowToken = Math.random().toString(36).slice(2);

function announceAccountChanged() {
  if (!isTauriRuntime) return;
  void emit(ACCOUNT_CHANGED_EVENT, {source: windowToken}).catch(() => undefined);
}

function listenAccountChanged() {
  void listen<{source?: string}>(ACCOUNT_CHANGED_EVENT, event => {
    if (event.payload?.source !== windowToken) void refreshAccount();
  }).catch(() => undefined);
}

const t = (key: string) => i18n.global.t(key);

const avatarInitial = computed(() => {
  const name = account.value?.displayName?.trim() || account.value?.email || '';
  return Array.from(name)[0]?.toUpperCase() ?? '';
});

/** 头像由 Rust 侧下载为 data URL；失败时保留首字母占位，不打断账号显示。 */
async function loadAvatar() {
  const generation = ++avatarGeneration;
  avatarSrc.value = null;
  if (!account.value?.avatarUrl) return;
  try {
    const src = await onlineAuthGetAvatar();
    if (generation === avatarGeneration) avatarSrc.value = src;
  } catch {
    // 头像只是装饰，静默回退到首字母。
  }
}

function setAccount(value: OnlineAccount | null) {
  account.value = value;
  void loadAvatar();
}

async function refreshAccount() {
  if (!isTauriRuntime) return;
  accountState.value = 'checking';
  try {
    setAccount(await onlineAuthGetAccount());
    accountState.value = account.value ? 'loggedIn' : 'loggedOut';
  } catch {
    accountState.value = 'error';
  }
}

function errorCode(error: unknown) {
  return error instanceof IpcCommandError ? error.code : '';
}

/** 账号服务的登录页在应用内独立窗口中打开；对话框只显示等待与结果。 */
async function startLogin() {
  if (!isTauriRuntime) {
    useToast().info(t('settings.onlineAccountBrowserOnly'));
    return;
  }
  const generation = ++loginGeneration;
  dialogOpen.value = true;
  loginStage.value = 'waiting';
  loginError.value = '';
  try {
    const result = await onlineAuthLogin();
    if (generation !== loginGeneration) return;
    setAccount(result);
    accountState.value = 'loggedIn';
    announceAccountChanged();
    useToast().success(t('settings.accountLoginApproved'));
    dialogOpen.value = false;
  } catch (error) {
    if (generation !== loginGeneration) return;
    const code = errorCode(error);
    if (code === 'online_auth.cancelled') {
      dialogOpen.value = false;
      return;
    }
    if (code === 'online_auth.login_in_progress') return;
    loginStage.value = code === 'online_auth.denied'
      ? 'denied'
      : code === 'online_auth.expired' ? 'expired' : 'failed';
    loginError.value = error instanceof Error ? error.message : String(error);
  }
}

function closeDialog() {
  loginGeneration += 1;
  dialogOpen.value = false;
  void onlineAuthCancelLogin().catch(() => undefined);
}

async function logout() {
  if (loggingOut.value) return;
  loggingOut.value = true;
  try {
    await onlineAuthLogout();
    setAccount(null);
    accountState.value = 'loggedOut';
    announceAccountChanged();
    useToast().success(t('settings.onlineAccountLogoutDone'));
  } catch (error) {
    useToast().error(String(error));
  } finally {
    loggingOut.value = false;
  }
}

export function useOnlineAccount() {
  if (isTauriRuntime && !initialRefresh) {
    initialRefresh = refreshAccount();
    listenAccountChanged();
  }
  return {
    accountState,
    account,
    avatarSrc,
    avatarInitial,
    loggingOut,
    dialogOpen,
    loginStage,
    loginError,
    refreshAccount,
    startLogin,
    closeDialog,
    logout,
  };
}
