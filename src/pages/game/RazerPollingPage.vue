<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref} from 'vue';
import {storeToRefs} from 'pinia';
import {useRazerGameScanStore} from '@/stores/razer_game_scan.ts';
import {listen, type UnlistenFn} from '@tauri-apps/api/event';
import {open} from '@tauri-apps/plugin-dialog';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import BackgroundAutostartSwitch from '@/components/settings/BackgroundAutostartSwitch.vue';
import RazerPollingRateControl from '@/components/game/razer/RazerPollingRateControl.vue';
import LocalGameIcon from '@/components/game/razer/LocalGameIcon.vue';
import {
  probeRazerPolling,
  restoreRazerPollingRate,
  scanInstalledGames,
  setRazerPollingRate,
  verifyRazerPollingCapabilities,
} from '@/ipc/commands.ts';
import {ipcErrorKey} from '@/ipc/error.ts';
import {useBackgroundRuntimeStore} from '@/stores/background_runtime.ts';
import {useIsStoreBuild} from '@/utils/app_info.ts';
import type {
  RazerBackgroundConfig,
  RazerBackgroundGame,
} from '@/types/background_runtime.ts';
import type {InstalledGame} from '@/types/game_scan.ts';
import type {RazerPollingStatus} from '@/types/razer_polling.ts';
import {
  createManualGame,
  hasModelPreset,
  isDismissedGame,
  MANUAL_GAME_ID_PREFIX,
  mergeScannedGame,
  recordVerifiedModelPreset,
  removeGame,
  syncConnectedDeviceProfiles,
  verifiedRatesForStatus,
} from '@/utils/razer_polling_config.ts';
import {cloneRazerBackgroundConfig} from '@/utils/background_runtime.ts';
import {createRazerStatusRefresh} from '@/utils/razer_status_refresh.ts';
import {confirm} from '@/utils/app_confirmation.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

const {t, te} = useI18n();
const toast = useToast();
const runtime = useBackgroundRuntimeStore();
// A Run-key autostart cannot target an MSIX package.
const isStoreBuild = useIsStoreBuild();
const statuses = ref<RazerPollingStatus[]>([]);
const selectedDeviceId = ref<string | null>(null);
const config = ref<RazerBackgroundConfig>({
  enabled: false,
  deviceProfiles: {},
  modelPresets: {},
  games: [],
});
const loading = ref(false);
const applying = ref(false);
const {scanReport, showOtherGames, otherSearch, scanning} = storeToRefs(useRazerGameScanStore());
const feedback = ref('');
const manualDialog = ref(false);
const manualName = ref('');
const manualExecutables = ref<string[]>([]);
const verifyDialogDeviceId = ref<string | null>(null);
let unlistenStatus: UnlistenFn | undefined;
let disposed = false;
let saveQueue: Promise<unknown> = Promise.resolve();
let saveRevision = 0;
let statusRevision = 0;
const statusRefresh = createRazerStatusRefresh(probeRazerPolling, value => { statuses.value = value; });

const connected = computed(() => statuses.value.filter(status => status.available));
const selectedStatus = computed(() => connected.value.find(
  status => status.device.deviceId === selectedDeviceId.value,
) ?? connected.value[0] ?? null);
const selectedProfile = computed(() => selectedStatus.value
  ? config.value.deviceProfiles[selectedStatus.value.device.deviceId]
  : null);
const configuredIds = computed(() => new Set(config.value.games.map(game => game.id)));
const otherGames = computed(() => {
  const query = otherSearch.value.trim().toLocaleLowerCase();
  return (scanReport.value?.games ?? [])
    .filter(game => (!game.isShooter || isDismissedGame(config.value, game.logicalId))
      && !configuredIds.value.has(game.logicalId))
    .filter(game => !query || game.name.toLocaleLowerCase().includes(query));
});
const rateOptions = computed(() => selectedStatus.value
  ? verifiedRatesForStatus(config.value, selectedStatus.value)
  : []);
const selectedHasModelPreset = computed(() => selectedStatus.value
  ? hasModelPreset(config.value, selectedStatus.value)
  : false);
const verifyDialogStatus = computed(() => statuses.value.find(
  status => status.device.deviceId === verifyDialogDeviceId.value,
) ?? null);

function errorMessage(error: unknown) {
  const key = ipcErrorKey(error);
  return key && te(key) ? t(key) : String(error);
}

function ensureDeviceProfiles() {
  const changed = syncConnectedDeviceProfiles(config.value, statuses.value);
  if (!connected.value.some(status => status.device.deviceId === selectedDeviceId.value)) {
    selectedDeviceId.value = connected.value[0]?.device.deviceId ?? null;
  }
  return changed;
}

async function persistConfig() {
  const revision = ++saveRevision;
  const draft = cloneRazerBackgroundConfig(config.value);
  const pending = saveQueue.then(async () => {
    const previousStatusRevision = statusRevision;
    try {
      const result = await runtime.configureRazer(draft);
      if (revision === saveRevision && previousStatusRevision === statusRevision && result) {
        statuses.value = result.statuses;
        ensureDeviceProfiles();
      }
      return true;
    } catch (error) {
      if (revision === saveRevision && runtime.snapshot) {
        config.value = cloneRazerBackgroundConfig(runtime.snapshot.config.razer);
      }
      feedback.value = errorMessage(error);
      return false;
    }
  });
  saveQueue = pending;
  return pending;
}

async function refreshDevices() {
  if (!isTauriRuntime || loading.value) return;
  const previousConfig = cloneRazerBackgroundConfig(config.value);
  const previousEventRevision = statusRefresh.eventRevision;
  loading.value = true;
  feedback.value = '';
  try {
    if (await statusRefresh.refresh()
      && ensureDeviceProfiles() && config.value.enabled) await persistConfig();
  } catch (error) {
    if (previousEventRevision === statusRefresh.eventRevision) config.value = previousConfig;
    feedback.value = errorMessage(error);
  } finally {
    loading.value = false;
  }
}

async function setRate(deviceId: string, rateHz: number) {
  if (applying.value || loading.value) return;
  applying.value = true;
  feedback.value = '';
  try {
    const result = await setRazerPollingRate(deviceId, rateHz);
    const status = statuses.value.find(item => item.device.deviceId === deviceId);
    if (status) status.currentRateHz = result.currentRateHz;
    toast.success(t('razerPolling.applied', {rate: result.currentRateHz}));
  } catch (error) {
    await refreshDevices();
    feedback.value = errorMessage(error);
  } finally {
    applying.value = false;
  }
}

async function restore(deviceId: string) {
  if (applying.value || loading.value) return;
  applying.value = true;
  feedback.value = '';
  try {
    const result = await restoreRazerPollingRate(deviceId);
    const status = statuses.value.find(item => item.device.deviceId === deviceId);
    if (status) status.currentRateHz = result.currentRateHz;
    toast.success(t('razerPolling.restored', {rate: result.currentRateHz}));
  } catch (error) {
    // A failed restore may leave the device at an unknown rate; re-read it
    // like setRate does so the page does not keep showing a stale value.
    await refreshDevices();
    feedback.value = errorMessage(error);
  } finally {
    applying.value = false;
  }
}

function requestCapabilitiesVerification(deviceId: string) {
  verifyDialogDeviceId.value = deviceId;
}

async function verifyCapabilities() {
  const deviceId = verifyDialogDeviceId.value;
  if (!deviceId || applying.value) return;
  verifyDialogDeviceId.value = null;
  const previousConfig = cloneRazerBackgroundConfig(config.value);
  const targetStatus = statuses.value.find(item => item.device.deviceId === deviceId) ?? null;
  applying.value = true;
  feedback.value = '';
  try {
    const result = await verifyRazerPollingCapabilities(deviceId);
    const safelyRestored = Boolean(targetStatus)
      && result.complete
      && !result.faulted
      && !result.possiblyChanged
      && result.restoredRateHz !== null;
    if (targetStatus) {
      targetStatus.supportedRatesHz = result.supportedRatesHz;
      targetStatus.currentRateHz = result.restoredRateHz ?? targetStatus.currentRateHz;
      targetStatus.faulted = result.faulted;
      targetStatus.possiblyChanged = result.possiblyChanged;
      targetStatus.lastError = safelyRestored ? null : result.stoppedReason;
    }
    if (!safelyRestored
      || !targetStatus
      || !recordVerifiedModelPreset(config.value, targetStatus, result.supportedRatesHz)) {
      feedback.value = t('razerPolling.capabilitiesNotRecorded');
      return;
    }
    if (!await persistConfig()) return;
    toast.success(t('razerPolling.capabilitiesVerified', {
      model: targetStatus.device.name,
      rate: result.highestConfirmedRateHz ?? '-',
    }));
  } catch (error) {
    config.value = previousConfig;
    feedback.value = errorMessage(error);
  } finally {
    applying.value = false;
  }
}

function addOrRefreshScannedGame(game: InstalledGame, userEdited: boolean) {
  mergeScannedGame(config.value, game, statuses.value, userEdited);
}

async function scanGames() {
  if (!isTauriRuntime || scanning.value) return;
  scanning.value = true;
  feedback.value = '';
  try {
    scanReport.value = await scanInstalledGames();
    for (const game of scanReport.value.games.filter(item => item.isShooter)) {
      addOrRefreshScannedGame(game, false);
    }
    await persistConfig();
  } catch (error) {
    feedback.value = errorMessage(error);
  } finally {
    scanning.value = false;
  }
}

async function chooseExecutable() {
  if (!isTauriRuntime) return null;
  const selected = await open({
    multiple: false,
    filters: [{name: t('razerPolling.executable'), extensions: ['exe']}],
  });
  return typeof selected === 'string' ? selected : null;
}

async function addScannedGame(game: InstalledGame) {
  addOrRefreshScannedGame(game, true);
  await persistConfig();
}

async function attachExecutable(game: RazerBackgroundGame) {
  const executable = await chooseExecutable();
  if (!executable) return;
  if (!game.matchers.some(matcher => matcher.executable?.toLocaleLowerCase()
    === executable.toLocaleLowerCase())) {
    game.matchers.push({executable, packageFamilyName: null, source: 'manual'});
  }
  game.enabled = true;
  game.userEdited = true;
  await persistConfig();
}

function markGameEdited(game: RazerBackgroundGame) {
  game.userEdited = true;
  void persistConfig().catch(error => {
    feedback.value = errorMessage(error);
  });
}

async function requestRemoveGame(game: RazerBackgroundGame) {
  const accepted = await confirm(t('razerPolling.removeGameConfirm', {name: game.name}), {
    title: t('razerPolling.removeGameTitle'),
    kind: 'warning',
    confirmText: t('razerPolling.removeGame'),
  });
  if (!accepted || !removeGame(config.value, game.id)) return;
  await persistConfig();
}

function setGameRate(game: RazerBackgroundGame, rateHz: number) {
  if (!selectedDeviceId.value) return;
  game.deviceRatesHz[selectedDeviceId.value] = rateHz;
  markGameEdited(game);
}

function updateIdleRate(rateHz: number) {
  if (!selectedProfile.value) return;
  selectedProfile.value.idleRateHz = rateHz;
  void persistConfig().catch(error => {
    feedback.value = errorMessage(error);
  });
}

function openManualDialog() {
  manualName.value = '';
  manualExecutables.value = [];
  manualDialog.value = true;
}

async function addManualExecutable() {
  const executable = await chooseExecutable();
  if (executable && !manualExecutables.value.includes(executable)) {
    manualExecutables.value.push(executable);
  }
}

async function saveManualGame() {
  const name = manualName.value.trim();
  if (!name || !manualExecutables.value.length) return;
  const id = `${MANUAL_GAME_ID_PREFIX}${Date.now().toString(36)}-${config.value.games.length}`;
  config.value.games.push(createManualGame(
    id, name, manualExecutables.value, statuses.value, config.value,
  ));
  manualDialog.value = false;
  await persistConfig();
}

async function toggleAutomatic(value: boolean | null) {
  config.value.enabled = value ?? false;
  await persistConfig();
}

onMounted(async () => {
  if (!isTauriRuntime) return;
  try {
    const unlisten = await listen<RazerPollingStatus[]>('razer-polling-status-changed', ({payload}) => {
      statusRevision += 1;
      statusRefresh.onEvent(payload);
      ensureDeviceProfiles();
    });
    if (disposed) { unlisten(); return; }
    unlistenStatus = unlisten;
    const snapshot = runtime.snapshot ?? await runtime.refresh();
    if (snapshot) config.value = cloneRazerBackgroundConfig(snapshot.config.razer);
    await refreshDevices();
  } catch (error) {
    feedback.value = errorMessage(error);
  }
});

onUnmounted(() => {
  disposed = true;
  unlistenStatus?.();
});
</script>

<template>
  <div class="app-page razer-polling-page">
    <header class="app-page__header razer-page-header">
      <div class="app-page__heading">
        <div class="app-page__eyebrow">{{ t('game.eyebrow') }}</div>
        <h1 class="app-page__title">
          {{ t('razerPolling.title') }}
        </h1>
        <p class="app-page__subtitle">{{ t('razerPolling.subtitle') }}</p>
      </div>
      <div class="razer-page-actions">
        <v-btn
          size="small"
          variant="tonal"
          prepend-icon="mdi-radar"
          :loading="scanning"
          :disabled="!isTauriRuntime"
          @click="scanGames"
        >
          {{ t('razerPolling.scanGames') }}
        </v-btn>
        <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="openManualDialog">
          {{ t('razerPolling.manualAdd') }}
        </v-btn>
      </div>
    </header>

    <div class="app-page__scroll">
      <main class="app-page__content razer-page-content">
        <RazerPollingRateControl
          :statuses="statuses"
          :selected-device-id="selectedDeviceId"
          :recorded-rates-hz="rateOptions"
          :model-preset-recorded="selectedHasModelPreset"
          :loading="loading"
          :applying="applying"
          @refresh="refreshDevices"
          @select-device="selectedDeviceId = $event"
          @set-rate="setRate"
          @restore="restore"
          @verify="requestCapabilitiesVerification"
        />

        <section class="razer-background app-section">
          <header>
            <div>
              <h2>{{ t('razerPolling.backgroundTitle') }}</h2>
              <p>{{ t('razerPolling.backgroundHint') }}</p>
            </div>
            <v-switch
              :model-value="config.enabled"
              color="primary"
              density="compact"
              hide-details
              :disabled="!connected.length || applying"
              @update:model-value="toggleAutomatic"
            />
          </header>
          <p v-if="config.enabled && selectedStatus" class="razer-auto-status" role="status">
            {{ selectedStatus.faulted ? t('razerPolling.faulted')
              : selectedStatus.activeProfileId
                ? t('razerPolling.autoGame', {
                  name: config.games.find(game => game.id === selectedStatus?.activeProfileId)?.name ?? selectedStatus.activeProfileId,
                  rate: selectedStatus.currentRateHz ?? '-',
                })
                : t('razerPolling.autoDesktop', {rate: selectedStatus.currentRateHz ?? '-'}) }}
          </p>
          <div v-if="isStoreBuild === false" class="razer-autostart-row">
            <BackgroundAutostartSwitch compact />
          </div>
          <div v-if="selectedProfile" class="razer-idle-rate">
            <span>{{ t('razerPolling.idleRate') }}</span>
            <v-select
              :model-value="selectedProfile.idleRateHz"
              :items="rateOptions"
              density="compact"
              variant="outlined"
              hide-details
              @update:model-value="updateIdleRate"
            />
          </div>
        </section>

        <section class="razer-games">
          <header class="razer-section-heading">
            <div>
              <h2>{{ t('razerPolling.gameProfiles') }}</h2>
              <p>{{ t('razerPolling.gameProfilesHint') }}</p>
            </div>
            <span>{{ config.games.length }}</span>
          </header>

          <div v-if="config.games.length" class="razer-game-list">
            <article v-for="game in config.games" :key="game.id" class="razer-game-row">
              <v-switch
                :model-value="game.enabled"
                color="primary"
                density="compact"
                hide-details
                :aria-label="t('razerPolling.toggleGame', {name: game.name})"
                @update:model-value="game.enabled = $event ?? false; markGameEdited(game)"
              />
              <div class="razer-game-copy">
                <div class="razer-game-name">
                  <LocalGameIcon :paths="game.matchers.flatMap(matcher => matcher.executable ? [matcher.executable] : [])" />
                  <strong>{{ game.name }}</strong>
                </div>
              </div>
              <div class="razer-game-meta">
                <div class="razer-game-meta-col">
                  <span>
                    {{ game.matchers.length
                      ? t('razerPolling.matcherCount', {count: game.matchers.length})
                      : t('razerPolling.executableRequired') }}
                  </span>
                  <span v-if="selectedDeviceId && selectedProfile && game.deviceRatesHz[selectedDeviceId] === selectedProfile.idleRateHz">
                    {{ t('razerPolling.sameAsDesktop') }}
                  </span>
                </div>
              </div>
              <v-select
                v-if="game.matchers.length && selectedDeviceId"
                class="razer-game-rate"
                :model-value="game.deviceRatesHz[selectedDeviceId]"
                :items="rateOptions"
                :label="t('razerPolling.gameRate')"
                density="compact"
                variant="outlined"
                hide-details
                @update:model-value="setGameRate(game, $event)"
              />
              <v-btn
                v-else-if="!game.matchers.length"
                class="razer-game-executable"
                size="small"
                variant="tonal"
                prepend-icon="mdi-file-plus-outline"
                @click="attachExecutable(game)"
              >
                {{ t('razerPolling.addExecutable') }}
              </v-btn>
              <v-btn
                class="razer-game-remove"
                size="small"
                variant="text"
                icon="mdi-delete-outline"
                :aria-label="t('razerPolling.removeGameNamed', {name: game.name})"
                :title="t('razerPolling.removeGame')"
                @click="requestRemoveGame(game)"
              />
            </article>
          </div>
          <p v-else class="razer-empty">{{ t('razerPolling.noProfiles') }}</p>
        </section>

        <section v-if="scanReport" class="razer-scan-results">
          <div class="razer-source-statuses">
            <span
              v-for="source in scanReport.sources"
              :key="source.source"
              :class="`razer-source--${source.status}`"
              :title="source.errors.map(error => error.message).join('\n')"
            >
              {{ t(`razerPolling.sources.${source.source}`) }} · {{ t(`razerPolling.sourceStatus.${source.status}`) }}
            </span>
          </div>
          <button class="razer-other-toggle" type="button" @click="showOtherGames = !showOtherGames">
            <v-icon :icon="showOtherGames ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="17" />
            <span>{{ t('razerPolling.otherGames', {count: otherGames.length}) }}</span>
          </button>
          <div v-if="showOtherGames" class="razer-other-games">
            <v-text-field
              v-model="otherSearch"
              class="app-search-field"
              prepend-inner-icon="mdi-magnify"
              :placeholder="t('razerPolling.searchOtherGames')"
              density="compact"
              variant="outlined"
              hide-details
              clearable
            />
            <article v-for="game in otherGames" :key="game.logicalId" class="razer-other-row">
              <LocalGameIcon :paths="game.matchers.filter(matcher => matcher.kind === 'executablePath').map(matcher => matcher.value)" />
              <div>
                <strong>{{ game.name }}</strong>
                <span>{{ game.sources.map(source => t(`razerPolling.sources.${source}`)).join(' · ') }}</span>
              </div>
              <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="addScannedGame(game)">
                {{ t('common.add') }}
              </v-btn>
            </article>
            <p v-if="!otherGames.length" class="razer-empty">{{ t('razerPolling.noOtherGames') }}</p>
          </div>
        </section>

        <v-alert v-if="feedback" type="warning" variant="tonal" density="compact">
          {{ feedback }}
        </v-alert>
      </main>
    </div>

    <v-dialog
      :model-value="verifyDialogDeviceId !== null"
      max-width="520"
      @update:model-value="value => { if (!value) verifyDialogDeviceId = null; }"
    >
      <v-card class="razer-verify-dialog">
        <v-card-item>
          <template #prepend>
            <span class="razer-verify-dialog__icon">
              <v-icon icon="mdi-shield-check-outline" size="22" />
            </span>
          </template>
          <v-card-title>{{ t('razerPolling.verifyCapabilities') }}</v-card-title>
          <v-card-subtitle v-if="verifyDialogStatus">
            {{ verifyDialogStatus.device.name }}
          </v-card-subtitle>
        </v-card-item>
        <v-card-text>
          <p class="razer-verify-dialog__copy">
            {{ t('razerPolling.verifyCapabilitiesConfirm') }}
          </p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" prepend-icon="mdi-close" @click="verifyDialogDeviceId = null">
            {{ t('common.cancel') }}
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            prepend-icon="mdi-check"
            :disabled="!verifyDialogStatus"
            @click="verifyCapabilities"
          >
            {{ t('common.confirm') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="manualDialog" max-width="560">
      <v-card>
        <v-card-title>{{ t('razerPolling.manualAdd') }}</v-card-title>
        <v-card-text class="razer-manual-form">
          <v-text-field v-model="manualName" :label="t('razerPolling.gameName')" />
          <div class="razer-manual-files">
            <div v-for="(path, index) in manualExecutables" :key="path">
              <span :title="path">{{ path }}</span>
              <v-btn
                class="mx-compact-icon-button"
                icon="mdi-close"
                size="small"
                variant="text"
                :aria-label="t('common.remove')"
                @click="manualExecutables.splice(index, 1)"
              />
            </div>
          </div>
          <v-btn variant="tonal" prepend-icon="mdi-file-plus-outline" @click="addManualExecutable">
            {{ t('razerPolling.addExecutable') }}
          </v-btn>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="manualDialog = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!manualName.trim() || !manualExecutables.length" @click="saveManualGame">
            {{ t('common.add') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.razer-polling-page { container: workspace / inline-size; }
.razer-page-header { align-items: center; }
.razer-page-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.razer-page-actions .v-btn { min-height: var(--app-control-height-action); height: var(--app-control-height-action); border-radius: var(--app-radius-sm); letter-spacing: 0; text-transform: none; }
.razer-page-content { display: grid; gap: var(--app-space-5); padding-bottom: var(--app-space-6); }
.razer-background { overflow: hidden; }
.razer-background > header, .razer-section-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px; }
.razer-background h2, .razer-section-heading h2 { margin: 0; font-size: 14px; font-weight: 680; line-height: 1.35; }
.razer-background p, .razer-section-heading p { margin: 4px 0 0; color: rgba(var(--v-theme-on-surface), .6); font-size: 12px; line-height: 1.5; }
.razer-autostart-row { border-top: 1px solid var(--app-border); }
.razer-auto-status { margin: 0; padding: 0 16px 12px; color: rgb(var(--v-theme-primary)); font-size: 12px; }
.razer-autostart-row :deep(.background-autostart--compact) { min-width: 0; padding: 8px 16px; box-sizing: border-box; }
.razer-idle-rate { display: grid; grid-template-columns: minmax(0, 1fr) 180px; align-items: center; gap: 16px; min-height: 58px; padding: 8px 16px; border-top: 1px solid var(--app-border); font-size: 12px; }
.razer-games, .razer-scan-results { overflow: hidden; border: 1px solid var(--app-border); border-radius: var(--app-radius-lg); background: var(--app-layer-raised); box-shadow: var(--app-shadow-sm); }
.razer-section-heading > span { color: rgba(var(--v-theme-on-surface), .45); font-size: 11px; }
.razer-game-list, .razer-other-games { border-top: 1px solid var(--app-border); }
.razer-game-row { display: grid; grid-template-columns: 42px minmax(0, 1fr) minmax(0, 280px) 180px 28px; align-items: center; gap: 12px; min-height: 68px; padding: 9px 16px; }
.razer-game-remove { grid-column: 5; }
.razer-game-row + .razer-game-row, .razer-other-row + .razer-other-row { border-top: 1px solid rgba(var(--v-border-color), .075); }
.razer-game-copy, .razer-other-row > div { display: flex; flex-direction: column; min-width: 0; gap: 3px; }
.razer-game-name { display: flex; align-items: center; gap: 8px; }
.razer-game-meta { display: flex; align-items: center; justify-content: flex-end; min-width: 0; }
.razer-game-meta-col { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; gap: 2px; }
.razer-other-row > div { flex: 1; }
.razer-game-copy strong, .razer-other-row strong { overflow-wrap: anywhere; font-size: 13px; font-weight: 640; }
.razer-other-row span { color: rgba(var(--v-theme-on-surface), .56); font-size: 11px; line-height: 1.4; }
.razer-game-meta span { max-width: 100%; overflow: hidden; color: rgba(var(--v-theme-on-surface), .48); font-size: 11px; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
.razer-source-statuses { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 16px; }
.razer-source-statuses > span { padding: 3px 7px; border: 1px solid var(--app-border); border-radius: var(--app-radius-sm); color: rgba(var(--v-theme-on-surface), .56); font-size: 11px; }
.razer-source--partial, .razer-source--failed { color: rgb(var(--v-theme-warning)) !important; }
.razer-other-toggle { display: flex; align-items: center; width: 100%; min-height: 42px; gap: 7px; padding: 0 16px; border: 0; border-top: 1px solid var(--app-border); color: inherit; background: transparent; font: inherit; font-size: 12px; cursor: pointer; }
.razer-other-toggle:hover { background: var(--app-hover); }
.razer-other-games > .app-search-field { margin: 12px 16px; max-width: 360px; }
.razer-other-row { display: flex; align-items: center; justify-content: space-between; min-height: 54px; gap: 14px; padding: 8px 16px; }
.razer-empty { margin: 0; padding: 18px 16px; color: rgba(var(--v-theme-on-surface), .56); font-size: 12px; }
.razer-verify-dialog { border: 1px solid var(--app-border); border-radius: var(--app-radius-md) !important; }
.razer-verify-dialog__icon { display: grid; width: 36px; height: 36px; place-items: center; border-radius: var(--app-radius-sm); color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), .1); }
.razer-verify-dialog__copy { margin: 0; color: rgba(var(--v-theme-on-surface), .72); font-size: 12px; line-height: 1.65; }
.razer-manual-form { display: grid; gap: 12px; }
.razer-manual-files { display: grid; max-height: 180px; overflow-y: auto; }
.razer-manual-files > div { display: flex; align-items: center; min-width: 0; gap: 8px; border-bottom: 1px solid var(--app-border); }
.razer-manual-files span { flex: 1; min-width: 0; overflow: hidden; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
@container workspace (max-width: 680px) {
  .razer-page-header { align-items: flex-start; flex-direction: column; }
  .razer-page-actions { justify-content: flex-start; }
  .razer-game-row { grid-template-columns: 42px minmax(0, 1fr); }
  .razer-game-meta { grid-column: 2; justify-content: flex-start; overflow: hidden; }
  .razer-game-rate { grid-column: 2; width: 100%; }
  .razer-game-executable { grid-column: 2; justify-self: start; }
  .razer-game-remove { grid-column: 2; justify-self: start; }
  .razer-idle-rate { grid-template-columns: 1fr; }
}
</style>
