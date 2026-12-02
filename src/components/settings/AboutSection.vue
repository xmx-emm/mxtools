<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {openUrl} from '@tauri-apps/plugin-opener';
import {AUTHOR_BILIBILI_URL, GITHUB_AUTHOR_URL, GITHUB_PROJECT_URL, QQ_CHANNEL_URL} from '@/data/url_other.ts';
import avatarImg from '@/assets/images/avatar.jpg';
import alipaySponsorImg from '@/assets/images/sponsor/alipay.webp';
import wechatSponsorImg from '@/assets/images/sponsor/wechat.webp';
import type {AppInfo} from '@/types/app.ts';
import {fetchAppInfo} from '@/utils/app_info.ts';

const {t} = useI18n();
const appInfo = ref<AppInfo | null>(null);
const sponsorDialog = ref(false);
const licenseUrl = `${GITHUB_PROJECT_URL}/blob/master/LICENSE`;

onMounted(() => {
  fetchAppInfo()
    .then((info) => {
      appInfo.value = info;
    })
    .catch(() => {
      /* 非 Tauri 环境忽略 */
    });
});

const versionLine = computed(() => (appInfo.value ? t('about.versionLabel', {version: appInfo.value.version}) : ''));
const distributionLabel = computed(() => (appInfo.value ? t(`about.distribution.${appInfo.value.distribution}`) : ''));

const links = [
  {key: 'about.bilibili', url: AUTHOR_BILIBILI_URL},
  {key: 'about.qqChannel', url: QQ_CHANNEL_URL},
  {key: 'about.github', url: GITHUB_AUTHOR_URL},
  {key: 'about.project', url: GITHUB_PROJECT_URL},
];
const techStack = ['Tauri', 'Vue 3', 'Vuetify', 'TypeScript'];

function open(url: string) {
  void openUrl(url).catch(() => undefined);
}
</script>

<template>
  <section class="app-section settings-section about-app-section">
    <div class="about-identity">
      <img :src="avatarImg" alt="" class="about-avatar" draggable="false"/>
      <div class="about-identity-text">
        <h2>{{ t('about.appName') }}</h2>
        <p>
          <span v-if="versionLine">{{ versionLine }}</span>
          <span v-if="distributionLabel" class="about-distribution">{{ distributionLabel }}</span>
        </p>
      </div>
    </div>
    <p class="about-description">{{ t('about.description') }}</p>
    <div class="about-tech" :aria-label="techStack.join(', ')">
      <span v-for="tech in techStack" :key="tech">{{ tech }}</span>
    </div>
    <div class="about-links">
      <v-btn v-for="link in links" :key="link.key" variant="tonal" @click="open(link.url)">
        {{ t(link.key) }}
      </v-btn>
      <v-btn variant="tonal" color="primary" @click="sponsorDialog = true">{{ t('about.sponsor') }}</v-btn>
      <v-btn variant="text" @click="open(licenseUrl)">{{ t('about.license') }}</v-btn>
    </div>
    <p class="about-copyright">{{ t('about.copyright') }}</p>

    <v-dialog v-model="sponsorDialog" max-width="720" scrollable>
      <v-card>
        <v-card-title class="px-6 pt-5">{{ t('about.sponsorTitle') }}</v-card-title>
        <v-card-text class="px-6">
          <p class="text-body-2 text-on-surface-variant mb-4">{{ t('about.sponsorDescription') }}</p>
          <v-row dense>
            <v-col cols="12" sm="6">
              <v-card variant="outlined" class="sponsor-card pa-3 text-center">
                <div class="text-subtitle-2 mb-2">{{ t('about.alipay') }}</div>
                <v-img :src="alipaySponsorImg" :alt="t('about.alipayQrAlt')" height="300" contain class="sponsor-qr mx-auto"/>
              </v-card>
            </v-col>
            <v-col cols="12" sm="6">
              <v-card variant="outlined" class="sponsor-card pa-3 text-center">
                <div class="text-subtitle-2 mb-2">{{ t('about.wechat') }}</div>
                <v-img :src="wechatSponsorImg" :alt="t('about.wechatQrAlt')" height="300" contain class="sponsor-qr mx-auto"/>
              </v-card>
            </v-col>
          </v-row>
          <p class="text-caption text-on-surface-variant mt-4 mb-0">{{ t('about.sponsorDisclaimer') }}</p>
        </v-card-text>
        <v-divider/>
        <v-card-actions class="px-6 py-3">
          <v-spacer/>
          <v-btn color="primary" variant="text" @click="sponsorDialog = false">{{ t('common.close') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped>
.about-identity { display: flex; align-items: center; gap: 14px; padding: 16px 16px 0; }
.about-avatar { width: 56px; height: 56px; flex: 0 0 56px; border-radius: 12px; object-fit: cover; user-select: none; }
.about-identity-text { min-width: 0; }
.about-identity-text h2 { margin: 0; font-size: 17px; font-weight: 650; line-height: 1.3; }
.about-identity-text p {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0 0;
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.about-distribution {
  padding: 1px 6px;
  border-radius: var(--app-radius-sm);
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.12);
  font-size: 11px;
}
.about-description { margin: 12px 16px 0; color: rgba(var(--v-theme-on-surface), 0.78); font-size: 13px; line-height: 1.6; }
.about-tech { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 16px 0; }
.about-tech span {
  padding: 2px 8px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  color: rgba(var(--v-theme-on-surface), 0.66);
  font-size: 11px;
}
.about-links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; padding: 14px 16px 0; border-top: 1px solid var(--app-border); }
.about-links :deep(.v-btn) { height: var(--app-control-height-action); }
.about-copyright { margin: 12px 16px 14px; color: rgba(var(--v-theme-on-surface), 0.5); font-size: 11px; }
.sponsor-card { height: 100%; }
.sponsor-qr { max-width: 300px; }
</style>
