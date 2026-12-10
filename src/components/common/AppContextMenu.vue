<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue';
import {useI18n} from 'vue-i18n';

// Replaces the WebView's native context menu (copy / select all / inspect
// element) with a single "reload" entry. Editable fields keep the native menu
// for copy and paste, and components that handle right-click themselves call
// preventDefault, which this listener respects.
const {t} = useI18n();
const open = ref(false);
const position = ref<[number, number]>([0, 0]);

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const field = target.closest('input, textarea, [contenteditable=""], [contenteditable="true"]');
  if (!field) return false;
  return !(field instanceof HTMLInputElement)
    || !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset'].includes(field.type);
}

function onContextMenu(event: MouseEvent) {
  if (event.defaultPrevented || isEditable(event.target)) return;
  event.preventDefault();
  position.value = [event.clientX, event.clientY];
  open.value = true;
}

function reload() {
  open.value = false;
  window.location.reload();
}

onMounted(() => window.addEventListener('contextmenu', onContextMenu));
onBeforeUnmount(() => window.removeEventListener('contextmenu', onContextMenu));
</script>

<template>
  <v-menu
    v-model="open"
    :target="position"
    location="bottom start"
    :transition="false"
    :close-on-content-click="true"
  >
    <v-list density="compact" class="app-context-menu">
      <v-list-item prepend-icon="mdi-refresh" :title="t('common.refresh')" @click="reload"/>
    </v-list>
  </v-menu>
</template>

<style scoped>
.app-context-menu {
  min-width: 120px;
  padding-block: 4px;
}

.app-context-menu :deep(.v-list-item) {
  min-height: var(--app-control-height-compact);
  font-size: 12px;
}
</style>
