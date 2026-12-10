<script setup lang="ts">
import {useI18n} from 'vue-i18n';

// Small "?" next to an option name. It shows when its list row is hovered or
// focused and opens the same explanation as right-clicking the row, so new
// users can find it without knowing the right-click shortcut.
const emit = defineEmits<{ (event: 'help'): void }>();
const {t} = useI18n();
</script>

<template>
  <button
    type="button"
    class="game-option-help"
    :aria-label="t('common.optionHelp')"
    :title="t('common.optionHelp')"
    @click.stop="emit('help')"
    @mousedown.stop=""
  >
    <v-icon icon="mdi-help-circle-outline" size="15"/>
  </button>
</template>

<style>
.game-option-help {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  margin-left: 4px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.12s ease, color 0.12s ease;
}

.v-list-item:hover .game-option-help,
.v-list-item:focus-within .game-option-help,
.game-option-help:focus-visible {
  opacity: 1;
}

.game-option-help:hover,
.game-option-help:focus-visible {
  color: rgb(var(--v-theme-primary));
}

.game-option-help:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

@media (hover: none) {
  .game-option-help {
    opacity: 1;
  }
}
</style>
