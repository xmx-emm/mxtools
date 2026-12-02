<script setup lang="ts">
import {onMounted} from 'vue';
import {useI18n} from 'vue-i18n';
import AddPortForwarding from '@/components/port_forwarding/AddPortForwarding.vue';
import ClearPortForwarding from '@/components/port_forwarding/ClearPortForwarding.vue';
import RequestAdministratorPrivileges from '@/components/utils/RequestAdministratorPrivileges.vue';
import BackupsPortForwarding from '@/components/backups/BackupsPortForwarding.vue';
import {usePortForwardingStore} from '@/stores/port_forwarding.ts';
import ListPortForwarding from '@/components/port_forwarding/ListPortForwarding.vue';

const { t } = useI18n();
const state = usePortForwardingStore();
onMounted(() => {
  void state.update().catch(() => {
    /* toast 已在 store.update 中处理 */
  });
});
</script>

<template>
  <div class="page-content d-flex flex-column">
    <RequestAdministratorPrivileges :text="t('portForwarding.requestAdmin')"/>
    <section class="app-section port-forwarding-header">
      <header class="app-section__header">
        <div>
          <h2 class="app-section__title">{{ t('portForwarding.title') }}</h2>
          <p class="app-section__subtitle">{{ t('portForwarding.description') }}</p>
        </div>
      </header>
      <div class="port-forwarding-actions">
        <BackupsPortForwarding @import_finished="state.update"/>
        <v-spacer/>
        <AddPortForwarding/>
        <v-btn @click="state.update" prepend-icon="mdi-refresh">{{ t('portForwarding.update') }}</v-btn>
        <ClearPortForwarding/>
      </div>
    </section>
    <section class="app-section port-forwarding-list">
      <ListPortForwarding/>
    </section>
  </div>
</template>
<style scoped>
.port-forwarding-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border-top: 1px solid var(--app-border);
}

.port-forwarding-actions :deep(.v-btn) {
  height: var(--app-control-height-action);
}

.port-forwarding-list {
  overflow: hidden;
}

.port-forwarding-list :deep(.v-table) {
  background: transparent;
}
</style>
