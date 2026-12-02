<script setup lang="ts">
import {useI18n} from 'vue-i18n';
import {useStateStore} from '@/stores/state.ts';
import {restartRequestElevation} from '@/ipc/commands.ts';

defineProps<{ text: string }>();
const { t } = useI18n();
const state = useStateStore();
</script>

<template>
  <v-alert
    v-if="!state.is_elevated"
    density="compact"
    :title="t('elevation.title')"
    type="warning"
    icon="mdi-security"
    variant="text"
    class="elevation-notice"
  >
    <template v-slot:text>
      {{ text }}
    </template>
    <template #append>
      <v-btn color="warning" variant="tonal" size="small" class="elevation-notice__action" @click="restartRequestElevation()">
        {{ t('elevation.button') }}
      </v-btn>
    </template>
  </v-alert>
</template>

<style scoped>
.elevation-notice {
  min-height: 0;
  padding: 10px 14px;
  border: 1px solid var(--app-border);
  border-left: 3px solid rgb(var(--v-theme-warning));
  border-radius: var(--app-radius-lg);
  background: var(--app-layer-raised);
  box-shadow: var(--app-shadow-sm);
  margin-bottom: 12px;
}

.elevation-notice :deep(.v-alert__underlay) {
  display: none;
}

.elevation-notice :deep(.v-alert__prepend) {
  align-self: center;
  margin-inline-end: 12px;
}

.elevation-notice :deep(.v-alert__content) {
  min-width: 0;
  color: rgba(var(--v-theme-on-surface), 0.64);
  font-size: 12px;
  line-height: 1.5;
}

.elevation-notice :deep(.v-alert-title) {
  margin-bottom: 2px;
  color: rgba(var(--v-theme-on-surface), 0.92);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.4;
}

.elevation-notice :deep(.v-alert__text) {
  color: rgba(var(--v-theme-on-surface), 0.64);
  font-size: 12px;
  line-height: 1.5;
}

.elevation-notice :deep(.v-alert__append) {
  align-self: center;
  margin-inline-start: 14px;
}

.elevation-notice__action {
  height: var(--app-control-height-compact, 28px);
  border-radius: var(--app-radius-sm);
}
</style>
