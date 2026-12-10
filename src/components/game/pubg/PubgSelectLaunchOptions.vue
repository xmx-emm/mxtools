<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {getPubgLogsFolderPath} from '@/ipc/commands.ts';
import {openPath} from '@tauri-apps/plugin-opener';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import PubgLaunchOptionsConfig from '@/data/pubg_launch_options_config.ts';
import {isSteamLaunchOptionsImpl, SteamLaunchOptionsImpl} from '@/types/steam.ts';
import {usePubgStore} from '@/stores/game/pubg.ts';
import OptionHelpButton from '@/components/game/common/OptionHelpButton.vue';
import PubgNumberInput from '@/components/game/pubg/common/PubgNumberInput.vue';
import ResolutionPreset from '@/components/game/common/ResolutionPreset.vue';
import FpsPreset from '@/components/game/common/FPSPreset.vue';

const {t} = useI18n();
const pubg_store = usePubgStore();
const toast = useToast();

function translatePubgLaunchOptionText(key?: string) {
  if (!key) return '';
  if (key.startsWith('pubgLaunchOptions.')) return t(key);
  return key;
}

const listWrapRef = ref<HTMLElement | null>(null);
const lockedListHeight = ref<number | null>(null);

watch(
  () => pubg_store.is_start_loading,
  (loading) => {
    if (loading) {
      lockedListHeight.value = listWrapRef.value?.offsetHeight ?? null;
    } else {
      lockedListHeight.value = null;
    }
  },
);

const listWrapStyle = computed(() =>
  lockedListHeight.value != null ? { minHeight: `${lockedListHeight.value}px` } : undefined,
);

function graphicsPreviewTokens(item: SteamLaunchOptionsImpl): string {
  const mode = String(pubg_store.settings_config.graphics_api || 'dx11');
  const sub = item.parameters?.find((p) => p.identifier === mode);
  if (!sub) return '';
  if (sub.default_parameter) return sub.default_parameter;
  const par = sub.parameter;
  if (Array.isArray(par)) return par[0] ?? '';
  return typeof par === 'string' ? par : '';
}

function getParameterPreview(item: SteamLaunchOptionsImpl): string {
  if (item.identifier === 'skip_intro') {
    return pubg_store.skip_intro_movies_disabled
      ? t('pubgLaunchOptions.ui.skipIntroDisabled')
      : t('pubgLaunchOptions.ui.skipIntroEnabled');
  }
  if (item.identifier === 'max_mem' || item.parameter === '-maxMem=X') {
    return `-maxMem=${pubg_store.max_mem}`;
  }
  if (item.identifier === 'refresh_rate' || item.parameter === '-refresh X') {
    return `-refresh ${pubg_store.refresh_rate}`;
  }
  if (item.identifier === 'forced_resolution' || item.parameter === '-ResX=W -ResY=H') {
    return `-ResX=${pubg_store.res_width} -ResY=${pubg_store.res_height}`;
  }
  if (
    item.identifier === 'view_distance_scale' ||
    item.parameter === '+r.ViewDistanceScale=X'
  ) {
    return `+r.ViewDistanceScale=${pubg_store.view_distance_scale}`;
  }
  if (item.identifier === 'window') {
    return String(pubg_store.settings_config.window || '');
  }
  if (item.identifier === 'graphics_api' && item.parameters) {
    return graphicsPreviewTokens(item);
  }
  if (item.is_combination_parameters && item.parameters) {
    return item.parameters
      .map((p) => p.parameter)
      .filter((v): v is string => typeof v === 'string' && v.length > 0)
      .join(' ');
  }
  if (typeof item.parameter === 'string') return item.parameter;
  if (Array.isArray(item.parameter)) {
    const key = item.identifier ?? item.name;
    const override = (pubg_store.parameter_overrides as Record<string, string[]>)?.[key];
    if (override && override.length > 0) return override.join(' ');
    if (typeof item.default_parameter === 'string') return item.default_parameter;
    return item.parameter.join(' ');
  }
  return item.description ? translatePubgLaunchOptionText(item.description) : '';
}

function parameterInfoClass(item: SteamLaunchOptionsImpl): string {
  if (item.identifier === 'skip_intro' && pubg_store.skip_intro_movies_disabled) {
    return 'parameter_info_active';
  }
  return '';
}

function windowModeBtnValue(p: SteamLaunchOptionsImpl): string {
  const par = p.parameter;
  if (typeof par === 'string') return par;
  if (Array.isArray(par) && par.length > 0 && typeof par[0] === 'string') return par[0];
  return '';
}

async function openPubgLogsFolder() {
  try {
    const path = await getPubgLogsFolderPath();
    await openPath(path);
  } catch (e) {
    toast.error(String(e));
  }
}

async function toggleSkipIntroMovies() {
  try {
    await pubg_store.set_skip_intro_movies_disabled(!pubg_store.skip_intro_movies_disabled);
  } catch (e) {
    toast.error(String(e));
  }
}

function onSkipIntroItemClick(e: Event) {
  e.preventDefault();
  e.stopPropagation();
  // 不阻塞 UI，实际 await 在 toggleSkipIntroMovies 内部处理异常
  void toggleSkipIntroMovies();
}

const maxMemDisplayProxy = computed({
  get: () => pubg_store.max_mem_display_value,
  set: (value: number | string) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return;
    pubg_store.set_max_mem_from_display(n);
  },
});
</script>

<template>
  <div ref="listWrapRef" class="h-100 min-height-0" :style="listWrapStyle">
  <v-list
    v-model:selected="pubg_store.options_selection"
    select-strategy="leaf"
    class="rounded-0 pubg-options-list h-100 min-height-0"
    style="overflow-y: auto"
  >
    <template v-for="raw in PubgLaunchOptionsConfig" :key="typeof raw === 'string' ? raw : raw.name">
      <template v-if="isSteamLaunchOptionsImpl(raw)">
        <v-list-item
          :value="raw"
          @click="raw.identifier === 'skip_intro' ? onSkipIntroItemClick($event) : undefined"
          v-tooltip="{ text: t('pubgLaunchOptions.ui.rightClickTip'), location: 'bottom', openDelay: '800' }"
          @contextmenu.prevent="pubg_store.showTip(raw)"
        >
          <template #default="{isSelected}">
            <v-expand-transition>
            <div v-if="isSelected" class="d-flex flex-row align-center w-100 flex-wrap gap-1 launch-option-expand-body">
              <template v-if="raw.identifier === 'window' && raw.parameters">
                <v-btn-toggle
                  v-model="pubg_store.settings_config.window"
                  class="game-page-segmented-toggle"
                  color="primary"
                  variant="text"
                  density="compact"
                  border
                  divided
                  @click.stop=""
                  @mousedown.stop=""
                >
                  <v-btn
                    v-for="p in raw.parameters"
                    :key="p.name"
                    size="small"
                    :value="windowModeBtnValue(p)"
                  >
                    {{ translatePubgLaunchOptionText(p.name) }}
                  </v-btn>
                </v-btn-toggle>
              </template>

              <template v-else-if="raw.identifier === 'graphics_api' && raw.parameters">
                <v-btn-toggle
                  v-model="pubg_store.settings_config.graphics_api"
                  class="game-page-segmented-toggle"
                  color="primary"
                  variant="text"
                  density="compact"
                  border
                  divided
                  @click.stop=""
                  @mousedown.stop=""
                >
                  <v-btn
                    v-for="p in raw.parameters"
                    :key="p.identifier ?? p.name"
                    size="small"
                    :value="p.identifier"
                  >
                    {{ translatePubgLaunchOptionText(p.name) }}
                  </v-btn>
                </v-btn-toggle>
              </template>

              <template v-else-if="raw.identifier === 'max_mem' || raw.parameter === '-maxMem=X'">
                <span class="input_inline_label">{{ t('pubgLaunchOptions.ui.maxMemLabel') }}</span>
                <PubgNumberInput
                  v-model="maxMemDisplayProxy"
                  :step="pubg_store.max_mem_display_step"
                  :min="pubg_store.max_mem_unit === 'gb' ? 0.5 : 512"
                  :max="pubg_store.max_mem_display_max"
                />
                <v-btn-toggle
                  v-model="pubg_store.max_mem_unit"
                  class="game-page-segmented-toggle"
                  color="primary"
                  variant="text"
                  density="compact"
                  border
                  divided
                  @click.stop=""
                  @mousedown.stop=""
                >
                  <v-btn size="small" value="mb">MB</v-btn>
                  <v-btn size="small" value="gb">GB</v-btn>
                </v-btn-toggle>
              </template>

              <template v-else-if="raw.identifier === 'refresh_rate' || raw.parameter === '-refresh X'">
                <div class="d-flex align-center flex-grow-1" style="min-width: 0">
                  <span class="input_inline_label">{{ t('pubgLaunchOptions.ui.refreshLabel') }}</span>
                  <PubgNumberInput v-model="pubg_store.refresh_rate" />
                </div>
                <div class="preset_tail">
                  <FpsPreset
                    v-model="pubg_store.refresh_rate"
                    unit-label="Hz"
                  />
                </div>
              </template>

              <template
                v-else-if="raw.identifier === 'forced_resolution' || raw.parameter === '-res W H'"
              >
                <div class="d-flex align-center flex-grow-1" style="min-width: 0">
                  <span class="input_inline_label">{{ t('pubgLaunchOptions.ui.widthLabel') }}</span>
                  <PubgNumberInput v-model="pubg_store.res_width" />
                  <span class="input_inline_label">{{ t('pubgLaunchOptions.ui.heightLabel') }}</span>
                  <PubgNumberInput v-model="pubg_store.res_height" />
                </div>
                <div class="preset_tail">
                  <ResolutionPreset
                    :width="pubg_store.res_width"
                    :height="pubg_store.res_height"
                    @update:width="pubg_store.res_width = $event"
                    @update:height="pubg_store.res_height = $event"
                  />
                </div>
              </template>

              <template
                v-else-if="
                  raw.identifier === 'view_distance_scale' ||
                    raw.parameter === '+r.ViewDistanceScale=X'
                "
              >
                <span class="input_inline_label">{{ t('pubgLaunchOptions.ui.viewDistanceLabel') }}</span>
                <PubgNumberInput
                  v-model="pubg_store.view_distance_scale"
                  :step="0.1"
                  :min="0.5"
                  :max="1"
                />
              </template>
            </div>
            </v-expand-transition>
          </template>

          <template #title>
            <div class="d-flex flex-row align-center w-100 min-width-0">
              <p class="pubg-title-text">{{ translatePubgLaunchOptionText(raw?.name) }}</p>
              <OptionHelpButton @help="pubg_store.showTip(raw)"/>
              <v-spacer />
              <p class="parameter_info text-truncate" :class="parameterInfoClass(raw)">
                {{ getParameterPreview(raw) }}
              </p>
            </div>
          </template>

          <template #subtitle>
            <div
              v-if="raw.identifier === 'verbose_log'"
              class="d-flex flex-row align-center w-100 min-width-0 pubg-subtitle-row"
            >
              <p class="pubg-subtitle-text flex-grow-1 text-truncate">{{ translatePubgLaunchOptionText(raw?.description) }}</p>
              <v-btn
                icon
                variant="text"
                size="small"
                density="compact"
                class="flex-shrink-0"
                :title="t('pubgLaunchOptions.ui.openLogsFolder')"
                :aria-label="t('pubgLaunchOptions.ui.openLogsFolder')"
                @click.stop="openPubgLogsFolder"
              >
                <v-icon size="20">mdi-folder-outline</v-icon>
              </v-btn>
            </div>
            <p v-else>{{ raw?.description ? translatePubgLaunchOptionText(raw.description) : '' }}</p>
          </template>

          <template v-if="raw.identifier === 'skip_intro'" #prepend>
            <v-list-item-action start class="pubg-prepend-action">
              <template v-if="raw.identifier === 'skip_intro'">
                <v-progress-circular
                  v-if="pubg_store.is_skip_intro_movies_loading"
                  :size="20"
                  style="margin: 0 0"
                  transition="scroll-x-transition"
                  indeterminate
                />
                <v-btn
                  v-else
                  class="skip-intro-action-btn"
                  color="primary"
                  variant="flat"
                  density="compact"
                  icon
                  :title="pubg_store.skip_intro_movies_disabled ? t('pubgLaunchOptions.ui.restoreIntroTip') : t('pubgLaunchOptions.ui.disableIntroTip')"
                  :aria-label="pubg_store.skip_intro_movies_disabled ? t('pubgLaunchOptions.ui.restoreIntroTip') : t('pubgLaunchOptions.ui.disableIntroTip')"
                  @click.stop="toggleSkipIntroMovies"
                >
                  <v-icon size="20">
                    {{ pubg_store.skip_intro_movies_disabled ? 'mdi-restore' : 'mdi-folder-remove-outline' }}
                  </v-icon>
                </v-btn>
              </template>

            </v-list-item-action>
          </template>

          <template v-if="raw.identifier !== 'skip_intro'" #append="{ isSelected, select }">
            <v-list-item-action end class="pubg-option-switch" @click.stop="" @mousedown.stop="">
              <v-switch
                :model-value="isSelected"
                color="primary"
                density="compact"
                inset
                hide-details
                :aria-label="translatePubgLaunchOptionText(raw.name)"
                @update:model-value="(v: boolean | null) => select(!!v)"
              />
            </v-list-item-action>
          </template>
        </v-list-item>
        <v-divider inset />
      </template>
      <template v-else>
        <v-list-subheader class="pubg-category px-4">
          <div class="pubg-category-inner">
            <span class="pubg-category-text">{{ t(raw) }}</span>
          </div>
        </v-list-subheader>
      </template>
    </template>
  </v-list>
  </div>
</template>

<style scoped>
.pubg-title-text {
  font-size: 15px;
  margin: 0;
  flex-shrink: 0;
}

.pubg-subtitle-row {
  margin: 0;
}

.pubg-subtitle-text {
  font-size: 13px;
  margin: 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* 右侧参数预览：与 Apex 启动项一致的等宽小标签。 */
.parameter_info {
  flex: 0 1 auto;
  min-width: 0;
  margin: 0 0 0 12px;
  padding: 1px 8px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
  border-radius: 4px;
  background: rgba(var(--v-theme-on-surface), 0.04);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-size: 11.5px;
  line-height: 18px;
}

.parameter_info_active,
.pubg-options-list :deep(.v-list-item--active) .parameter_info {
  border-color: rgba(var(--v-theme-primary), 0.35);
  background: rgba(var(--v-theme-primary), 0.08);
  color: rgb(var(--v-theme-primary));
}

.input_inline_label {
  font-size: 13px;
  color: rgba(var(--v-theme-on-surface), var(--v-high-emphasis-opacity));
  margin-right: 4px;
  margin-left: 4px;
  flex-shrink: 0;
}

.pubg-options-list {
  padding: 0;
}

.preset_tail {
  min-width: 112px;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
}

.pubg-category {
  position: sticky;
  top: 0;
  z-index: 6;
  min-height: 30px;
  margin-top: 0;
  padding-top: 0;
  padding-bottom: 0;
  background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}

.pubg-category-inner {
  width: 100%;
  display: flex;
  align-items: center;
  min-height: 30px;
}

.pubg-category-text {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: rgba(var(--v-theme-on-surface), 0.75);
  white-space: nowrap;
}

.skip-intro-action-btn {
  width: var(--app-control-height-compact);
  height: var(--app-control-height-compact);
  min-width: var(--app-control-height-compact);
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.skip-intro-action-btn :deep(.v-btn__content) {
  width: 100%;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.pubg-prepend-action {
  width: 40px;
  min-width: 40px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pubg-option-switch {
  margin-inline-start: 8px;
}

.pubg-option-switch :deep(.v-switch .v-selection-control) {
  min-height: 28px;
}

.launch-option-expand-body {
  min-width: 0;
  align-items: center;
}

:deep(.v-expand-transition-enter-active),
:deep(.v-expand-transition-leave-active) {
  transition-duration: var(--app-motion-base);
  transition-timing-function: var(--app-ease-standard);
}

.launch-option-expand-body :deep(.game-page-segmented-toggle) {
  width: max-content;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}

@media (max-width: 760px) {
  .launch-option-expand-body {
    flex-direction: column;
    align-items: stretch;
    gap: 8px !important;
  }

  .launch-option-expand-body :deep(.game-page-segmented-toggle) {
    align-self: flex-start;
  }

  .parameter_info {
    max-width: 100%;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .preset_tail {
    min-width: 0;
    justify-content: flex-start;
  }
}
</style>
