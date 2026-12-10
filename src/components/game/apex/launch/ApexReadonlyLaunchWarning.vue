<script setup lang="ts">
import {onMounted} from 'vue';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import {useApexStore} from '@/stores/game/apex.ts';
import {isTauriRuntime} from '@/composables/useOnlineAccount.ts';

/** videoconfig.txt 只读时在“启动 Apex”左侧提示：游戏内修改的画面设置不会保存。 */
const {t} = useI18n();
const apex_store = useApexStore();
const toast = useToast();

// 与画面配置页的锁按钮一致：含预设外档位时提醒解锁后可能被游戏还原。
async function unlock() {
  if (apex_store.is_videoconfig_readonly_busy) return;
  if (apex_store.has_out_of_preset_selection) toast.warning(t('apex.outOfPresetUnlockWarning'));
  await apex_store.set_videoconfig_readonly(false);
}

onMounted(() => {
  if (isTauriRuntime) void apex_store.load_videoconfig_readonly();
});
</script>

<template>
  <!-- 用可交互的悬停菜单而非 tooltip，提示里才能放“取消只读”按钮。 -->
  <v-menu
    v-if="apex_store.is_videoconfig_readonly"
    open-on-hover
    :open-delay="150"
    :close-delay="200"
    location="top"
    max-width="320"
  >
    <template #activator="{ props }">
      <v-icon
        v-bind="props"
        class="apex-readonly-launch-warning"
        icon="mdi-alert-circle"
        color="error"
        size="20"
        tabindex="0"
        role="img"
        :aria-label="t('apex.readonlyLaunchWarningTitle')"
      />
    </template>
    <div class="apex-readonly-launch-tip">
      <strong>{{ t('apex.readonlyLaunchWarningTitle') }}</strong>
      <span>{{ t('apex.readonlyLaunchWarning') }}</span>
      <div class="apex-readonly-launch-actions">
        <v-btn
          size="small"
          variant="tonal"
          color="primary"
          prepend-icon="mdi-lock-open-variant"
          :loading="apex_store.is_videoconfig_readonly_busy"
          @click="unlock"
        >
          {{ t('apex.unlockConfig') }}
        </v-btn>
      </div>
    </div>
  </v-menu>
</template>

<style scoped>
.apex-readonly-launch-warning {
  flex: 0 0 auto;
  margin-right: 8px;
  cursor: help;
  outline: none;
}

.apex-readonly-launch-warning:focus-visible {
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(var(--v-theme-error), 0.45);
}

.apex-readonly-launch-tip {
  /* 菜单内容被传送到 overlay 容器，不继承页面文字颜色。 */
  padding: 10px 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  line-height: 1.5;
}

.apex-readonly-launch-tip > span {
  color: rgba(var(--v-theme-on-surface), 0.75);
}

.apex-readonly-launch-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
</style>
