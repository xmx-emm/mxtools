<script setup lang="ts">
import {computed} from 'vue';
import {useI18n} from 'vue-i18n';
import {useSteamStore} from '@/stores/game/steam.ts';
import {steamAvatarUrl} from '@/utils/game/steam.ts';
import LauncherAccountTrigger from '@/components/game/common/LauncherAccountTrigger.vue';

const emits = defineEmits(['update_user']);
const gameStore = useSteamStore();
const { t } = useI18n();

const activeAvatarSrc = computed(() => steamAvatarUrl(gameStore.active_steam_user?.avatar));
const detailTitle = computed(() => {
  const id = gameStore.active_steam_user?.id;
  return id ? `id: ${id}` : undefined;
});
</script>

<template>
  <!-- 与 Apex 顶部账号切换共用 LauncherAccountTrigger，外观与交互保持一致。 -->
  <v-menu class="not_select">
    <v-list>
      <template v-if="gameStore.steam_users.length > 0">
        <v-list-item
          v-for="user in gameStore.steam_users"
          :key="user.id"
          @click="gameStore.set_active_steam_user(user); emits('update_user')"
        >
          <template #prepend>
            <v-avatar :title="user.config_path">
              <v-img
                v-if="steamAvatarUrl(user.avatar)"
                :src="steamAvatarUrl(user.avatar)"
                cover
                alt=""
              />
              <v-icon v-else icon="mdi-steam" />
            </v-avatar>
          </template>
          <v-list-item-title class="d-flex align-center flex-wrap ga-1">
            <span>{{ user.name }}</span>
            <span class="launcher-steam-mark" aria-hidden="true">
              <v-icon icon="mdi-steam" size="10" />
            </span>
          </v-list-item-title>
          <v-list-item-subtitle>{{ user.id }}</v-list-item-subtitle>
        </v-list-item>
      </template>
      <v-list-item v-else>
        {{ t('steam.emptyUserList') }}
      </v-list-item>
    </v-list>
    <template v-slot:activator="{ props }">
      <LauncherAccountTrigger
        v-bind="props"
        :name="gameStore.active_steam_user?.name || null"
        :avatar-src="activeAvatarSrc"
        kind="steam"
        :empty-text="t('steam.emptyUserList')"
        :detail-title="detailTitle"
      />
    </template>
  </v-menu>
</template>

<style scoped>
.launcher-steam-mark {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #1b2838;
  color: #ffffff;
}
</style>
