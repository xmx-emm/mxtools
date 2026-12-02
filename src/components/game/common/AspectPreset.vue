<script setup lang="ts">
import {computed, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import ApexAspectCustomInput from '@/components/game/apex/common/ApexAspectCustomInput.vue';
import {
  findAspectPresetByValue,
  formatAspectRatio,
  sortedAspectPresets,
} from '@/data/presets/apex_quick_preset.ts';

const props = defineProps<{
  min: number;
  goal: number;
}>();

const emit = defineEmits<{
  apply: [aspectValue: number];
}>();

const { t } = useI18n();
const open = ref(false);

const sorted = computed(() => sortedAspectPresets());

const selected_title = computed(() => {
  if (!Number.isFinite(props.goal) || props.goal <= 0) return t('apexQuickPreset.aspectPreset');
  const preset = findAspectPresetByValue(props.goal);
  return preset ? preset.label : `${t('apexQuickPreset.customAspect')} ${formatAspectRatio(props.goal)}`;
});

function is_active(value: number) {
  return Math.abs(props.goal - value) < 0.001;
}

function apply_preset(value: number) {
  emit('apply', value);
  open.value = false;
}
</script>

<template>
  <v-menu
    v-model="open"
    closeOnBack
    :open-on-click="false"
    :close-on-content-click="false"
    openOnHover
    openDelay="150"
    closeDelay="100"
    content-class="compact-menu preset-compact-menu"
  >
    <template v-slot:activator="{ props: menuProps }">
      <div class="preset_hover_box" v-bind="menuProps">
        <span class="preset_hover_text">{{ selected_title }}</span>
      </div>
    </template>
    <v-list>
      <div class="aspect-preset-grid">
        <v-list-item
          v-for="item in sorted"
          :key="item.aspectValue"
          :title="item.label"
          :active="is_active(item.aspectValue)"
          @click="apply_preset(item.aspectValue)"
        />
      </div>
      <v-divider />
      <div class="aspect-preset-custom">
        <ApexAspectCustomInput :model-value="goal" @apply="emit('apply', $event)" />
      </div>
    </v-list>
  </v-menu>
</template>

<style scoped>
.aspect-preset-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(56px, 1fr));
}

.aspect-preset-custom {
  padding: 6px 12px;
}
</style>
