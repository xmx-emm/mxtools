<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import ApexGameSettingsData, {
  apexBindingCommandLabels,
  apexGameSettingsSections,
} from '@/data/apex_game_settings.ts';
import type {
  ApexBinding,
  ApexGameSettingDefinition,
  ApexGameSettingsSection,
} from '@/types/apex_game_settings.ts';
import {
  apexGameSettingToggleStorageValue,
  findApexBindingConflict,
  isApexGameSettingToggleEnabled,
  matchingApexGameSettingOptionValue,
} from '@/utils/game/apex_game_settings.ts';
import {getApexGameSettingsReviewEntries} from '@/utils/game/apex_game_settings_review.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import ApexNumberInput from '@/components/game/apex/common/ApexNumberInput.vue';
import ApexRangeInput from '@/components/game/apex/common/ApexRangeInput.vue';
import ApexBindingSelect from './ApexBindingSelect.vue';
import ApexGameSettingTip from './ApexGameSettingTip.vue';
import ApexRgbColorInput from './ApexLaserSightColorInput.vue';
import ApexVideoConfig from '@/data/apex_video_config.ts';
import {isApexVideoConfigImpl} from '@/types/apex.ts';
import {APEX_MASTER_VOLUME_KEY} from '@/utils/game/apex_video_config.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

const apex_store = useApexStore();
const {locale, t, te} = useI18n();
const toast = useToast();
const bindingSlots = [0, 1] as const;
const sectionsScroll = ref<HTMLElement | null>(null);
const canScrollSectionsLeft = ref(false);
const canScrollSectionsRight = ref(false);
let sectionsResizeObserver: ResizeObserver | null = null;

function updateSectionScrollHints() {
  const scroller = sectionsScroll.value;
  if (!scroller) return;
  const maxScrollLeft = Math.max(scroller.scrollWidth - scroller.clientWidth, 0);
  canScrollSectionsLeft.value = scroller.scrollLeft > 1;
  canScrollSectionsRight.value = scroller.scrollLeft < maxScrollLeft - 1;
}

function scrollSections(direction: -1 | 1) {
  const scroller = sectionsScroll.value;
  if (!scroller) return;
  scroller.scrollBy({
    left: direction * Math.max(scroller.clientWidth * 0.72, 120),
    behavior: 'smooth',
  });
}

onMounted(() => {
  if (typeof ResizeObserver !== 'undefined') {
    sectionsResizeObserver = new ResizeObserver(updateSectionScrollHints);
    if (sectionsScroll.value) {
      sectionsResizeObserver.observe(sectionsScroll.value);
      const track = sectionsScroll.value.firstElementChild;
      if (track) sectionsResizeObserver.observe(track);
    }
  }
  window.addEventListener('resize', updateSectionScrollHints);
  void nextTick(updateSectionScrollHints);
});

onBeforeUnmount(() => {
  sectionsResizeObserver?.disconnect();
  sectionsResizeObserver = null;
  window.removeEventListener('resize', updateSectionScrollHints);
});

watch(locale, () => {
  void nextTick(updateSectionScrollHints);
});

const section = computed({
  get: () => apex_store.game_settings_section === 'interface'
    ? 'hud'
    : apex_store.game_settings_section,
  set: value => { apex_store.game_settings_section = value as ApexGameSettingsSection; },
});
const search = computed({
  get: () => apex_store.game_settings_filter_search,
  set: value => { apex_store.game_settings_filter_search = String(value ?? ''); },
});
const query = computed(() => search.value.trim().toLowerCase());
const settingsBusy = computed(() => (
  apex_store.is_game_settings_saving
  || apex_store.is_game_settings_restoring
  || apex_store.is_config_snapshot_applying
  || apex_store.quick_preset_applying
));
const laserSightMode = computed(() => (
  apex_store.game_settings_values.profile.laserSightColorCustomized === '1' ? '1' : '0'
));

function valueFor(field: ApexGameSettingDefinition): string {
  return apex_store.game_settings_values[field.file][field.readKey ?? field.key] ?? '';
}

function hasValidRgbChannels(value: string): boolean {
  const channels = value.trim().split(/\s+/).map(Number);
  return channels.length === 3
    && channels.every(channel => Number.isInteger(channel) && channel >= 0 && channel <= 255);
}

function isRgbColorField(field: ApexGameSettingDefinition): boolean {
  return field.control === 'rgb' || field.control === 'packed-rgb';
}

/** 有上下界的数值项在游戏内是滑块，这里同样给出可拖动的范围控件。 */
function isRangeField(field: ApexGameSettingDefinition): boolean {
  return field.control === 'number' && field.min !== undefined && field.max !== undefined;
}

function colorModeFor(field: ApexGameSettingDefinition): string {
  return field.id === 'laserSightColor'
    ? laserSightMode.value
    : (hasValidRgbChannels(valueFor(field)) ? '1' : '0');
}

function colorEncodingFor(field: ApexGameSettingDefinition): 'channels' | 'packed' {
  return field.control === 'packed-rgb' ? 'packed' : 'channels';
}

function defaultRgbFor(field: ApexGameSettingDefinition): [number, number, number] {
  return field.id === 'laserSightColor' ? [255, 0, 0] : [255, 255, 255];
}

function setLaserSightMode(value: unknown) {
  const next = String(value ?? '');
  if (settingsBusy.value || (next !== '0' && next !== '1')) return;
  apex_store.set_game_setting_value('profile', 'laserSightColorCustomized', next);
}

function setColorMode(field: ApexGameSettingDefinition, value: unknown) {
  const next = String(value ?? '');
  if (next !== '0' && next !== '1') return;
  if (field.id === 'laserSightColor') {
    setLaserSightMode(next);
    return;
  }
  if (next === '0') {
    setValue(field, '');
  }
}

const fieldsById = new Map(ApexGameSettingsData.map(field => [field.id, field]));
const groupParentIds = new Set(ApexGameSettingsData.flatMap(field => (field.parent ? [field.parent] : [])));
/** User-chosen expand state per parent; absent means "follow the parent toggle". */
const groupOverrides = ref<Record<string, boolean>>({});

function ancestorsOf(field: ApexGameSettingDefinition): ApexGameSettingDefinition[] {
  const ancestors: ApexGameSettingDefinition[] = [];
  for (let parent = field.parent ? fieldsById.get(field.parent) : undefined; parent;
    parent = parent.parent ? fieldsById.get(parent.parent) : undefined) {
    ancestors.push(parent);
  }
  return ancestors;
}

function isGroupParent(field: ApexGameSettingDefinition): boolean {
  return groupParentIds.has(field.id);
}

function isGroupExpanded(field: ApexGameSettingDefinition): boolean {
  return groupOverrides.value[field.id] ?? isApexGameSettingToggleEnabled(field, valueFor(field));
}

function toggleGroup(field: ApexGameSettingDefinition) {
  groupOverrides.value = {...groupOverrides.value, [field.id]: !isGroupExpanded(field)};
}

function setValue(field: ApexGameSettingDefinition, value: string) {
  if (isDisabled(field)) return;
  if (isGroupParent(field) && field.id in groupOverrides.value) {
    // Switching the parent re-aligns its group: on expands, off collapses.
    const next = {...groupOverrides.value};
    delete next[field.id];
    groupOverrides.value = next;
  }
  const linkedValues = field.options?.find(option => option.value === value)?.values;
  if (linkedValues) {
    for (const [key, linkedValue] of Object.entries(linkedValues)) {
      apex_store.set_game_setting_value(field.file, key, linkedValue);
    }
    return;
  }
  for (const key of field.writeKeys ?? [field.key]) {
    apex_store.set_game_setting_value(field.file, key, value);
  }
}

function storageKeyLabel(field: ApexGameSettingDefinition): string {
  if (field.id === 'laserSightColor') {
    return 'laserSightColorCustomized…laserSightColor';
  }
  if (field.writeKeys?.length) {
    if (field.writeKeys.length === 1) return field.writeKeys[0];
    return `${field.writeKeys[0]}…${field.writeKeys[field.writeKeys.length - 1]}`;
  }
  return field.readKey ?? field.key;
}

function isDisabled(field: ApexGameSettingDefinition): boolean {
  if (settingsBusy.value) return true;
  if (!field.disabledWhen) return false;
  const dependencies = Array.isArray(field.disabledWhen)
    ? field.disabledWhen
    : [field.disabledWhen];
  return dependencies.some((dependency) => {
    const dependencyValue = apex_store.game_settings_values[dependency.file][dependency.key];
    if (dependencyValue !== '0' && dependencyValue !== '1') return true;
    return dependencyValue === dependency.value;
  });
}

function showSettingTip(field: ApexGameSettingDefinition) {
  apex_store.showTip({
    tip: ApexGameSettingTip,
    tipProps: {fieldId: field.id},
  });
}

function matchesField(field: ApexGameSettingDefinition): boolean {
  if (!query.value) return true;
  return [
    t(field.labelKey),
    t(field.descriptionKey),
    field.key,
    field.readKey,
    ...(field.writeKeys ?? []),
    valueFor(field),
    ...(field.id === 'laserSightColor' ? [
      t('apexGameSettings.fields.laserSightCustom.name'),
      t('apexGameSettings.fields.laserSightCustom.description'),
      'laserSightColorCustomized',
      laserSightMode.value,
    ] : []),
  ]
    .join(' ')
    .toLowerCase()
    .includes(query.value);
}

// Master volume is stored in videoconfig.txt (shared with the video page) but
// belongs with the other audio sliders; the apply button writes it too.
const masterVolume = ApexVideoConfig
  .filter(isApexVideoConfigImpl)
  .find(row => row.identifier === APEX_MASTER_VOLUME_KEY);
const masterVolumeRange = {
  min: masterVolume?.min ?? 0,
  max: masterVolume?.max ?? 1,
  step: masterVolume?.step ?? 0.01,
};
const masterVolumeValue = computed(() => apex_store.video_config_values[APEX_MASTER_VOLUME_KEY] ?? '');
const showMasterVolume = computed(() => (
  section.value === 'audio'
  && (!isTauriRuntime || APEX_MASTER_VOLUME_KEY in apex_store.video_config_values)
  && (!query.value || [
    t('apexVideoConfig.soundVolume.name'),
    t('apexVideoConfig.soundVolume.description'),
    APEX_MASTER_VOLUME_KEY,
    masterVolumeValue.value,
  ].join(' ').toLowerCase().includes(query.value))
));
function setMasterVolume(value: number) {
  apex_store.set_video_config_number(APEX_MASTER_VOLUME_KEY, value, 'float');
}

const visibleFields = computed(() => ApexGameSettingsData.filter(field => (
  field.section === section.value
  && field.id !== 'laserSightCustom'
  && (!isTauriRuntime
    || (field.id === 'laserSightColor'
      ? ('laserSightColorCustomized' in apex_store.game_settings_values.profile
        || 'laserSightColor' in apex_store.game_settings_values.profile)
      : (field.readKey ?? field.key) in apex_store.game_settings_values[field.file]))
  && matchesField(field)
  // Searching lists every match; otherwise children follow their parent's expand state.
  && (Boolean(query.value) || ancestorsOf(field).every(isGroupExpanded))
)));

const unknownEntries = computed(() => getApexGameSettingsReviewEntries(
  apex_store.game_settings_values, query.value, key => t(key),
));

function bindingName(binding: ApexBinding): string {
  const suffix = apexBindingCommandLabels[binding.command];
  const key = suffix ? `apexGameSettings.bindings.${suffix}` : '';
  return key && te(key) ? t(key) : binding.command;
}

interface ApexBindingAction {
  key: string;
  bindings: ApexBinding[];
  slots: [ApexBinding | undefined, ApexBinding | undefined];
  template: ApexBinding;
}

function bindingActionKey(binding: ApexBinding): string {
  return `${binding.command.toLowerCase()}\u001f${(binding.heldCommand ?? '').toLowerCase()}`;
}

const bindingActions = computed<ApexBindingAction[]>(() => {
  const grouped = new Map<string, ApexBinding[]>();
  for (const binding of apex_store.game_settings_bindings) {
    if (!binding.editable) continue;
    const key = bindingActionKey(binding);
    const group = grouped.get(key) ?? [];
    group.push(binding);
    grouped.set(key, group);
  }
  return Array.from(grouped, ([key, bindings]) => {
    const slots: ApexBindingAction['slots'] = [
      bindings.find(binding => binding.context === 0),
      bindings.find(binding => binding.context === 1),
    ];
    return {
      key,
      bindings,
      slots,
      template: bindings.find(binding => !binding.templateId) ?? bindings[0],
    };
  });
});

const visibleBindingActions = computed(() => bindingActions.value.filter(action => {
  if (!query.value) return true;
  return action.bindings.some(binding => (
    [bindingName(binding), binding.command, binding.heldCommand, binding.input]
      .join(' ')
      .toLowerCase()
      .includes(query.value)
  ));
}));

function updateBinding(action: ApexBindingAction, slot: 0 | 1, input: string) {
  if (settingsBusy.value) return;
  const binding = action.slots[slot];
  const conflict = input
    ? findApexBindingConflict(
      apex_store.game_settings_bindings.filter(item => !item.editable), binding?.id ?? '', input,
    )
    : undefined;
  if (conflict) {
    toast.error(t('apexGameSettings.bindingConflict', {key: input, action: bindingName(conflict)}));
    return;
  }
  const replaced = input && binding?.input !== input
    ? apex_store.game_settings_bindings.filter(item => (
      item.id !== binding?.id && item.editable && item.input.toUpperCase() === input.toUpperCase()
    )).map(item => ({binding: item, name: bindingName(item)}))
    : [];
  apex_store.set_game_binding_slot(
    action.template.id,
    binding?.id ?? null,
    input,
    slot,
  );
  const cleared = replaced.filter(item => !item.binding.input);
  if (cleared.length) {
    toast.warning(t('apexGameSettings.bindingReassigned', {
      key: input,
      previous: [...new Set(cleared.map(item => item.name))].join(' / '),
      action: bindingName(action.template),
    }), {timeout: 6000});
  }
}

function enumItems(field: ApexGameSettingDefinition) {
  return (field.options ?? []).map(option => ({
    value: option.value,
    title: t(option.labelKey),
  }));
}

function enumValueFor(field: ApexGameSettingDefinition): string {
  const linkedOption = field.options?.find(option => (
    option.values
    && Object.entries(option.values).every(([key, value]) => (
      apex_store.game_settings_values[field.file][key] === value
    ))
  ));
  if (linkedOption) return linkedOption.value;
  const value = valueFor(field);
  return matchingApexGameSettingOptionValue(field, value) ?? value;
}

</script>

<template>
  <div class="game-settings d-flex flex-column h-100 min-height-0">
    <div class="settings-toolbar">
      <v-text-field
        v-model="search"
        density="compact"
        variant="outlined"
        hide-details
        clearable
        prepend-inner-icon="mdi-magnify"
        :placeholder="t('apexGameSettings.search')"
        :aria-label="t('apexGameSettings.search')"
        class="mx-search-field settings-search"
      />
      <div class="settings-sections-shell">
        <button
          type="button"
          class="settings-scroll-hint settings-scroll-hint--left"
          :class="{'settings-scroll-hint--visible': canScrollSectionsLeft}"
          :disabled="!canScrollSectionsLeft"
          :aria-hidden="!canScrollSectionsLeft"
          :aria-label="t('apexGameSettings.scrollSectionsLeft')"
          :tabindex="canScrollSectionsLeft ? 0 : -1"
          @click="scrollSections(-1)"
        >
          <v-icon icon="mdi-chevron-left" size="18"/>
        </button>
        <div
          ref="sectionsScroll"
          class="settings-sections-scroll"
          @scroll.passive="updateSectionScrollHints"
        >
          <v-btn-toggle
            v-model="section"
            mandatory
            density="compact"
            color="primary"
            variant="text"
            border
            divided
            class="settings-sections game-page-segmented-toggle"
          >
            <v-btn
              v-for="item in apexGameSettingsSections"
              :key="item"
              :value="item"
              size="small"
            >
              {{ t(`apexGameSettings.sections.${item}`) }}
            </v-btn>
          </v-btn-toggle>
        </div>
        <button
          type="button"
          class="settings-scroll-hint settings-scroll-hint--right"
          :class="{'settings-scroll-hint--visible': canScrollSectionsRight}"
          :disabled="!canScrollSectionsRight"
          :aria-hidden="!canScrollSectionsRight"
          :aria-label="t('apexGameSettings.scrollSectionsRight')"
          :tabindex="canScrollSectionsRight ? 0 : -1"
          @click="scrollSections(1)"
        >
          <v-icon icon="mdi-chevron-right" size="18"/>
        </button>
      </div>
    </div>

    <v-list class="settings-list flex-grow-1 min-height-0" lines="two">
      <!-- 切换分类时整块淡出再淡入（out-in），旧分类不会与新分类叠在一起；
           分类内搜索过滤仍由 TransitionGroup 做逐项动画。 -->
      <Transition name="apex-settings-section" mode="out-in">
      <TransitionGroup
        :key="section"
        name="apex-settings-filter-list"
        tag="div"
        class="apex-settings-filter-list"
      >
      <template v-if="section !== 'bindings' && section !== 'unknown'">
        <v-list-item
          v-if="showMasterVolume"
          key="videoconfig:sound_volume"
          class="setting-row setting-row--wide-control"
        >
          <template #title>
            <div class="setting-title-row">
              <span>{{ t('apexVideoConfig.soundVolume.name') }}</span>
              <code>videoconfig.txt · {{ APEX_MASTER_VOLUME_KEY }}</code>
            </div>
          </template>
          <template #subtitle>
            <div class="setting-description">{{ t('apexGameSettings.masterVolumeDescription') }}</div>
          </template>
          <template #append>
            <div class="setting-row-append">
              <ApexRangeInput
                :model-value="masterVolumeValue"
                :min="masterVolumeRange.min"
                :max="masterVolumeRange.max"
                :step="masterVolumeRange.step"
                :aria-label="t('apexVideoConfig.soundVolume.name')"
                :disabled="settingsBusy || apex_store.is_video_config_saving"
                @update:model-value="setMasterVolume"
              />
            </div>
          </template>
        </v-list-item>
        <v-list-item
          v-for="field in visibleFields"
          :key="field.id"
          class="setting-row game-page-row-tip-host"
          :class="{
            'setting-row--disabled': !isRgbColorField(field) && isDisabled(field),
            'setting-row--wide-control': isRgbColorField(field) || isRangeField(field),
            'setting-row--child': Boolean(field.parent),
          }"
          :style="field.parent ? {'--setting-depth': ancestorsOf(field).length} : undefined"
          :title="t('apexLaunchOptions.ui.rightClickTip')"
          @contextmenu.prevent="showSettingTip(field)"
        >
          <template #title>
            <div class="setting-title-row">
              <span>{{ t(field.labelKey) }}</span>
              <code>{{ storageKeyLabel(field) }}</code>
              <v-btn
                icon="mdi-information-variant"
                density="compact"
                variant="text"
                class="mx-compact-icon-button game-page-row-tip-button"
                :aria-label="t('apexGameSettings.openTip', {setting: t(field.labelKey)})"
                @click.stop="showSettingTip(field)"
              />
            </div>
          </template>
          <template #subtitle><div class="setting-description">{{ t(field.descriptionKey) }}</div></template>
          <template #append>
            <div class="setting-row-append">
              <v-btn
                v-if="isGroupParent(field)"
                icon="mdi-chevron-down"
                density="compact"
                variant="text"
                class="mx-compact-icon-button setting-group-toggle"
                :class="{'setting-group-toggle--collapsed': !isGroupExpanded(field)}"
                :aria-expanded="isGroupExpanded(field)"
                :aria-label="t(isGroupExpanded(field) ? 'apexGameSettings.collapseGroup' : 'apexGameSettings.expandGroup', {setting: t(field.labelKey)})"
                @click.stop="toggleGroup(field)"
              />
              <ApexRgbColorInput
                v-if="isRgbColorField(field)"
                :model-value="valueFor(field)"
                :mode="colorModeFor(field)"
                :encoding="colorEncodingFor(field)"
                :default-rgb="defaultRgbFor(field)"
                :label="t(field.labelKey)"
                :disabled="settingsBusy"
                @update:mode="setColorMode(field, $event)"
                @update:model-value="setValue(field, $event)"
              />
              <v-switch
                v-else-if="field.control === 'toggle'"
                :model-value="isApexGameSettingToggleEnabled(field, valueFor(field))"
                density="compact"
                color="primary"
                hide-details
                inset
                class="mx-compact-switch"
                :disabled="isDisabled(field)"
                :aria-label="t(field.labelKey)"
                @update:model-value="setValue(field, apexGameSettingToggleStorageValue(field, $event))"
              />
              <div v-else-if="field.control === 'enum'" class="setting-enum-scroll">
                <v-btn-toggle
                  :model-value="enumValueFor(field)"
                  mandatory
                  density="compact"
                  color="primary"
                  variant="text"
                  border
                  divided
                  class="setting-enum-toggle game-page-segmented-toggle"
                  :disabled="isDisabled(field)"
                  :aria-label="t(field.labelKey)"
                  @update:model-value="setValue(field, String($event))"
                >
                  <v-btn
                    v-for="option in enumItems(field)"
                    :key="option.value"
                    :value="option.value"
                    size="small"
                  >
                    {{ option.title }}
                  </v-btn>
                </v-btn-toggle>
              </div>
              <ApexRangeInput
                v-else-if="isRangeField(field)"
                :model-value="valueFor(field)"
                :min="field.min!"
                :max="field.max!"
                :step="field.step"
                :aria-label="t(field.labelKey)"
                :disabled="isDisabled(field)"
                @update:model-value="setValue(field, String($event))"
              />
              <ApexNumberInput
                v-else
                :model-value="valueFor(field)"
                :min="field.min"
                :max="field.max"
                :step="field.step"
                :aria-label="t(field.labelKey)"
                :disabled="isDisabled(field)"
                @update:model-value="setValue(field, String($event))"
              />
            </div>
          </template>
        </v-list-item>
      </template>

      <template v-else-if="section === 'bindings'">
        <v-list-item v-for="action in visibleBindingActions" :key="action.key" class="setting-row">
          <template #title>
            <div class="setting-title-row">
              <span>{{ bindingName(action.template) }}</span>
            </div>
          </template>
          <template #subtitle>
            <code>{{ action.template.command }}</code>
            <span v-if="action.template.heldCommand"> / {{ action.template.heldCommand }}</span>
          </template>
          <template #append>
            <div class="setting-row-append">
              <div class="binding-slots-scroll">
                <div class="binding-slots">
                  <ApexBindingSelect
                    v-for="slot in bindingSlots"
                    :key="action.slots[slot]?.id ?? `${action.key}:${slot}`"
                    :model-value="action.slots[slot]?.input ?? ''"
                    :action-label="bindingName(action.template)"
                    :slot-number="slot + 1"
                    :disabled="settingsBusy"
                    clearable
                    @update:model-value="updateBinding(action, slot, $event)"
                  />
                </div>
              </div>
            </div>
          </template>
        </v-list-item>
      </template>

      <template v-else>
        <v-list-item v-for="entry in unknownEntries" :key="`${entry.file}:${entry.key}`" class="setting-row">
          <template #title>
            <div class="setting-title-row">
              <span>{{ entry.key }}</span>
              <v-chip size="x-small" variant="tonal">{{ entry.file }}.cfg</v-chip>
            </div>
          </template>
          <template #subtitle><div class="setting-description">{{ t(entry.descriptionKey) }}</div></template>
          <template #append>
            <div class="setting-row-append">
              <code
                class="unknown-value"
                :title="entry.value"
                :aria-label="entry.value"
                tabindex="0"
              >{{ entry.value }}</code>
            </div>
          </template>
        </v-list-item>
      </template>

      <div
        v-if="(section === 'bindings' ? visibleBindingActions.length : section === 'unknown' ? unknownEntries.length : visibleFields.length + (showMasterVolume ? 1 : 0)) === 0"
        :key="`empty:${section}`"
        class="empty-state text-medium-emphasis"
      >
        {{ t('apexGameSettings.empty') }}
      </div>
      </TransitionGroup>
      </Transition>
    </v-list>
  </div>
</template>

<style scoped>
.min-height-0 { min-height: 0; }
.settings-toolbar {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0 4px 10px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
}
.settings-sections-shell {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: var(--app-control-height-compact);
}
.settings-sections-scroll {
  width: 100%;
  height: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
.settings-scroll-hint {
  position: absolute;
  z-index: 2;
  top: 0;
  bottom: 0;
  display: flex;
  width: 36px;
  align-items: center;
  padding: 0;
  border: 0;
  color: rgb(var(--v-theme-primary));
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity var(--app-motion-base) var(--app-ease-standard),
    transform var(--app-motion-base) var(--app-ease-emphasized),
    visibility var(--app-motion-base) step-end;
}
.settings-scroll-hint--visible {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateX(0);
  transition:
    opacity var(--app-motion-base) var(--app-ease-standard),
    transform var(--app-motion-base) var(--app-ease-emphasized),
    visibility 0ms step-start;
}
.settings-scroll-hint--left {
  left: 0;
  justify-content: flex-start;
  padding-left: 2px;
  background: linear-gradient(90deg, rgb(var(--v-theme-background)) 0 34%, rgba(var(--v-theme-background), 0.82) 62%, transparent 100%);
  transform: translateX(-4px);
}
.settings-scroll-hint--right {
  right: 0;
  justify-content: flex-end;
  padding-right: 2px;
  background: linear-gradient(270deg, rgb(var(--v-theme-background)) 0 34%, rgba(var(--v-theme-background), 0.82) 62%, transparent 100%);
  transform: translateX(4px);
}
.settings-scroll-hint--visible { transform: translateX(0); }
.settings-scroll-hint:hover :deep(.v-icon) { transform: scale(1.12); }
.settings-scroll-hint:active :deep(.v-icon) { transform: scale(0.9); }
.settings-scroll-hint :deep(.v-icon) {
  filter: drop-shadow(0 1px 2px rgba(var(--v-theme-background), 0.9));
  transition: transform var(--app-motion-fast) var(--app-ease-emphasized);
}
.settings-sections {
  width: max-content;
  min-width: 100%;
  max-width: none;
  height: var(--app-control-height-compact);
  min-height: var(--app-control-height-compact);
}
.settings-sections :deep(.v-btn) {
  flex: 1 0 auto;
  min-width: auto;
  padding-inline: 12px;
  color: rgba(var(--v-theme-on-surface), 0.62);
  transition: color var(--app-motion-fast) var(--app-ease-standard), transform var(--app-motion-fast) var(--app-ease-emphasized);
}
.settings-sections :deep(.v-btn__content) {
  width: 100%;
}
.settings-sections :deep(.v-btn--active) {
  color: rgb(var(--v-theme-primary)) !important;
}
.settings-sections :deep(.v-btn:hover:not(.v-btn--active)) { color: rgba(var(--v-theme-on-surface), 0.9); }
.settings-sections :deep(.v-btn:active) { transform: scale(0.98); }
.settings-search { flex: 0 1 240px; min-width: 150px; }
.settings-list { overflow-y: auto; padding: 2px 0 0; }
.apex-settings-filter-list { position: relative; min-height: 100%; }
.apex-settings-filter-list-move,
.apex-settings-filter-list-enter-active,
.apex-settings-filter-list-leave-active {
  transition:
    opacity var(--app-motion-base) var(--app-ease-standard),
    transform var(--app-motion-base) var(--app-ease-standard);
}
.apex-settings-filter-list-enter-from,
.apex-settings-filter-list-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
.apex-settings-filter-list-leave-active { position: absolute; width: 100%; }
.apex-settings-section-enter-active {
  transition:
    opacity var(--app-motion-base) var(--app-ease-standard),
    transform var(--app-motion-base) var(--app-ease-emphasized);
}
.apex-settings-section-leave-active {
  transition: opacity var(--app-motion-fast) var(--app-ease-standard);
}
.apex-settings-section-enter-from { opacity: 0; transform: translateY(8px); }
.apex-settings-section-leave-to { opacity: 0; }
.setting-row {
  border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
  transition: background-color var(--app-motion-fast) var(--app-ease-standard);
}
.setting-row:hover,
.setting-row:focus-within { background: var(--app-hover); }
.setting-row :deep(.v-list-item__content) { min-width: 0; }
.setting-row :deep(.v-list-item-title) { white-space: normal; }
.setting-row :deep(.v-list-item__append) { align-self: center; min-width: 0; }
.setting-row--disabled :deep(.v-list-item__content) { opacity: 0.46; }
.setting-row--child {
  position: relative;
  padding-inline-start: calc(16px + var(--setting-depth, 1) * 22px) !important;
  background: rgba(var(--v-theme-on-surface), 0.015);
}
.setting-row--child::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(16px + (var(--setting-depth, 1) - 1) * 22px + 7px);
  width: 2px;
  border-radius: 1px;
  background: rgba(var(--v-theme-primary), 0.28);
  content: '';
}
.setting-group-toggle { margin-inline-end: 6px; }
.setting-group-toggle :deep(.v-icon) { transition: transform var(--app-motion-fast) var(--app-ease-standard); }
.setting-group-toggle--collapsed :deep(.v-icon) { transform: rotate(-90deg); }
.setting-title-row { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 13px; font-weight: 650; line-height: 1.35; white-space: normal; }
.setting-title-row > span { min-width: 0; overflow-wrap: anywhere; }
.setting-title-row code { color: rgba(var(--v-theme-on-surface), 0.42); font-size: 11px; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.setting-description { color: rgba(var(--v-theme-on-surface), 0.6); font-size: 11px; line-height: 1.45; overflow-wrap: anywhere; white-space: normal; }
.setting-row-append { display: flex; align-items: center; min-width: 0; }
.settings-sections-scroll::-webkit-scrollbar,
.setting-enum-scroll::-webkit-scrollbar { display: none; }
.setting-enum-scroll { max-width: min(52vw, 460px); overflow-x: auto; scrollbar-width: none; }
.setting-enum-toggle { width: max-content; max-width: none; }
.setting-enum-toggle :deep(.v-btn) { flex: 0 0 auto; white-space: nowrap; }
.unknown-value { display: block; max-width: 220px; overflow: hidden; color: rgba(var(--v-theme-on-surface), 0.68); text-overflow: ellipsis; white-space: nowrap; }
.unknown-value:focus-visible { overflow: visible; outline-offset: 3px; white-space: normal; overflow-wrap: anywhere; }
.binding-slots-scroll { min-width: 0; overflow-x: auto; scrollbar-width: none; }
.binding-slots-scroll::-webkit-scrollbar { display: none; }
.binding-slots { display: grid; grid-template-columns: repeat(2, minmax(112px, 150px)); gap: 6px; min-width: 230px; }
.empty-state { display: grid; min-height: 160px; place-items: center; font-size: 13px; }
@media (max-width: 980px) {
  .setting-row--wide-control :deep(.v-list-item__content) { grid-column: 1 / -1; grid-row: 1; }
  .setting-row--wide-control :deep(.v-list-item__append) {
    grid-column: 1 / -1;
    grid-row: 2;
    width: 100%;
    padding-top: 6px;
    padding-inline-start: 0;
    justify-content: flex-start;
  }
  .setting-row--wide-control .setting-row-append { width: 100%; }
}
@media (max-width: 760px) {
  .settings-toolbar { flex-wrap: wrap; }
  .settings-sections-shell { flex-basis: 100%; order: 2; }
  .settings-search { flex: 1 1 180px; }
  .setting-title-row code { display: none; }
  .setting-row :deep(.v-list-item__content) { grid-column: 1 / -1; grid-row: 1; }
  .setting-row :deep(.v-list-item__append) {
    grid-column: 1 / -1;
    grid-row: 2;
    width: 100%;
    padding-top: 6px;
    padding-inline-start: 0;
    justify-content: flex-start;
  }
  .setting-row-append { width: 100%; }
  .setting-enum-scroll { max-width: 100%; }
  .binding-slots-scroll { width: 100%; }
  .unknown-value { max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
}
@media (prefers-reduced-motion: reduce) {
  .settings-scroll-hint,
  .settings-scroll-hint :deep(.v-icon),
  .apex-settings-section-enter-active,
  .apex-settings-section-leave-active { transition: none; }
  .apex-settings-section-enter-from { transform: none; }
}
</style>
