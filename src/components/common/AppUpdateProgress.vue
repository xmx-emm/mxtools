<script setup lang="ts">
import {computed} from 'vue';
import {useI18n} from 'vue-i18n';
import {useAppUpdateStore} from '@/stores/app_update.ts';

const {t} = useI18n();
const update = useAppUpdateStore();
const STEPS = [
  {phase: 'downloading', label: 'updates.stepDownload', icon: 'mdi-download'},
  {phase: 'verifying', label: 'updates.stepVerify', icon: 'mdi-shield-check-outline'},
  {phase: 'installing', label: 'updates.stepInstall', icon: 'mdi-progress-wrench'},
] as const;
const active = computed(() => STEPS.findIndex(step => step.phase === update.phase));

function size(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
const detail = computed(() => {
  if (update.phase === 'verifying') return t('updates.progressVerifying');
  if (update.phase === 'installing') return t('updates.progressInstalling');
  return update.total
    ? t('updates.progressDownloading', {done: size(update.downloaded), total: size(update.total)})
    : t('updates.progressDownloadingUnknown', {done: size(update.downloaded)});
});
/** Download fills the first third; verify and install sweep the rest indeterminately. */
const fill = computed(() => update.phase === 'downloading' ? (update.percent ?? 0) : 100);
</script>

<template>
  <div v-if="active >= 0" class="update-progress" role="status" aria-live="polite">
    <ol class="update-steps">
      <li v-for="(step, index) in STEPS" :key="step.phase"
        :class="{'is-done': index < active, 'is-active': index === active}">
        <span class="update-step-dot">
          <v-icon :icon="index < active ? 'mdi-check' : step.icon" size="14"/>
        </span>
        <span class="update-step-label">{{ t(step.label) }}</span>
      </li>
    </ol>
    <div class="update-bar" :class="{'is-indeterminate': update.phase !== 'downloading' || update.percent === null}">
      <span class="update-bar-fill" :style="{width: `${fill}%`}"/>
    </div>
    <p class="update-progress-detail">
      <span>{{ detail }}</span>
      <b v-if="update.phase === 'downloading' && update.percent !== null">{{ update.percent.toFixed(0) }}%</b>
    </p>
  </div>
</template>

<style scoped>
.update-progress { display: grid; gap: 10px; }
.update-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; }
.update-steps li {
  position: relative; display: flex; align-items: center; gap: 8px;
  color: rgba(var(--v-theme-on-surface), 0.45); font-size: 12px; font-weight: 600;
}
/* Connector from each step to the next. */
.update-steps li:not(:last-child)::after {
  content: ''; flex: 1; height: 1px; margin: 0 10px 0 2px;
  background: rgba(var(--v-theme-on-surface), 0.12); transition: background-color 0.3s ease;
}
.update-steps li.is-done:not(:last-child)::after { background: rgb(var(--v-theme-primary)); }
.update-step-dot {
  display: grid; place-items: center; flex: none; width: 24px; height: 24px; border-radius: 50%;
  background: rgba(var(--v-theme-on-surface), 0.06); transition: background-color 0.3s ease, color 0.3s ease;
}
.update-steps li.is-done { color: rgba(var(--v-theme-on-surface), 0.7); }
.update-steps li.is-done .update-step-dot { background: rgba(var(--v-theme-primary), 0.16); color: rgb(var(--v-theme-primary)); }
.update-steps li.is-active { color: rgb(var(--v-theme-on-surface)); }
.update-steps li.is-active .update-step-dot {
  background: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-on-primary));
  box-shadow: 0 0 0 4px rgba(var(--v-theme-primary), 0.16);
  animation: update-step-pulse 1.8s ease-in-out infinite;
}
.update-step-label { white-space: nowrap; }
.update-bar {
  position: relative; height: 6px; border-radius: 3px; overflow: hidden;
  background: rgba(var(--v-theme-on-surface), 0.08);
}
.update-bar-fill {
  position: absolute; inset: 0 auto 0 0; border-radius: inherit;
  background: linear-gradient(90deg, rgba(var(--v-theme-primary), 0.7), rgb(var(--v-theme-primary)));
  transition: width 0.25s ease;
}
.update-bar-fill::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent) -100% 0 / 50% 100% no-repeat;
  animation: update-bar-sheen 1.4s linear infinite;
}
.update-bar.is-indeterminate .update-bar-fill { opacity: 0.35; }
.update-bar.is-indeterminate::after {
  content: ''; position: absolute; top: 0; bottom: 0; width: 30%; border-radius: inherit;
  background: rgb(var(--v-theme-primary)); animation: update-bar-slide 1.2s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}
.update-progress-detail {
  display: flex; justify-content: space-between; gap: 12px; margin: 0;
  color: rgba(var(--v-theme-on-surface), 0.6); font-size: 12px; font-variant-numeric: tabular-nums;
}
.update-progress-detail b { color: rgb(var(--v-theme-on-surface)); font-weight: 700; }
@keyframes update-step-pulse { 50% { box-shadow: 0 0 0 7px rgba(var(--v-theme-primary), 0.06); } }
@keyframes update-bar-sheen { to { background-position: 200% 0; } }
@keyframes update-bar-slide { from { left: -30%; } to { left: 100%; } }
@media (prefers-reduced-motion: reduce) {
  .update-progress *, .update-progress *::after, .update-bar::after { animation: none !important; }
}
</style>
