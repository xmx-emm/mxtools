<script setup lang="ts">
import {useI18n} from 'vue-i18n';
import {useOnlineAccount} from '@/composables/useOnlineAccount.ts';

const {t} = useI18n();
const {dialogOpen, loginStage, loginError, startLogin, closeDialog} = useOnlineAccount();

function onDialogModel(open: boolean) {
  if (!open) closeDialog();
}
</script>

<template>
  <v-dialog
    :model-value="dialogOpen"
    width="400"
    :persistent="false"
    @update:model-value="onDialogModel"
  >
    <v-card>
      <v-card-title>{{ t('settings.accountLoginTitle') }}</v-card-title>
      <v-card-text>
        <div v-if="loginStage === 'waiting'" class="account-login-status">
          <v-progress-circular indeterminate size="18" width="2" color="primary"/>
          <span>{{ t('settings.accountLoginWaiting') }}</span>
        </div>
        <template v-else>
          <p class="account-login-result">
            {{ loginStage === 'denied'
              ? t('settings.accountLoginDenied')
              : loginStage === 'expired'
                ? t('settings.accountLoginExpired')
                : loginError }}
          </p>
          <v-btn color="primary" variant="tonal" @click="startLogin">
            {{ t('settings.accountLoginRetry') }}
          </v-btn>
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer/>
        <v-btn variant="text" @click="closeDialog">{{ t('common.cancel') }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.account-login-status {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(var(--v-theme-on-surface), 0.72);
  font-size: 13px;
}
.account-login-result {
  margin: 0 0 12px;
  color: rgba(var(--v-theme-on-surface), 0.78);
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
</style>
