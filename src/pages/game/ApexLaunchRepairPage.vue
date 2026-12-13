<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {getCurrentWindow} from '@tauri-apps/api/window';
import type {UnlistenFn} from '@tauri-apps/api/event';
import {openUrl} from '@tauri-apps/plugin-opener';
import {useRoute} from 'vue-router';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import AppTopBar from '@/components/AppTopBar.vue';
import ApexLauncherUser from '@/components/game/apex/ApexLauncherUser.vue';
import {
  diagnoseApexLaunchRepairCheck,
  repairApexLaunchIssues,
} from '@/ipc/commands.ts';
import {formatIpcError} from '@/ipc/error.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import type {
  ApexLaunchRepairAction,
  ApexLaunchRepairActionResult,
  ApexLaunchRepairCheckResult,
  ApexLaunchRepairCheckStatus,
  ApexLaunchRepairTarget,
} from '@/types/apex_launch_repair.ts';
import {
  APEX_LAUNCH_REPAIR_CHECK_IDS,
  apexLaunchRepairLoadFailurePhase,
  apexLaunchRepairLoadPhase,
  INITIAL_APEX_LAUNCH_REPAIR_PHASE,
  isApexLaunchRepairResultHealthy,
  type ApexLaunchRepairPhase,
} from '@/utils/apex-launch-repair-state.ts';
import {
  formatApexLaunchRepairParams,
  isApexLaunchRepairPowerAction,
  mergeApexLaunchRepairBatchActions,
} from '@/utils/apex-launch-repair-actions.ts';
import {
  emitApexConfigChanged,
  listenApexLaunchRepairAccount,
} from '@/utils/game/apex_config_events.ts';
import {startTauriStoreOnce} from '@/utils/tauri_store.ts';
import {openRepairToolWindow} from '@/utils/windows.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

type UiStatus = ApexLaunchRepairCheckStatus | 'pending' | 'checking';
type ExternalActionId =
  | 'open_game_repair'
  | 'open_launcher_cache'
  | 'open_runtime_help'
  | 'open_server_status'
  | 'open_gpu_vendor_help';

const route = useRoute();
const {locale, t, te} = useI18n();
const toast = useToast();
const apexStore = useApexStore();

const ready = ref(false);
const accountLoadError = ref<string | null>(null);
const phase = ref<ApexLaunchRepairPhase>(INITIAL_APEX_LAUNCH_REPAIR_PHASE);
const results = ref<ApexLaunchRepairCheckResult[]>([]);
const workingResults = ref<ApexLaunchRepairCheckResult[]>([]);
const actionResults = ref<ApexLaunchRepairActionResult[]>([]);
const selectedActions = ref<string[]>([]);
const checkedAtMs = ref<number | null>(null);
const currentCheckId = ref<string | null>(null);
const completedCheckCount = ref(0);
const resetDialog = ref(false);
const resettingConfig = ref(false);
const externalDialogAction = ref<ExternalActionId | null>(null);
const showHealthy = ref(false);
const powerDialog = ref(false);
// Power repairs keep their own selection so they never ride along with the
// preselected fixes of the main "repair selected" button.
const powerSelection = ref<string[]>([]);
// The native check lock rejects overlapping diagnoses, so cancelling waits for
// the in-flight check to return before the window accepts a new scan.
const cancelRequested = ref(false);
let operationGeneration = 0;
let initializeGeneration = 0;
let unlistenAccount: UnlistenFn | null = null;
let unlistenClose: (() => void) | null = null;

const requestedRouteAccount = typeof route.query.account === 'string'
  ? route.query.account
  : null;

const accountKey = computed(() => apexStore.launcher_selection_key);
const activeAccount = computed(() => apexStore.active_apex_account);
const target = computed<ApexLaunchRepairTarget | null>(() => {
  if (!isTauriRuntime) return {launcher: 'steam', accountId: 'browser-preview'};
  const account = activeAccount.value;
  if (!account) return null;
  return {launcher: account.kind, accountId: account.user.id};
});
const hasReport = computed(() => checkedAtMs.value !== null);
const isBusy = computed(() => ['scanning', 'refreshing', 'repairing'].includes(phase.value));
const isScanning = computed(() => phase.value === 'scanning' || phase.value === 'refreshing');
const visibleResults = computed(() => (
  phase.value === 'scanning' ? workingResults.value : results.value
));
const issueCount = computed(() => results.value.filter(result => (
  result.status === 'warning' || result.status === 'error'
)).length);
const availableBatchActions = computed<ApexLaunchRepairAction[]>(() => (
  mergeApexLaunchRepairBatchActions(results.value)
));
// Power repairs are maintenance, not fixes, so they are never preselected.
const recommendedActions = computed(() => availableBatchActions.value
  .filter(action => action.recommended && !isApexLaunchRepairPowerAction(action.id))
  .map(action => action.id));
const powerActions = computed(() => availableBatchActions.value
  .filter(action => isApexLaunchRepairPowerAction(action.id))
  .map(action => ({
    ...action,
    sources: results.value
      .filter(result => result.actions.some(item => item.mode === 'batch' && item.id === action.id))
      .map(result => result.id),
  })));
const powerNeedsAdmin = computed(() => powerActions.value.some(action => (
  action.requiresAdmin && powerSelection.value.includes(action.id)
)));
const selectedNeedsAdmin = computed(() => availableBatchActions.value.some(action => (
  action.requiresAdmin && selectedActions.value.includes(action.id)
)));
const selectedNeedsRestart = computed(() => availableBatchActions.value.some(action => (
  action.restartRequired && selectedActions.value.includes(action.id)
)));
const successfulActionCount = computed(() => actionResults.value.filter(result => result.success).length);
const failedActionCount = computed(() => actionResults.value.filter(result => !result.success).length);
const restartRequired = computed(() => actionResults.value.some(result => (
  result.success && result.restartRequired
)));
const lastChecked = computed(() => {
  if (checkedAtMs.value === null) return '';
  return new Intl.DateTimeFormat(locale.value, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(checkedAtMs.value));
});
const currentCheckNumber = computed(() => {
  const index = APEX_LAUNCH_REPAIR_CHECK_IDS.findIndex(id => id === currentCheckId.value);
  return index >= 0 ? index + 1 : Math.min(
    completedCheckCount.value + 1,
    APEX_LAUNCH_REPAIR_CHECK_IDS.length,
  );
});
const scanProgress = computed(() => {
  if (!isScanning.value) return 0;
  return (completedCheckCount.value / APEX_LAUNCH_REPAIR_CHECK_IDS.length) * 100;
});
// Bar and ring stay full once a report exists so the hero reads as finished.
const heroProgress = computed(() => {
  if (isScanning.value) return scanProgress.value;
  return hasReport.value ? 100 : 0;
});
const stageTitle = computed(() => {
  if (!target.value) return t('apexLaunchRepair.stage.accountRequiredTitle');
  switch (phase.value) {
    case 'scanning': return t('apexLaunchRepair.stage.scanningTitle');
    case 'refreshing': return t('apexLaunchRepair.stage.refreshingTitle');
    case 'repairing': return t('apexLaunchRepair.stage.repairingTitle');
    case 'ready':
      return issueCount.value > 0
        ? t('apexLaunchRepair.stage.issuesTitle', {count: issueCount.value})
        : t('apexLaunchRepair.stage.healthyTitle');
    default: return t('apexLaunchRepair.stage.idleTitle');
  }
});
const stageSubtitle = computed(() => {
  if (!target.value) return t('apexLaunchRepair.stage.accountRequiredSubtitle');
  if (isScanning.value) {
    const step = t(`apexLaunchRepair.stage.${phase.value}Subtitle`, {
      current: currentCheckNumber.value,
      total: APEX_LAUNCH_REPAIR_CHECK_IDS.length,
      check: currentCheckId.value ? checkTitle(currentCheckId.value) : '',
    });
    return `${step} · ${Math.round(scanProgress.value)}%`;
  }
  if (phase.value === 'repairing') return t('apexLaunchRepair.stage.repairingSubtitle');
  if (phase.value === 'ready') {
    return t('apexLaunchRepair.summary', {
      count: results.value.length,
      issues: issueCount.value,
      time: lastChecked.value,
    });
  }
  return t('apexLaunchRepair.stage.idleSubtitle');
});
const stageColor = computed(() => {
  if (!target.value) return 'warning';
  if (isBusy.value) return 'primary';
  if (phase.value === 'ready') return issueCount.value > 0 ? 'warning' : 'success';
  return 'primary';
});
const stageIcon = computed(() => {
  if (!target.value) return 'mdi-account-question';
  if (phase.value === 'ready') return issueCount.value > 0
        ? 'mdi-exclamation'
        : 'mdi-check';
  return phase.value === 'repairing' ? 'mdi-auto-fix' : 'mdi-shield-search';
});
const showSelectionHint = computed(() => (
  phase.value === 'ready' && availableBatchActions.value.length > 0
));
type CheckRow =
  | {kind: 'check'; id: string; index: number; healthy: boolean}
  | {kind: 'healthy-toggle'; count: number};
const splitResults = computed(() => hasReport.value && phase.value !== 'scanning');
// Once a report exists, problems stay on top and healthy checks fold into one
// expandable row so the window only asks for attention where it is needed.
const checkRows = computed<CheckRow[]>(() => {
  const rows = APEX_LAUNCH_REPAIR_CHECK_IDS.map((id, index) => ({
    kind: 'check' as const,
    id,
    index,
    healthy: splitResults.value && isApexLaunchRepairResultHealthy(resultFor(id)),
  }));
  if (!splitResults.value) return rows;
  const healthy = rows.filter(row => row.healthy);
  const issues = rows.filter(row => !row.healthy);
  if (!healthy.length) return issues;
  return [
    ...issues,
    {kind: 'healthy-toggle', count: healthy.length},
    ...(showHealthy.value ? healthy : []),
  ];
});
const statusIcons: Record<Exclude<UiStatus, 'checking'>, string> = {
  pending: 'mdi-dots-horizontal-circle-outline',
  pass: 'mdi-check-circle',
  info: 'mdi-information-outline',
  warning: 'mdi-alert-circle',
  error: 'mdi-close-circle',
};

function checkTitle(checkId: string): string {
  return t(`apexLaunchRepair.checks.${checkId}.title`);
}

function checkDescription(checkId: string): string {
  return t(`apexLaunchRepair.checks.${checkId}.description`);
}

function actionLabel(actionId: string): string {
  return t(`apexLaunchRepair.actions.${actionId}.title`);
}

function actionImpact(actionId: string): string {
  return t(`apexLaunchRepair.actions.${actionId}.impact`);
}

function actionResultDetail(result: ApexLaunchRepairActionResult): string {
  if (result.success) return result.changedItems.join('\n');
  if (!result.errorCode) return '';
  const key = `apexLaunchRepair.actionErrors.${result.errorCode}`;
  return te(key) ? t(key) : result.errorCode;
}

function resultFor(checkId: string): ApexLaunchRepairCheckResult | undefined {
  return visibleResults.value.find(result => result.id === checkId);
}

function statusFor(checkId: string): UiStatus {
  if ((phase.value === 'scanning' || phase.value === 'refreshing')
    && currentCheckId.value === checkId) return 'checking';
  return resultFor(checkId)?.status ?? 'pending';
}

function statusColor(status: UiStatus): string {
  if (status === 'pass') return 'success';
  if (status === 'error') return 'error';
  if (status === 'warning') return 'warning';
  if (status === 'info') return 'info';
  return 'medium-emphasis';
}

function checkDetail(checkId: string): string {
  const result = resultFor(checkId);
  if (!result) return checkDescription(checkId);
  const key = `apexLaunchRepair.checks.${checkId}.details.${result.detailCode}`;
  if (!te(key)) return checkDescription(checkId);
  const params = formatApexLaunchRepairParams(result.params, locale.value);
  // Show the voice-pack language by its localized name, e.g. japanese -> 日语.
  const languageKey = `apexLaunchOptions.milesLanguage.${String(params.language ?? '')}`;
  if (params.language && te(languageKey)) params.language = t(languageKey);
  return t(key, params);
}

function batchActions(result: ApexLaunchRepairCheckResult | undefined) {
  return result?.actions.filter(action => (
    action.mode === 'batch' && !isApexLaunchRepairPowerAction(action.id)
  )) ?? [];
}

function powerSource(checkIds: string[]): string {
  return checkIds
    .map(id => t('apexLaunchRepair.powerSource', {check: checkTitle(id), detail: checkDetail(id)}))
    .join('\n');
}

function directActions(result: ApexLaunchRepairCheckResult | undefined) {
  return result?.actions.filter(action => action.mode !== 'batch') ?? [];
}

function isSelected(actionId: string): boolean {
  return selectedActions.value.includes(actionId);
}

function toggleAction(actionId: string, selected: boolean | null) {
  const next = new Set(selectedActions.value);
  if (selected) next.add(actionId);
  else next.delete(actionId);
  selectedActions.value = [...next];
}

function togglePowerAction(actionId: string, selected: boolean | null) {
  const next = new Set(powerSelection.value);
  if (selected) next.add(actionId);
  else next.delete(actionId);
  powerSelection.value = [...next];
}

function selectRecommended() {
  selectedActions.value = [...recommendedActions.value];
}

function clearReport() {
  operationGeneration += 1;
  cancelRequested.value = false;
  phase.value = 'idle';
  results.value = [];
  workingResults.value = [];
  actionResults.value = [];
  selectedActions.value = [];
  checkedAtMs.value = null;
  currentCheckId.value = null;
  completedCheckCount.value = 0;
  showHealthy.value = false;
  powerDialog.value = false;
  powerSelection.value = [];
}

function cancelScan() {
  if (isScanning.value) cancelRequested.value = true;
}

/** Ends a cancelled scan; a refresh keeps the previous report untouched. */
function finishCancelledScan(hadReport: boolean) {
  cancelRequested.value = false;
  currentCheckId.value = null;
  workingResults.value = [];
  completedCheckCount.value = 0;
  if (hadReport) {
    phase.value = 'ready';
    selectRecommended();
  } else {
    clearReport();
  }
}

function browserPreviewResults(): ApexLaunchRepairCheckResult[] {
  return [
    {id: 'installation', status: 'pass', detailCode: 'found', params: {launcher: 'Steam', path: 'C:\\Games\\Apex Legends'}, actions: []},
    {
      id: 'processes',
      status: 'info',
      detailCode: 'apexRunning',
      params: {processes: 'r5apex_dx12.exe'},
      actions: [{id: 'close_apex', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: false}],
    },
    {id: 'game_files', status: 'pass', detailCode: 'present', params: {}, actions: []},
    {
      id: 'anti_cheat',
      status: 'warning',
      detailCode: 'javelinServiceMissing',
      params: {kind: 'javelin', serviceState: 'missing'},
      actions: [{id: 'repair_ea_anticheat', mode: 'batch', requiresAdmin: true, restartRequired: false, recommended: true}],
    },
    {id: 'crash_logs', status: 'info', detailCode: 'detected', params: {}, actions: []},
    {
      id: 'configuration',
      status: 'warning',
      detailCode: 'readOnly',
      params: {readOnly: 'videoconfig.txt, settings.cfg'},
      actions: [
        {id: 'clear_config_readonly', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: true},
        {id: 'reset_apex_config', mode: 'confirm', requiresAdmin: false, restartRequired: false, recommended: false},
      ],
    },
    {id: 'launch_options', status: 'error', detailCode: 'voicePackOutdated', params: {language: 'japanese'}, actions: []},
    {
      id: 'apex_cache',
      status: 'info',
      detailCode: 'available',
      params: {psoBytes: 18432000, assetsBytes: 67108864},
      actions: [
        {id: 'clear_apex_pso_cache', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: false},
        {id: 'clear_apex_assets_cache', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: false},
      ],
    },
    {
      id: 'shader_cache',
      status: 'info',
      detailCode: 'available',
      params: {directxBytes: 125829120, nvidiaBytes: 268435456},
      actions: [
        {id: 'clear_directx_shader_cache', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: false},
        {id: 'clear_nvidia_shader_cache', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: false},
      ],
    },
    {id: 'runtime', status: 'pass', detailCode: 'healthy', params: {}, actions: []},
    {
      id: 'conflicts',
      status: 'warning',
      detailCode: 'running',
      params: {processes: 'RTSS.exe'},
      actions: [{id: 'close_conflicting_apps', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: true}],
    },
  ];
}

async function runBrowserPreviewScan() {
  const generation = ++operationGeneration;
  const previews = browserPreviewResults();
  const hadReport = hasReport.value;
  cancelRequested.value = false;
  phase.value = hadReport ? 'refreshing' : 'scanning';
  workingResults.value = [];
  currentCheckId.value = null;
  completedCheckCount.value = 0;
  selectedActions.value = [];
  for (const preview of previews) {
    if (generation !== operationGeneration) return;
    currentCheckId.value = preview.id;
    await new Promise(resolve => window.setTimeout(resolve, 160));
    if (generation !== operationGeneration) return;
    if (cancelRequested.value) {
      finishCancelledScan(hadReport);
      return;
    }
    workingResults.value = [...workingResults.value, preview];
    completedCheckCount.value = workingResults.value.length;
  }
  results.value = [...workingResults.value];
  checkedAtMs.value = Date.now();
  currentCheckId.value = null;
  phase.value = 'ready';
  selectRecommended();
}

async function initialize(accountKeyToRestore: string | null) {
  const generation = ++initializeGeneration;
  ready.value = false;
  accountLoadError.value = null;
  try {
    await startTauriStoreOnce('apex', () => apexStore.$tauri.start());
    if (generation !== initializeGeneration) return;
    if (accountKeyToRestore) apexStore.launcher_selection_key = accountKeyToRestore;
    await apexStore.refresh_apex_accounts({silent: true});
    if (generation !== initializeGeneration) return;
    ready.value = true;
  } catch (error) {
    if (generation !== initializeGeneration) return;
    accountLoadError.value = formatIpcError(error);
  }
}

function onAccountChanged() {
  if (isBusy.value || resettingConfig.value) return;
  clearReport();
}

async function scan() {
  if (!isTauriRuntime) {
    if (!isBusy.value) await runBrowserPreviewScan();
    return;
  }
  const selectedTarget = target.value;
  const selectedAccountKey = accountKey.value;
  if (!selectedTarget || isBusy.value) return;
  const generation = ++operationGeneration;
  const hadReport = hasReport.value;
  cancelRequested.value = false;
  phase.value = apexLaunchRepairLoadPhase(hadReport);
  workingResults.value = [];
  currentCheckId.value = null;
  completedCheckCount.value = 0;
  selectedActions.value = [];

  try {
    for (const checkId of APEX_LAUNCH_REPAIR_CHECK_IDS) {
      if (generation !== operationGeneration || accountKey.value !== selectedAccountKey) return;
      currentCheckId.value = checkId;
      const result = await diagnoseApexLaunchRepairCheck({
        target: selectedTarget,
        checkId,
      });
      if (generation !== operationGeneration || accountKey.value !== selectedAccountKey) return;
      if (cancelRequested.value) {
        finishCancelledScan(hadReport);
        return;
      }
      workingResults.value.push(result);
      completedCheckCount.value = workingResults.value.length;
    }
    results.value = [...workingResults.value];
    checkedAtMs.value = Date.now();
    phase.value = 'ready';
    selectRecommended();
  } catch (error) {
    if (generation !== operationGeneration) return;
    if (cancelRequested.value) {
      finishCancelledScan(hadReport);
      return;
    }
    if (!hadReport && workingResults.value.length > 0) {
      results.value = [...workingResults.value];
      checkedAtMs.value = Date.now();
      phase.value = 'ready';
    } else {
      phase.value = apexLaunchRepairLoadFailurePhase(hadReport);
    }
    toast.error(t('apexLaunchRepair.scanFailed', {message: formatIpcError(error)}));
  } finally {
    if (generation === operationGeneration) currentCheckId.value = null;
  }
}

function repairSelected() {
  return runRepair([...selectedActions.value]);
}

function repairPower() {
  return runRepair([...powerSelection.value]);
}

/** Runs one repair batch, then closes the power dialog and rechecks. */
async function runRepair(actions: string[]) {
  const selectedTarget = target.value;
  if (!selectedTarget || isBusy.value || actions.length === 0) return;
  if (!isTauriRuntime) {
    phase.value = 'repairing';
    await new Promise(resolve => window.setTimeout(resolve, 500));
    actionResults.value = actions.map(action => ({
      action,
      success: true,
      errorCode: null,
      restartRequired: false,
      changedItems: ['browser-preview'],
    }));
    selectedActions.value = [];
    powerSelection.value = [];
    powerDialog.value = false;
    phase.value = 'ready';
    return;
  }
  const generation = ++operationGeneration;
  phase.value = 'repairing';
  actionResults.value = [];
  try {
    const repairResults = await repairApexLaunchIssues({
      target: selectedTarget,
      actions,
    });
    if (generation !== operationGeneration) return;
    actionResults.value = repairResults;
    selectedActions.value = [];
    powerSelection.value = [];
    powerDialog.value = false;
    const failed = repairResults.filter(result => !result.success).length;
    if (failed > 0) {
      toast.warning(t('apexLaunchRepair.repairPartialFailed', {count: failed}));
    } else {
      toast.success(t('apexLaunchRepair.repairSuccess', {count: repairResults.length}));
    }
    phase.value = 'ready';
    await scan();
  } catch (error) {
    if (generation !== operationGeneration) return;
    phase.value = 'ready';
    toast.error(t('apexLaunchRepair.repairFailed', {message: formatIpcError(error)}));
  }
}

function showExternalAction(actionId: string) {
  if (actionId === 'reset_apex_config') {
    resetDialog.value = true;
    return;
  }
  if (actionId === 'open_network_repair') {
    void openRepairToolWindow('network').catch(error => {
      toast.error(t('apexLaunchRepair.externalOpenFailed', {message: String(error)}));
    });
    return;
  }
  externalDialogAction.value = actionId as ExternalActionId;
}

async function openExternalDestination() {
  const action = externalDialogAction.value;
  if (!action || !target.value) return;
  try {
    if (action === 'open_game_repair' && target.value.launcher === 'steam') {
      await openUrl('steam://validate/1172470');
    } else if (action === 'open_launcher_cache' && target.value.launcher === 'steam') {
      await openUrl('steam://open/settings/downloads');
    } else {
      const url = action === 'open_runtime_help'
        ? 'https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist'
        : action === 'open_server_status'
          ? 'https://help.ea.com/en/server-status/'
        : action === 'open_launcher_cache'
          ? 'https://help.ea.com/en/articles/technical-issues/clear-cache/'
          : target.value.launcher === 'steam'
            ? 'https://help.steampowered.com/en/faqs/view/0C48-FCBD-DA71-93EB'
            : 'https://help.ea.com/en/articles/apex-legends/error-codes/';
      await openUrl(url);
    }
  } catch (error) {
    toast.error(t('apexLaunchRepair.externalOpenFailed', {message: String(error)}));
  }
}

async function openGpuVendorSupport(vendor: 'amd' | 'intel') {
  try {
    await openUrl(vendor === 'amd'
      ? 'https://www.amd.com/en/support.html'
      : 'https://www.intel.com/content/www/us/en/support/detect.html');
  } catch (error) {
    toast.error(t('apexLaunchRepair.externalOpenFailed', {message: String(error)}));
  }
}

async function resetApexConfig() {
  if (!target.value || resettingConfig.value) return;
  resettingConfig.value = true;
  try {
    const success = await apexStore.reset_apex_to_defaults();
    if (!success) return;
    resetDialog.value = false;
    await emitApexConfigChanged(['launch', 'video', 'gameSettings']);
    await scan();
  } finally {
    resettingConfig.value = false;
  }
}

onMounted(async () => {
  if (!isTauriRuntime) {
    ready.value = true;
    return;
  }
  const currentWindow = getCurrentWindow();
  void currentWindow.setDecorations(false).catch(() => undefined);
  unlistenAccount = await listenApexLaunchRepairAccount(({accountKey: nextAccountKey}) => {
    if (!nextAccountKey
      || nextAccountKey === accountKey.value
      || isBusy.value
      || resettingConfig.value) return;
    clearReport();
    void initialize(nextAccountKey);
  });
  unlistenClose = await currentWindow.onCloseRequested(event => {
    if (isBusy.value || resettingConfig.value) event.preventDefault();
  });
  await initialize(requestedRouteAccount);
});

onBeforeUnmount(() => {
  operationGeneration += 1;
  unlistenAccount?.();
  unlistenAccount = null;
  unlistenClose?.();
  unlistenClose = null;
});
</script>

<template>
  <v-main class="apex-launch-repair-window">
    <AppTopBar
      :title="t('apexLaunchRepair.windowTitle')"
      :close-disabled="isBusy || resettingConfig"
    />

    <div class="apex-launch-repair-window__body">
      <header class="apex-launch-repair-account">
        <v-icon icon="mdi-account-outline" size="18" class="apex-launch-repair-account__icon" />
        <span class="apex-launch-repair-account__label">{{ t('apexLaunchRepair.accountLabel') }}</span>
        <div
          v-if="ready"
          class="apex-launch-repair-account__selector"
          :inert="isBusy || resettingConfig"
        >
          <ApexLauncherUser @update_user="onAccountChanged" />
        </div>
        <v-progress-circular v-else indeterminate color="primary" :size="20" :width="2" />
      </header>

      <v-alert
        v-if="accountLoadError"
        type="error"
        variant="tonal"
        density="compact"
        class="apex-launch-repair-banner"
      >
        {{ accountLoadError }}
        <template #append>
          <v-btn
            class="apex-launch-repair-inline-action"
            variant="text"
            prepend-icon="mdi-refresh"
            @click="initialize(requestedRouteAccount)"
          >
            {{ t('common.retry') }}
          </v-btn>
        </template>
      </v-alert>

      <section class="apex-launch-repair-hero" :class="`apex-launch-repair-hero--${stageColor}`">
        <div class="apex-launch-repair-hero__ring">
          <v-progress-circular
            :model-value="heroProgress"
            :indeterminate="phase === 'repairing'"
            :color="stageColor"
            bg-color="surface-variant"
            :size="68"
            :width="3"
          >
            <span class="apex-launch-repair-hero__badge">
              <v-icon :icon="stageIcon" size="28" />
            </span>
          </v-progress-circular>
        </div>
        <div class="apex-launch-repair-hero__copy">
          <h1>{{ stageTitle }}</h1>
          <p>{{ stageSubtitle }}</p>
          <p v-if="showSelectionHint" class="apex-launch-repair-hero__hint">
            {{ t('apexLaunchRepair.selectionHint') }}
            <v-chip v-if="selectedNeedsAdmin" size="x-small" color="warning" variant="tonal">
              {{ t('apexLaunchRepair.badges.admin') }}
            </v-chip>
            <v-chip v-if="selectedNeedsRestart" size="x-small" color="info" variant="tonal">
              {{ t('apexLaunchRepair.badges.restart') }}
            </v-chip>
          </p>
        </div>
        <div class="apex-launch-repair-hero__actions">
          <v-btn
            v-if="isScanning"
            class="apex-launch-repair-hero-action"
            variant="tonal"
            :loading="cancelRequested"
            @click="cancelScan"
          >
            {{ t('common.cancel') }}
          </v-btn>
          <template v-else-if="hasReport">
            <v-btn
              v-if="powerActions.length"
              class="apex-launch-repair-hero-action"
              variant="tonal"
              prepend-icon="mdi-lightning-bolt"
              :disabled="isBusy"
              @click="powerDialog = true"
            >
              {{ t('apexLaunchRepair.powerEntry') }}
            </v-btn>
            <v-btn
              class="apex-launch-repair-hero-action"
              variant="tonal"
              prepend-icon="mdi-refresh"
              :disabled="isBusy || !target"
              @click="scan"
            >
              {{ t('apexLaunchRepair.rescan') }}
            </v-btn>
            <v-btn
              v-if="availableBatchActions.length"
              class="apex-launch-repair-hero-action"
              color="primary"
              variant="flat"
              prepend-icon="mdi-auto-fix"
              :disabled="isBusy || selectedActions.length === 0"
              :loading="phase === 'repairing'"
              @click="repairSelected"
            >
              {{ t('apexLaunchRepair.repairSelected', {count: selectedActions.length}) }}
            </v-btn>
          </template>
          <v-btn
            v-else
            class="apex-launch-repair-hero-action"
            color="primary"
            variant="flat"
            prepend-icon="mdi-shield-search"
            :disabled="isBusy || !target || !ready"
            @click="scan"
          >
            {{ t('apexLaunchRepair.startCheck') }}
          </v-btn>
        </div>
      </section>

      <div class="apex-launch-repair-track" aria-hidden="true">
        <span
          class="apex-launch-repair-track__fill"
          :class="`bg-${stageColor}`"
          :style="{width: `${heroProgress}%`}"
        />
      </div>

      <main class="apex-launch-repair-checks" aria-live="polite">
        <v-alert
          v-if="actionResults.length"
          :type="failedActionCount ? 'warning' : 'success'"
          variant="tonal"
          density="compact"
          class="apex-launch-repair-result-summary"
        >
          {{ t('apexLaunchRepair.actionSummary', {
            success: successfulActionCount,
            failed: failedActionCount,
          }) }}
          <span v-if="restartRequired"> · {{ t('apexLaunchRepair.restartNotice') }}</span>
          <div class="apex-launch-repair-result-items">
            <span
              v-for="result in actionResults"
              :key="result.action"
              class="apex-launch-repair-result-item"
              :title="actionResultDetail(result)"
            >
              <v-icon
                :icon="result.success ? 'mdi-check-circle' : 'mdi-alert-circle'"
                :color="result.success ? 'success' : 'warning'"
                size="15"
              />
              {{ actionLabel(result.action) }}
              <small v-if="result.restartRequired">
                {{ t('apexLaunchRepair.badges.restart') }}
              </small>
            </span>
          </div>
        </v-alert>

        <template v-for="row in checkRows" :key="row.kind === 'check' ? row.id : 'healthy-toggle'">
          <button
            v-if="row.kind === 'healthy-toggle'"
            type="button"
            class="apex-launch-repair-healthy-toggle"
            :aria-expanded="showHealthy"
            @click="showHealthy = !showHealthy"
          >
            <span class="apex-launch-repair-healthy-toggle__label">
              {{ t('apexLaunchRepair.healthyGroup', {count: row.count}) }}
            </span>
            <span class="apex-launch-repair-check__status apex-launch-repair-check__status--pass">
              <v-icon :icon="showHealthy ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="18" />
            </span>
          </button>
          <article
            v-else
            class="apex-launch-repair-check"
            :class="{
              'apex-launch-repair-check--active': currentCheckId === row.id,
              'apex-launch-repair-check--healthy': row.healthy,
            }"
          >
            <h2 class="apex-launch-repair-check__title">{{ checkTitle(row.id) }}</h2>
            <p class="apex-launch-repair-check__detail">{{ checkDetail(row.id) }}</p>
            <div
              class="apex-launch-repair-check__status"
              :class="`apex-launch-repair-check__status--${statusFor(row.id)}`"
            >
              <v-progress-circular
                v-if="statusFor(row.id) === 'checking'"
                indeterminate
                color="primary"
                :size="14"
                :width="2"
              />
              <v-icon
                v-else
                :icon="statusIcons[statusFor(row.id) as Exclude<UiStatus, 'checking'>]"
                :color="statusColor(statusFor(row.id))"
                size="16"
              />
              <span>{{ t(`apexLaunchRepair.status.${statusFor(row.id)}`) }}</span>
            </div>

            <div
              v-if="batchActions(resultFor(row.id)).length"
              class="apex-launch-repair-check__actions"
            >
              <label
                v-for="action in batchActions(resultFor(row.id))"
                :key="action.id"
                class="apex-launch-repair-action"
              >
                <v-checkbox-btn
                  class="apex-launch-repair-action__checkbox"
                  :model-value="isSelected(action.id)"
                  :disabled="isBusy"
                  color="primary"
                  density="compact"
                  @update:model-value="toggleAction(action.id, $event)"
                />
                <span class="apex-launch-repair-action__copy">
                  <strong>{{ actionLabel(action.id) }}</strong>
                  <small>{{ actionImpact(action.id) }}</small>
                </span>
                <span class="apex-launch-repair-action__badges">
                  <v-chip v-if="action.requiresAdmin" size="x-small" color="warning" variant="tonal">
                    {{ t('apexLaunchRepair.badges.admin') }}
                  </v-chip>
                  <v-chip v-if="action.restartRequired" size="x-small" color="info" variant="tonal">
                    {{ t('apexLaunchRepair.badges.restart') }}
                  </v-chip>
                </span>
              </label>
            </div>

            <div
              v-if="directActions(resultFor(row.id)).length"
              class="apex-launch-repair-check__direct-actions"
            >
              <v-btn
                v-for="action in directActions(resultFor(row.id))"
                :key="action.id"
                class="apex-launch-repair-command"
                variant="tonal"
                :prepend-icon="action.mode === 'external' ? 'mdi-open-in-new' : 'mdi-history'"
                :disabled="isBusy"
                @click="showExternalAction(action.id)"
              >
                {{ actionLabel(action.id) }}
              </v-btn>
            </div>
          </article>
        </template>

      </main>
    </div>

    <v-dialog v-model="powerDialog" max-width="640" :persistent="phase === 'repairing'" scrollable>
      <v-card class="apex-launch-repair-dialog apex-launch-repair-power">
        <v-card-title class="apex-launch-repair-power__title">
          <v-icon icon="mdi-lightning-bolt" size="18" color="warning" />
          {{ t('apexLaunchRepair.powerTitle') }}
        </v-card-title>
        <v-card-text>
          <p class="apex-launch-repair-power__hint">{{ t('apexLaunchRepair.powerHint') }}</p>
          <div class="apex-launch-repair-check__actions">
            <label
              v-for="action in powerActions"
              :key="action.id"
              class="apex-launch-repair-action"
            >
              <v-checkbox-btn
                class="apex-launch-repair-action__checkbox"
                :model-value="powerSelection.includes(action.id)"
                :disabled="isBusy"
                color="primary"
                density="compact"
                @update:model-value="togglePowerAction(action.id, $event)"
              />
              <span class="apex-launch-repair-action__copy">
                <strong>{{ actionLabel(action.id) }}</strong>
                <small>{{ actionImpact(action.id) }}</small>
                <small class="apex-launch-repair-action__source">{{ powerSource(action.sources) }}</small>
              </span>
              <span class="apex-launch-repair-action__badges">
                <v-chip v-if="action.recommended" size="x-small" color="primary" variant="tonal">
                  {{ t('apexLaunchRepair.badges.suggested') }}
                </v-chip>
                <v-chip v-if="action.requiresAdmin" size="x-small" color="warning" variant="tonal">
                  {{ t('apexLaunchRepair.badges.admin') }}
                </v-chip>
                <v-chip v-if="action.restartRequired" size="x-small" color="info" variant="tonal">
                  {{ t('apexLaunchRepair.badges.restart') }}
                </v-chip>
              </span>
            </label>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-chip v-if="powerNeedsAdmin" size="x-small" color="warning" variant="tonal" class="ml-2">
            {{ t('apexLaunchRepair.badges.admin') }}
          </v-chip>
          <v-spacer />
          <v-btn
            class="apex-launch-repair-command"
            prepend-icon="mdi-close"
            :disabled="phase === 'repairing'"
            @click="powerDialog = false"
          >
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn
            class="apex-launch-repair-command"
            color="primary"
            variant="flat"
            prepend-icon="mdi-lightning-bolt"
            :disabled="isBusy || powerSelection.length === 0"
            :loading="phase === 'repairing'"
            @click="repairPower"
          >
            {{ t('apexLaunchRepair.powerRun', {count: powerSelection.length}) }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="resetDialog" max-width="560" :persistent="resettingConfig">
      <v-card class="apex-launch-repair-dialog">
        <v-card-title>{{ t('apexLaunchRepair.reset.title') }}</v-card-title>
        <v-card-text>
          <p>{{ t('apexLaunchRepair.reset.description') }}</p>
          <v-alert type="warning" variant="tonal" density="compact" class="mt-4">
            {{ t('apexLaunchRepair.reset.scope') }}
          </v-alert>
          <p class="mt-3 text-medium-emphasis">{{ t('apexLaunchRepair.reset.history') }}</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            class="apex-launch-repair-command"
            prepend-icon="mdi-close"
            :disabled="resettingConfig"
            @click="resetDialog = false"
          >
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn
            class="apex-launch-repair-command"
            color="warning"
            variant="flat"
            prepend-icon="mdi-restore-alert"
            :loading="resettingConfig"
            @click="resetApexConfig"
          >
            {{ t('apexLaunchRepair.reset.confirm') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      :model-value="externalDialogAction !== null"
      max-width="560"
      @update:model-value="value => { if (!value) externalDialogAction = null; }"
    >
      <v-card v-if="externalDialogAction" class="apex-launch-repair-dialog">
        <v-card-title>{{ actionLabel(externalDialogAction) }}</v-card-title>
        <v-card-text>
          <p>{{ t(`apexLaunchRepair.external.${externalDialogAction}.${target?.launcher ?? 'steam'}`) }}</p>
          <v-alert type="info" variant="tonal" density="compact" class="mt-4">
            {{ t('apexLaunchRepair.external.notLocalSuccess') }}
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            class="apex-launch-repair-command"
            prepend-icon="mdi-close"
            @click="externalDialogAction = null"
          >
            {{ t('common.close') }}
          </v-btn>
          <template v-if="externalDialogAction === 'open_gpu_vendor_help'">
            <v-btn
              class="apex-launch-repair-command"
              variant="tonal"
              @click="openGpuVendorSupport('amd')"
            >
              AMD
            </v-btn>
            <v-btn
              class="apex-launch-repair-command"
              color="primary"
              variant="flat"
              @click="openGpuVendorSupport('intel')"
            >
              Intel
            </v-btn>
          </template>
          <v-btn
            v-else
            class="apex-launch-repair-command"
            color="primary"
            variant="flat"
            prepend-icon="mdi-open-in-new"
            @click="openExternalDestination"
          >
            {{ t('apexLaunchRepair.external.open') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-main>
</template>

<style scoped>
.apex-launch-repair-window {
  --alr-gutter: 28px;
  --alr-title-col: 204px;
  --alr-status-col: 96px;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  color: rgba(var(--v-theme-on-surface), 0.9);
  background: rgb(var(--v-theme-background));
  letter-spacing: 0;
}

.apex-launch-repair-window__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: var(--app-layer-raised);
}

/* Account strip */
.apex-launch-repair-account {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  min-height: 44px;
  gap: 8px;
  padding: 4px var(--alr-gutter);
  border-bottom: 1px solid var(--app-border);
}

.apex-launch-repair-account__icon {
  color: rgba(var(--v-theme-on-surface), 0.5);
}

.apex-launch-repair-account__label {
  flex: 1 1 auto;
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 12px;
}

.apex-launch-repair-account__selector {
  width: min(300px, 46vw);
  flex: 0 1 300px;
}

.apex-launch-repair-banner {
  flex: 0 0 auto;
  margin: 12px var(--alr-gutter) 0 !important;
  border-radius: var(--app-radius-sm) !important;
  font-size: 12px;
  line-height: 1.5;
}

.apex-launch-repair-inline-action.v-btn {
  min-height: var(--app-control-height-compact) !important;
  height: var(--app-control-height-compact) !important;
  padding-inline: 8px !important;
  border-radius: var(--app-radius-sm) !important;
  letter-spacing: 0;
  text-transform: none;
}

/* Hero: progress ring, stage copy and the primary action */
.apex-launch-repair-hero {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: 68px minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 22px var(--alr-gutter) 18px;
}

.apex-launch-repair-hero__ring {
  display: grid;
  place-items: center;
}

.apex-launch-repair-hero__badge {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 50%;
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.14);
  transition: color var(--app-motion-fast) var(--app-ease-standard),
    background-color var(--app-motion-fast) var(--app-ease-standard);
}

.apex-launch-repair-hero--success .apex-launch-repair-hero__badge {
  color: rgb(var(--v-theme-success));
  background: rgba(var(--v-theme-success), 0.14);
}

.apex-launch-repair-hero--warning .apex-launch-repair-hero__badge {
  color: rgb(var(--v-theme-warning));
  background: rgba(var(--v-theme-warning), 0.14);
}

.apex-launch-repair-hero__copy {
  min-width: 0;
}

.apex-launch-repair-hero h1,
.apex-launch-repair-hero p {
  margin: 0;
}

.apex-launch-repair-hero h1 {
  color: rgba(var(--v-theme-on-surface), 0.94);
  font-size: 19px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.apex-launch-repair-hero p {
  margin-top: 5px;
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.apex-launch-repair-hero__hint {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 2px !important;
  color: rgba(var(--v-theme-on-surface), 0.46) !important;
}

.apex-launch-repair-hero__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.apex-launch-repair-hero-action.v-btn {
  min-width: 96px;
  min-height: var(--app-control-height-action) !important;
  height: var(--app-control-height-action) !important;
  padding-inline: 16px !important;
  border-radius: var(--app-radius-sm) !important;
  font-size: 13px;
  letter-spacing: 0;
  text-transform: none;
}

/* Thin progress track under the hero */
.apex-launch-repair-track {
  flex: 0 0 auto;
  height: 2px;
  margin: 0 var(--alr-gutter);
  overflow: hidden;
  background: var(--app-border-strong);
}

.apex-launch-repair-track__fill {
  display: block;
  height: 100%;
  transition: width 240ms var(--app-ease-standard);
}

/* Check table */
.apex-launch-repair-checks {
  flex: 1 1 auto;
  min-height: 0;
  padding: 8px 0 16px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.apex-launch-repair-result-summary {
  margin: 4px var(--alr-gutter) 8px !important;
  border-radius: var(--app-radius-sm) !important;
  font-size: 12px;
  line-height: 1.5;
}

.apex-launch-repair-result-items {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 12px;
  margin-top: 5px;
}

.apex-launch-repair-result-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 1.4;
}

.apex-launch-repair-result-item small {
  color: rgba(var(--v-theme-on-surface), 0.62);
}

.apex-launch-repair-check,
.apex-launch-repair-healthy-toggle {
  display: grid;
  grid-template-columns: var(--alr-title-col) minmax(0, 1fr) var(--alr-status-col);
  align-items: center;
  column-gap: 20px;
  min-height: 40px;
  padding: 6px var(--alr-gutter);
}

.apex-launch-repair-check {
  align-items: start;
  padding-block: 10px;
  transition: background-color var(--app-motion-fast) var(--app-ease-standard);
}

.apex-launch-repair-check .apex-launch-repair-check__status {
  min-height: 18px;
}

.apex-launch-repair-check--active {
  background: rgba(var(--v-theme-primary), 0.06);
}

.apex-launch-repair-check h2,
.apex-launch-repair-check p {
  margin: 0;
}

.apex-launch-repair-check__title {
  min-width: 0;
  color: rgba(var(--v-theme-on-surface), 0.9);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.apex-launch-repair-check__detail {
  min-width: 0;
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.apex-launch-repair-check--healthy .apex-launch-repair-check__title {
  color: rgba(var(--v-theme-on-surface), 0.72);
}

.apex-launch-repair-check--healthy .apex-launch-repair-check__detail {
  color: rgba(var(--v-theme-on-surface), 0.46);
}

.apex-launch-repair-check__status {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
}

.apex-launch-repair-check__status--checking {
  color: rgb(var(--v-theme-primary));
}

.apex-launch-repair-check__status--pass,
.apex-launch-repair-check__status--info {
  color: rgba(var(--v-theme-on-surface), 0.72);
}

.apex-launch-repair-check__status--warning {
  color: rgb(var(--v-theme-warning));
}

.apex-launch-repair-check__status--error {
  color: rgb(var(--v-theme-error));
}

.apex-launch-repair-healthy-toggle {
  width: 100%;
  border: 0;
  color: rgba(var(--v-theme-on-surface), 0.72);
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.apex-launch-repair-healthy-toggle__label {
  display: flex;
  grid-column: 1 / 3;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 500;
}

.apex-launch-repair-healthy-toggle__label::before {
  content: '';
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--v-theme-success));
}

.apex-launch-repair-healthy-toggle .apex-launch-repair-check__status {
  grid-column: 3;
}

.apex-launch-repair-healthy-toggle:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.6);
  outline-offset: -2px;
}

/* Power repairs dialog */
.apex-launch-repair-power__title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.apex-launch-repair-power__hint {
  margin: 0 0 10px;
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.apex-launch-repair-power .apex-launch-repair-check__actions {
  margin-top: 0;
}

.apex-launch-repair-action__source {
  color: rgba(var(--v-theme-on-surface), 0.42) !important;
  white-space: pre-line;
}

/* Repairs nested under a check, aligned with the description column */
.apex-launch-repair-check__actions {
  display: grid;
  grid-column: 2 / 4;
  margin-top: 8px;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-layer-muted);
}

.apex-launch-repair-action {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  min-height: 44px;
  gap: 8px;
  padding: 5px 10px 5px 6px;
  cursor: pointer;
  transition: background-color var(--app-motion-fast) var(--app-ease-standard);
}

.apex-launch-repair-action__checkbox.v-selection-control {
  flex: 0 0 auto;
  grid-area: auto;
  grid-column: 1;
}

.apex-launch-repair-action + .apex-launch-repair-action {
  border-top: 1px solid var(--app-border);
}

.apex-launch-repair-action__checkbox :deep(.v-selection-control) {
  min-height: var(--app-control-height-compact);
}

.apex-launch-repair-action__checkbox :deep(.v-selection-control__wrapper) {
  width: var(--app-control-height-compact);
  height: var(--app-control-height-compact);
}

.apex-launch-repair-action__copy {
  display: flex;
  grid-column: 2;
  min-width: 0;
  flex-direction: column;
}

.apex-launch-repair-action__copy strong {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.apex-launch-repair-action__copy small {
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 11px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.apex-launch-repair-action__badges {
  display: flex;
  grid-column: 3;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 4px;
}

.apex-launch-repair-check__direct-actions {
  display: flex;
  grid-column: 2 / 4;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.apex-launch-repair-command.v-btn {
  min-height: var(--app-control-height-action) !important;
  height: var(--app-control-height-action) !important;
  padding-inline: 11px !important;
  border-radius: var(--app-radius-sm) !important;
  letter-spacing: 0;
  text-transform: none;
}

.apex-launch-repair-dialog.v-card {
  border-radius: var(--app-radius-md);
}

.apex-launch-repair-dialog :deep(.v-card-title) {
  font-size: 15px;
  font-weight: 680;
  line-height: 1.4;
}

.apex-launch-repair-dialog :deep(.v-card-text) {
  font-size: 12px;
  line-height: 1.55;
}

.apex-launch-repair-dialog :deep(.v-alert) {
  border-radius: var(--app-radius-sm);
}

@media (hover: hover) {
  .apex-launch-repair-check:hover,
  .apex-launch-repair-healthy-toggle:hover,
  .apex-launch-repair-action:hover {
    background: var(--app-hover);
  }

  .apex-launch-repair-check--active:hover {
    background: rgba(var(--v-theme-primary), 0.08);
  }
}

@media (max-width: 820px) {
  .apex-launch-repair-window {
    --alr-gutter: 18px;
    --alr-title-col: 176px;
  }

  .apex-launch-repair-hero {
    grid-template-columns: 68px minmax(0, 1fr);
  }

  .apex-launch-repair-hero__actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}
</style>
