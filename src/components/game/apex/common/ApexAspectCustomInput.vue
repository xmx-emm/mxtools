<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {useI18n} from 'vue-i18n';
import ApexNumberInput from '@/components/game/apex/common/ApexNumberInput.vue';
import {
  ASPECT_CUSTOM_MAX,
  ASPECT_CUSTOM_MIN,
  aspectRatioParts,
  aspectValueFromRatio,
} from '@/data/presets/apex_quick_preset.ts';

/** 自定义 W:H 比例输入；所有比例选择处共用，输入合法时立即通过 apply 提交。 */
const props = defineProps<{
  modelValue: number | null;
  /** 外部已有“自定义”标签时隐藏内置标签。 */
  hideLabel?: boolean;
}>();

const emit = defineEmits<{
  apply: [aspectValue: number];
}>();

const {t} = useI18n();
const width = ref(21);
const height = ref(9);

watch(
  () => props.modelValue,
  (value) => {
    const parts = aspectRatioParts(value);
    if (!parts) return;
    // 当前输入已表示同一比例时保留用户写法(如 32:18 不改成 16:9)。
    if (aspectValueFromRatio(width.value, height.value) === value) return;
    width.value = parts.width;
    height.value = parts.height;
  },
  {immediate: true},
);

const value = computed(() => aspectValueFromRatio(width.value, height.value));
const range_text = computed(() => t('apexQuickPreset.customAspectRange', {
  min: ASPECT_CUSTOM_MIN,
  max: ASPECT_CUSTOM_MAX,
}));

function update(axis: 'width' | 'height', next: number) {
  if (axis === 'width') width.value = next;
  else height.value = next;
  if (value.value != null && value.value !== props.modelValue) emit('apply', value.value);
}
</script>

<template>
  <div
    class="aspect-custom"
    :title="range_text"
    @click.stop=""
    @mousedown.stop=""
  >
    <span v-if="!hideLabel" class="aspect-custom__label">{{ t('apexQuickPreset.customAspect') }}</span>
    <ApexNumberInput
      :model-value="width"
      :min="1"
      :max="100"
      :step="1"
      :aria-label="t('apexQuickPreset.customAspectWidth')"
      @update:model-value="update('width', $event)"
    />
    <span class="aspect-custom__colon">:</span>
    <ApexNumberInput
      :model-value="height"
      :min="1"
      :max="100"
      :step="1"
      :aria-label="t('apexQuickPreset.customAspectHeight')"
      @update:model-value="update('height', $event)"
    />
    <span
      class="aspect-custom__value"
      :class="{'aspect-custom__value--invalid': value == null}"
    >
      {{ value == null ? range_text : `= ${value.toFixed(4)}` }}
    </span>
  </div>
</template>

<style scoped>
.aspect-custom {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 6px;
  white-space: nowrap;
}

.aspect-custom__label,
.aspect-custom__value {
  font-size: 13px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.aspect-custom__colon {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.aspect-custom__value {
  font-variant-numeric: tabular-nums;
}

.aspect-custom__value--invalid {
  color: rgb(var(--v-theme-error));
}
</style>
