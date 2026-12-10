<script setup lang="ts">


import {computed, ref, watch} from 'vue';
import {ApexFilterEnum} from '@/enum.ts';
import {useI18n} from 'vue-i18n';
import ApexLaunchOptionsConfig from '@/data/apex_launch_options_config.ts';
import {isSteamLaunchOptionsImpl, SteamLaunchOptionsImpl} from '@/types/steam.ts';
import OptionHelpButton from '@/components/game/common/OptionHelpButton.vue';
import ApexLanguage from '@/components/game/apex/launch/language/ApexLanguage.vue';
import ApexForcedResolutionPreset from '@/components/game/apex/launch/preset/ApexForcedResolutionPreset.vue';
import ApexAspectPreset from '@/components/game/apex/launch/preset/ApexAspectPreset.vue';
import ApexFpsPreset from '@/components/game/apex/launch/preset/ApexFpsPreset.vue';
import ApexNumberInput from '@/components/game/apex/common/ApexNumberInput.vue';
import {useApexStore} from '@/stores/game/apex.ts';
import {useSettingsStore} from '@/stores/settings.ts';
import ApexLobbyFpsPreset from '@/components/game/apex/launch/preset/ApexLobbyFpsPreset.vue';
import ApexFilter from '@/components/game/apex/launch/ApexFilter.vue';
import ApexListItemBadges from '@/components/game/apex/common/ApexListItemBadges.vue';
import ApexCustomLaunchOptions from '@/components/game/apex/launch/ApexCustomLaunchOptions.vue';

const apex_store = useApexStore();
const settings_store = useSettingsStore();
const { t } = useI18n();

const listWrapRef = ref<HTMLElement | null>(null);
const lockedListHeight = ref<number | null>(null);

watch(
  () => apex_store.is_start_loading,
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

/** 搜索时同时匹配 zh-CN / en-US 文案(与当前界面语言无关) */
const SEARCH_MATCH_LOCALES = ['zh-CN', 'en-US'] as const;

function translateApexLaunchOptionText(key?: string) {
  if (!key) return '';
  if (key.startsWith('apexLaunchOptions.') || key.startsWith('apexVideoConfig.')) return t(key);
  return key;
}

function bilingualSearchText(key?: string): string {
  if (!key) return '';
  if (!key.startsWith('apexLaunchOptions.') && !key.startsWith('apexVideoConfig.')) return key;
  return SEARCH_MATCH_LOCALES.map((loc) => t(key, { locale: loc })).join(' ');
}

function parameterTooltipText(pi: SteamLaunchOptionsImpl) {
  const raw = pi.requirement_description || pi.description || pi.identifier;
  return translateApexLaunchOptionText(
    typeof raw === 'string' ? raw : undefined
  );
}

function launchOptionKey(pi: SteamLaunchOptionsImpl): string {
  if (pi.name) return pi.name;
  if (typeof pi.parameter === 'string') return pi.parameter;
  if (Array.isArray(pi.parameter)) return pi.parameter.join('|');
  return '';
}

function launchOptionValue(pi: SteamLaunchOptionsImpl): string {
  if (pi.default_parameter) return pi.default_parameter;
  if (Array.isArray(pi.parameter)) return pi.parameter.join(' ');
  return pi.parameter ?? '';
}

/**
 * 检查前置条件
 */
function checkRequirement(item: SteamLaunchOptionsImpl): boolean {
  if (item?.requirement) {
    if (typeof item.requirement === 'string') {
      return apex_store.launch_options.includes(item.requirement);
    } else if (typeof item.requirement === 'object') {
      for (const r of item.requirement) {
        if (apex_store.launch_options.includes(r)) {
          return true;
        }
      }
    } else if (typeof item.requirement === 'function') {
      return item.requirement();
    }
  }
  return false;
}


const is_download_button_danger = computed(() => {
  const color = String(apex_store.download_language_button_color || '').toLowerCase();
  return color === 'red' || color === 'error';
});

/** 语音包图标随状态切换：需要下载时为下载图标，就绪时为对勾，其余为信息图标。 */
const voice_pack_icon = computed(() => {
  if (is_download_button_danger.value) {
    return {icon: 'mdi-download', title: t('apexLaunchOptions.ui.voicePackRequired')};
  }
  if (String(apex_store.download_language_button_color || '').toLowerCase() === 'success') {
    return {icon: 'mdi-check-circle', title: t('apexLaunchOptions.ui.voicePackReady')};
  }
  return {icon: 'mdi-information-outline', title: t('apexLaunchOptions.ui.voicePackManage')};
});

function open_miles_language_download_help() {
  apex_store.open_miles_auto_download();
}

function check_item(item: SteamLaunchOptionsImpl) {
  // 用户勾选 is_new 选项时,记录为已见过,下次启动不再显示 NEW
  if (item?.is_new && item?.identifier) {
    settings_store.markApexNewItemSeen(item.identifier);
  }
}

watch(
  () => [apex_store.is_enabled_miles_language, apex_store.language] as const,
  () => {
    apex_store.update_download_language_button_color();
  },
);

type ApexConfigRow = SteamLaunchOptionsImpl | string;

function itemSearchHaystack(item: SteamLaunchOptionsImpl): string {
  const chunks: string[] = [
    bilingualSearchText(item.name),
    item.description ? bilingualSearchText(item.description) : '',
  ];
  if (item.identifier) {
    chunks.push(item.identifier);
  }
  if (item.default_parameter) {
    chunks.push(item.default_parameter);
  }
  if (typeof item.parameter === 'string') {
    chunks.push(item.parameter);
  } else if (Array.isArray(item.parameter)) {
    chunks.push(...item.parameter);
  }
  if (item.parameters) {
    for (const sub of item.parameters) {
      chunks.push(itemSearchHaystack(sub));
    }
  }
  return chunks.join(' ').toLowerCase();
}

function matchesItemSearch(item: SteamLaunchOptionsImpl, q: string): boolean {
  if (!q) return true;
  return itemSearchHaystack(item).includes(q);
}

/** 当前锁帧只使用 +fps_max；兼容仍可能存在于内存中的旧 -freq 组合值。 */
function isFpsCapSetting(value: unknown): boolean {
  return typeof value === 'string' && value.includes('+fps_max X');
}

function splitConfigIntoGroups(config: ApexConfigRow[]): { categoryKey: string; items: SteamLaunchOptionsImpl[] }[] {
  const groups: { categoryKey: string; items: SteamLaunchOptionsImpl[] }[] = [];
  let categoryKey: string | null = null;
  let items: SteamLaunchOptionsImpl[] = [];
  for (const row of config) {
    if (!isSteamLaunchOptionsImpl(row)) {
      if (categoryKey !== null) {
        groups.push({ categoryKey, items });
      }
      categoryKey = row;
      items = [];
    } else {
      items.push(row);
    }
  }
  if (categoryKey !== null) {
    groups.push({ categoryKey, items });
  }
  return groups;
}

const displayedLaunchOptions = computed((): ApexConfigRow[] => {
  const q = (apex_store.filter_search ?? '').trim().toLowerCase();
  /** 有搜索关键词时按「全部」范围检索(含仅「常用」下隐藏的项) */
  const normalOnly = !q && apex_store.filter_type === ApexFilterEnum.normal;
  const groups = splitConfigIntoGroups(ApexLaunchOptionsConfig as ApexConfigRow[]);
  const out: ApexConfigRow[] = [];

  for (const { categoryKey, items } of groups) {
    const typeFiltered = items.filter(
      (item) => !(normalOnly && item.hide_in_normal_filter)
    );
    let visibleItems: SteamLaunchOptionsImpl[];
    if (!q) {
      visibleItems = typeFiltered;
    } else if (bilingualSearchText(categoryKey).toLowerCase().includes(q)) {
      visibleItems = typeFiltered;
    } else {
      visibleItems = typeFiltered.filter((item) => matchesItemSearch(item, q));
    }
    if (visibleItems.length === 0) {
      continue;
    }
    out.push(categoryKey);
    out.push(...visibleItems);
  }
  return out;
});
</script>

<template>
  <div class="d-flex flex-column h-100 min-height-0">
    <ApexFilter/>
    <v-expand-transition>
      <ApexCustomLaunchOptions v-if="apex_store.filter_type === ApexFilterEnum.all"/>
    </v-expand-transition>
    <div ref="listWrapRef" class="flex-grow-1 min-height-0" :style="listWrapStyle">
    <v-list
      v-model:selected="apex_store.options_selection"
      select-strategy="leaf"
      class="rounded-0 apex-options-list h-100 min-height-0"
      style="overflow-y: auto"
    >
      <TransitionGroup
        name="apex-filter-list"
        tag="div"
        class="apex-filter-list"
      >
      <div
        v-for="item in displayedLaunchOptions"
        :key="isSteamLaunchOptionsImpl(item) ? launchOptionKey(item) : item"
        class="apex-filter-entry"
        :class="{'apex-category-entry': !isSteamLaunchOptionsImpl(item)}"
      >
        <template v-if="isSteamLaunchOptionsImpl(item)">
          <div class="apex-list-item-wrap" :title="item?.description ? undefined : t('apexLaunchOptions.ui.rightClickTip')">
          <v-list-item :value="item" @click="check_item(item)"
                       @contextmenu.prevent="apex_store.showTip(<SteamLaunchOptionsImpl>item)"
          >
            <!--中间的内容-->
            <template v-slot:default="{isSelected}">
              <v-expand-transition>
              <div
                v-if="isSelected"
                class="d-flex flex-row align-center w-100 selected_item_row launch-option-expand-body"
                style="align-content: center; text-align: center"
              >
                <!--多参数-->
                <template v-if="item?.parameters && item.identifier && !item?.is_combination_parameters">
                  <v-btn-toggle
                    v-model:model-value="apex_store.settings_config[item.identifier]"
                    v-if="isSelected"
                    density="compact"
                    color="primary"
                    variant="text"
                    class="apex-parameter-toggle game-page-segmented-toggle"
                    :class="{ 'apex-fps-toggle': item.identifier === 'fps' }"
                    :style="{maxHeight: 'var(--app-control-height-compact)'}"
                    border
                    divided>
                    <template v-if="item?.identifier === 'miles_language'">
                      <!--配音设置-->
                      <ApexLanguage/>
                      <br/>
                    </template>
                    <template
                      v-else-if="item.identifier && apex_store.settings_config[item.identifier]"
                    >
                      <!--item.parameters-->
                      <v-btn
                        v-for="pi in item.parameters"
                        :key="launchOptionKey(pi)"
                        size="small"
                        :title="(pi?.requirement_description && !checkRequirement(pi)) ? parameterTooltipText(pi) : undefined"
                        :value="launchOptionValue(pi)"
                        @click.stop="apex_store.settings_config[item.identifier] = launchOptionValue(pi)"
                      >
                        {{ translateApexLaunchOptionText(pi.name) }}
                      </v-btn>
                    </template>
                    <template v-else>{{ t('apex.launchOptionUnavailable') }}</template>
                  </v-btn-toggle>
                  <template v-if="item?.identifier === 'miles_language'">
                    <v-spacer/>
                    <v-btn
                      class="voice-pack-status-btn"
                      icon
                      variant="text"
                      density="compact"
                      :color="apex_store.download_language_button_color"
                      :class="{ 'warning-red-text-edge-animate': is_download_button_danger }"
                      :title="voice_pack_icon.title"
                      :aria-label="voice_pack_icon.title"
                      @click.stop="open_miles_language_download_help"
                      @mousedown.stop=""
                      @mouseup.stop=""
                      @pointerdown.stop=""
                    >
                      <v-icon :icon="voice_pack_icon.icon" size="18"/>
                    </v-btn>
                  </template>
                </template>

                <template v-if="item?.identifier=== 'forced_resolution'">
                  <!--强制分辨率-->
                  <div
                    style="max-height: var(--app-control-height-compact); font-size: 11px; color: rgba(135,135,135,0.82)"
                    class="d-flex flex-row align-center">
                    <span class="input_inline_label">{{ t('apexLaunchOptions.ui.widthLabel') }}</span>
                    <ApexNumberInput v-model="apex_store.width"/>
                    <span/>
                    <span class="input_inline_label">{{ t('apexLaunchOptions.ui.heightLabel') }}</span>
                    <ApexNumberInput v-model="apex_store.height"/>
                  </div>
                  <v-spacer/>
                  <div
                    class="preset_tail"
                    @click.stop=""
                    @mousedown.stop=""
                    @mouseup.stop=""
                    @pointerdown.stop=""
                  >
                    <ApexForcedResolutionPreset/>
                  </div>
                </template>
                <template v-else-if="item?.identifier == 'fps'">
                  <!--fps-->
                  <div
                    v-if="isFpsCapSetting(apex_store.settings_config[item.identifier])"
                    class="d-flex apex-fps-input"
                    style="flex: 1; max-height: var(--app-control-height-compact)"
                  >
                    <ApexNumberInput v-model="apex_store.fps"/>
                    <v-spacer/>
                    <div
                      class="preset_tail"
                      @click.stop=""
                      @mousedown.stop=""
                      @mouseup.stop=""
                      @pointerdown.stop=""
                    >
                      <ApexFpsPreset/>
                    </div>
                  </div>
                </template>
                <template v-else-if="item?.identifier == 'lobby_max_fps'">
                  <!--大厅Fps-->
                  <ApexNumberInput v-model="apex_store.lobby_max_fps"/>
                  <v-spacer/>
                  <div
                    class="preset_tail"
                    @click.stop=""
                    @mousedown.stop=""
                    @mouseup.stop=""
                    @pointerdown.stop=""
                  >
                    <ApexLobbyFpsPreset/>
                  </div>
                </template>
                <template v-else-if="item?.identifier == 'letterbox_aspect'">
                  <!--比例-->
                  <div class="letterbox_aspect_inline">
                    <div class="letterbox_aspect_field">
                    <span
                      class="letterbox_aspect_label"
                      :title="t('apexLaunchOptions.ui.aspectGoalLabel')"
                    >
                      {{ t('apexLaunchOptions.ui.aspectGoalLabel') }}
                    </span>
                      <ApexNumberInput v-model="apex_store.mat_letterbox_aspect_goal" :step="0.1"/>
                    </div>
                    <div class="letterbox_aspect_field">
                    <span
                      class="letterbox_aspect_label"
                      :title="t('apexLaunchOptions.ui.aspectMinLabel')"
                    >
                      {{ t('apexLaunchOptions.ui.aspectMinLabel') }}
                    </span>
                      <ApexNumberInput v-model="apex_store.mat_letterbox_aspect_min" :min="1" :max="2" :step="0.1"/>
                    </div>

                  </div>
                  <v-spacer/>
                  <div
                    class="preset_tail"
                    @click.stop=""
                    @mousedown.stop=""
                    @mouseup.stop=""
                    @pointerdown.stop=""
                  >
                    <ApexAspectPreset/>
                  </div>
                </template>
              </div>
              </v-expand-transition>
            </template>

            <!--抬头-->
            <template v-slot:title>
              <div class="d-flex flex-row align-center">
                <p class="apex-option-title">{{ translateApexLaunchOptionText(item?.name) }}</p>
                <OptionHelpButton @help="apex_store.showTip(<SteamLaunchOptionsImpl>item)"/>
                <ApexListItemBadges :uncommon="!!item.hide_in_normal_filter"/>
                <v-chip
                  v-if="item.is_new && !settings_store.apexNewItemsSeen.includes(item.identifier ?? '')"
                  color="error"
                  size="x-small"
                  variant="flat"
                  class="ml-2 apex-new-chip"
                >
                  NEW
                </v-chip>
                <v-spacer></v-spacer>
                <!--参数信息放在右上角的-->
                <p class="parameter_info apex-param-code text-truncate">
                  <!--先看哈是不是大厅的参数,这个排前面-->
                  <template v-if="item.identifier === 'lobby_max_fps'">
                    +lobby_max_fps {{ apex_store.lobby_max_fps }}
                  </template>
                  <!--强制分辨率-->
                  <template v-else-if="item.identifier === 'forced_resolution'">
                    -width {{ apex_store.width }} -height {{ apex_store.height }}
                  </template>
                  <!--跳过开场动画-->
                  <template v-else-if="item.identifier === 'skip_intro_animation'">
                    -novid -dev
                  </template>
                  <!--比例-->
                  <template v-else-if="item?.identifier == 'letterbox_aspect'">
                    +mat_letterbox_aspect_min {{ apex_store.mat_letterbox_aspect_min }}
                    +mat_letterbox_aspect_goal {{ apex_store.mat_letterbox_aspect_goal }}
                  </template>
                  <!--fov_scale-->
                  <template v-else-if="item?.identifier == 'fov_scale'">
                    <template v-if="apex_store.active_apex_account?.kind === 'steam'">
                      +cl_fovScale "1.7"
                    </template>
                    <template v-else>
                      +cl_fovScale 1.7
                    </template>
                  </template>
                  <!--替换fps的X   应为 +fps_max X 或 +fps_max unlimited-->
                  <template v-else-if="item.identifier === 'fps'">
                    <template v-if="isFpsCapSetting(apex_store.settings_config[item.identifier])">
                      +fps_max {{ String(apex_store.fps) }}
                    </template>
                    <template v-else>
                      {{ apex_store.settings_config[item.identifier] }}
                    </template>
                  </template>
                  <!--只有单个参数的时候直接显示输入的参数-->
                  <template v-else-if="item?.parameter">{{ item.default_parameter || item.parameter }}</template>
                  <!---->
                  <template v-else-if="item?.parameters && item?.identifier && item?.is_combination_parameters">
                    {{ item.parameters?.map((i) => i.parameter).join(' ') }}
                  </template>
                  <!--有多个参数的时候取看是那个值用来显示如 window,fps,miles_language -->
                  <template v-else-if="item?.parameters && item?.identifier">
                    {{ apex_store.settings_config[item?.identifier] }}
                  </template>
                </p>
              </div>
            </template>

            <!--右侧开关-->
            <template v-slot:append="{ isSelected, select }">
              <v-list-item-action end class="apex-option-switch" @click.stop="" @mousedown.stop="">
                <v-switch
                  :model-value="isSelected"
                  color="primary"
                  density="compact"
                  inset
                  hide-details
                  :aria-label="translateApexLaunchOptionText(item?.name)"
                  @update:model-value="(v: boolean | null) => select(!!v)"
                />
              </v-list-item-action>
            </template>

            <!--子标题-->
            <template v-slot:subtitle>
              <v-tooltip
                v-if="item?.description"
                location="bottom start"
                :open-delay="400"
                max-width="420"
              >
                <template #activator="{ props: tipProps }">
                  <p class="apex-option-desc" v-bind="tipProps">{{ translateApexLaunchOptionText(item.description) }}</p>
                </template>
                <div class="apex-option-tip">
                  <p class="apex-option-tip__desc">{{ translateApexLaunchOptionText(item.description) }}</p>
                  <p class="apex-option-tip__hint">{{ t('apexLaunchOptions.ui.rightClickTip') }}</p>
                </div>
              </v-tooltip>
            </template>

          </v-list-item>
          </div>
          <v-divider class="apex-option-divider"></v-divider>
        </template>
        <template v-else>
          <v-list-subheader class="apex-category px-4">
            <div class="apex-category-inner">
              <span class="apex-category-text">{{ t(item) }}</span>
            </div>
          </v-list-subheader>
        </template>
      </div>
      </TransitionGroup>
    </v-list>
    </div>
  </div>
</template>

<style scoped>
.min-height-0 {
  min-height: 0;
}

.apex-option-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0;
  white-space: nowrap;
}

.apex-option-desc {
  font-size: 12px;
  line-height: 1.45;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  /* 单行省略，完整说明在悬停卡片里，右键仍可看详细参数。 */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.apex-option-tip__desc {
  margin: 0;
  white-space: normal;
  line-height: 1.5;
}

.apex-option-tip__hint {
  margin: 6px 0 0;
  font-size: 11px;
  opacity: 0.7;
}

:deep(.apex-new-chip.v-chip) {
  height: 16px;
  padding-inline: 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

/* 右侧参数预览：等宽小标签，过长时省略而不是被裁切。 */
.parameter_info {
  flex: 0 1 auto;
  min-width: 0;
  margin-inline-start: 12px;
  padding: 1px 8px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
  border-radius: 4px;
  background: rgba(var(--v-theme-on-surface), 0.04);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-size: 11.5px;
  line-height: 18px;
}

.apex-options-list :deep(.v-list-item--active) .parameter_info {
  border-color: rgba(var(--v-theme-primary), 0.35);
  background: rgba(var(--v-theme-primary), 0.08);
  color: rgb(var(--v-theme-primary));
}

.apex-option-divider {
  margin-inline: 16px;
  opacity: 0.08;
}

.apex-options-list :deep(.v-list-item) {
  padding-block: 7px;
  min-height: 52px;
}

.apex-options-list :deep(.v-list-item) {
  padding-inline-start: 20px;
}

.apex-option-switch {
  align-self: flex-start;
  margin-inline-start: 8px;
}

.apex-option-switch :deep(.v-switch .v-selection-control) {
  min-height: 28px;
}

/* 输入框前的行内标签（宽/高、宽高比等）共用同一字号与颜色。 */
.input_inline_label,
.letterbox_aspect_label {
  font-size: 13px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.preset_tail {
  display: flex;
  justify-content: flex-end;
}

.apex-list-item-wrap {
  position: relative;
}

.apex-options-list {
  padding: 0;
}

/* 固定内容块的上边界，避免 v-expand-transition 改变高度时标题随之漂移。 */
.apex-options-list :deep(.v-list-item__content) {
  align-self: flex-start;
}

.apex-filter-list {
  position: relative;
  min-height: 100%;
}

.apex-filter-entry {
  width: 100%;
}

.apex-filter-list-move,
.apex-filter-list-enter-active,
.apex-filter-list-leave-active {
  transition:
    opacity var(--app-motion-base) var(--app-ease-standard),
    transform var(--app-motion-base) var(--app-ease-standard);
}

.apex-filter-list-enter-from,
.apex-filter-list-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.apex-filter-list-leave-active {
  position: absolute;
}

.apex-category-entry {
  position: sticky;
  top: 0;
  z-index: 6;
  background: rgb(var(--v-theme-surface));
}

.apex-category {
  min-height: 34px;
  margin-top: 0;
  padding-top: 0;
  padding-bottom: 0;
  background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}

.apex-category-inner {
  width: 100%;
  display: flex;
  align-items: center;
  min-height: 34px;
  gap: 8px;
  padding-top: 0;
  padding-bottom: 0;
}


.apex-category-text {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  white-space: nowrap;
}

.voice-pack-status-btn {
  width: var(--app-control-height-compact);
  height: var(--app-control-height-compact);
  min-width: var(--app-control-height-compact);
}

.letterbox_aspect_inline {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

.letterbox_aspect_field {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  /* 按内容宽度布局，只有空间真的不够时才收缩并省略标签。 */
  flex: 0 1 auto;
}

.letterbox_aspect_label {
  display: inline-block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selected_item_row {
  min-width: 0;
  overflow: hidden;
}

.apex-fps-input {
  min-width: 0;
  margin-inline-start: 6px;
}

.apex-parameter-toggle {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}

:deep(.apex-parameter-toggle .v-btn-group) {
  max-width: 100%;
  min-width: 0;
  flex-wrap: wrap;
}

:deep(.apex-parameter-toggle .v-btn) {
  min-width: 0;
  max-width: 100%;
}

:deep(.apex-fps-toggle.v-btn-group) {
  align-items: center;
}

:deep(.apex-fps-toggle .v-btn) {
  min-height: var(--game-page-control-height) !important;
  height: var(--game-page-control-height) !important;
  padding-block: 0 !important;
}

:deep(.apex-fps-toggle .v-btn .v-btn__content) {
  line-height: 1.2 !important;
}

/* 活动态悬停时不要叠加第二层 overlay，避免文字出现一次性的亮度闪变。 */
:deep(.apex-fps-toggle .v-btn--active:hover > .v-btn__overlay) {
  opacity: var(--v-activated-opacity) !important;
}

/* 行本身也是 active 控件，悬停时不要再叠加一层亮度，避免标题文字看起来变粗。 */
.apex-options-list :deep(.v-list-item--active:hover > .v-list-item__overlay) {
  opacity: var(--v-activated-opacity) !important;
}
</style>
