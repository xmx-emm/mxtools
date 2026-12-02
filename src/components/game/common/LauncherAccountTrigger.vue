<script setup lang="ts">
import EAIcon from '@/components/icons/EAIcon.vue';

/**
 * 游戏页顶部的启动器账号切换按钮（Apex 与 PUBG 共用）：头像 + 平台角标、
 * 名称与平台名、下拉箭头。由 v-menu 的 activator props 透传到根 button。
 */
withDefaults(defineProps<{
  name?: string | null;
  avatarSrc?: string;
  kind?: 'steam' | 'ea' | null;
  emptyText: string;
  detailTitle?: string;
}>(), {
  name: null,
  avatarSrc: undefined,
  kind: null,
  detailTitle: undefined,
});
</script>

<template>
  <button
    type="button"
    class="launcher-user-trigger"
    :title="detailTitle || (name ?? emptyText)"
    :aria-label="name ?? emptyText"
  >
    <span class="launcher-user-avatar">
      <v-avatar size="32">
        <v-img v-if="avatarSrc" :src="avatarSrc" cover alt="" />
        <v-icon v-else-if="kind === 'steam'" icon="mdi-steam" />
        <EAIcon v-else-if="kind === 'ea'" :size="32" />
        <v-icon v-else icon="mdi-account" size="18" />
      </v-avatar>
      <span v-if="name && kind" class="launcher-user-badge" aria-hidden="true">
        <span v-if="kind === 'steam'" class="launcher-steam-mark">
          <v-icon icon="mdi-steam" size="10" />
        </span>
        <EAIcon v-else :size="14" />
      </span>
    </span>
    <span class="launcher-user-text">
      <span class="launcher-user-name" :class="{'launcher-user-name--empty': !name}">
        {{ name ?? emptyText }}
      </span>
      <span v-if="name && kind" class="launcher-user-kind">
        {{ kind === 'steam' ? 'Steam' : 'EA App' }}
      </span>
    </span>
    <v-icon icon="mdi-chevron-down" size="16" class="launcher-user-chevron" />
  </button>
</template>

<style scoped>
.launcher-user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  height: 40px;
  padding: 4px 6px 4px 4px;
  border: 0;
  border-radius: var(--app-radius-md);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: background-color var(--app-motion-base, 150ms) ease;
}

.launcher-user-trigger:hover,
.launcher-user-trigger[aria-expanded="true"] {
  background: rgba(var(--v-theme-on-surface), 0.06);
}

.launcher-user-trigger:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.launcher-user-avatar {
  position: relative;
  flex-shrink: 0;
  display: inline-flex;
}

.launcher-user-avatar :deep(.v-avatar) {
  background: rgba(var(--v-theme-on-surface), 0.08);
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.launcher-user-badge {
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: grid;
  place-items: center;
  border: 2px solid rgb(var(--v-theme-surface));
  border-radius: 50%;
  line-height: 0;
}

.launcher-steam-mark {
  display: inline-grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #1b2838;
  color: #ffffff;
}

.launcher-user-text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0;
  min-width: 0;
}

.launcher-user-name {
  overflow: hidden;
  max-width: 100%;
  font-size: 13px;
  font-weight: 600;
  line-height: 17px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.launcher-user-name--empty {
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 13px;
  font-weight: 500;
}

.launcher-user-kind {
  font-size: 11px;
  line-height: 14px;
  color: rgba(var(--v-theme-on-surface), 0.55);
}

.launcher-user-chevron {
  flex-shrink: 0;
  color: rgba(var(--v-theme-on-surface), 0.45);
}
</style>
