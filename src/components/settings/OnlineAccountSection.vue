<script setup lang="ts">
import {useI18n} from 'vue-i18n';
import {useOnlineAccount} from '@/composables/useOnlineAccount.ts';

const {t} = useI18n();
const {
  accountState,
  account,
  avatarSrc,
  avatarInitial,
  loggingOut,
  refreshAccount,
  startLogin,
  logout,
} = useOnlineAccount();
</script>

<template>
  <section class="app-section settings-section">
    <header class="settings-section-header online-account-header">
      <div>
        <h2>{{ t('settings.onlineAccount') }}</h2>
        <p>{{ t('settings.onlineAccountHint') }}</p>
      </div>
    </header>

    <div class="settings-rows">
      <div v-if="accountState === 'browser'" class="setting-row">
        <span><small>{{ t('settings.onlineAccountBrowserOnly') }}</small></span>
      </div>

      <div v-else-if="accountState === 'checking'" class="setting-row">
        <span><small>{{ t('settings.onlineAccountChecking') }}</small></span>
        <v-progress-circular indeterminate size="18" width="2" color="primary"/>
      </div>

      <div v-else-if="accountState === 'loggedIn' && account" class="setting-row">
        <div class="account-identity">
          <v-avatar class="account-avatar" size="36" color="primary" variant="tonal">
            <v-img v-if="avatarSrc" :src="avatarSrc" :alt="account.displayName || account.email || ''" cover/>
            <span v-else class="account-avatar-initial">{{ avatarInitial }}</span>
          </v-avatar>
          <span>
            <strong>{{ account.displayName || account.email || t('settings.onlineAccount') }}</strong>
            <small>{{ account.displayName && account.email ? account.email : t('settings.onlineAccount') }}</small>
          </span>
        </div>
        <v-btn
          variant="tonal"
          rounded="lg"
          size="small"
          :loading="loggingOut"
          @click="logout"
        >
          {{ t('settings.onlineAccountLogout') }}
        </v-btn>
      </div>

      <div v-else-if="accountState === 'error'" class="setting-row">
        <span><small>{{ t('settings.onlineAccountNetworkError') }}</small></span>
        <v-btn variant="tonal" rounded="lg" size="small" @click="refreshAccount">
          {{ t('settings.onlineAccountRetry') }}
        </v-btn>
      </div>

      <div v-else class="setting-row">
        <div class="account-identity">
          <button
            type="button"
            class="account-avatar account-avatar-login"
            :title="t('settings.onlineAccountLogin')"
            @click="startLogin"
          >
            {{ t('settings.onlineAccountLogin') }}
          </button>
          <span>
            <strong>{{ t('settings.onlineAccountLoggedOut') }}</strong>
            <small>{{ t('settings.onlineAccountLoggedOutHint') }}</small>
          </span>
        </div>
      </div>
    </div>

  </section>
</template>

<style scoped>
.account-identity > span { display: flex; flex-direction: column; min-width: 0; gap: 3px; }
.account-identity {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.account-avatar { flex: 0 0 auto; }
.account-avatar-initial {
  font-size: 14px;
  font-weight: 640;
}
.account-avatar-login {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px dashed rgba(var(--v-theme-primary), 0.55);
  border-radius: 50%;
  background: rgba(var(--v-theme-primary), 0.08);
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-size: 10px;
  font-weight: 620;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.account-avatar-login:hover {
  border-style: solid;
  background: rgba(var(--v-theme-primary), 0.16);
}
.account-avatar-login:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.account-identity strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
