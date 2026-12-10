<script setup lang="ts">
import {computed, onMounted, reactive, ref, watch} from 'vue';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import {useApexStore} from '@/stores/game/apex.ts';
import {
  onlineAuthGetAccount,
  onlineMyPresets,
  onlinePresetAuthor,
  onlinePresetCover,
  onlinePresetDetail,
  onlinePresetSetCover,
  onlinePresetCommentCreate,
  onlinePresetCommentReplies,
  onlinePresetComments,
  onlinePresetLike,
  onlinePresetProfile,
  onlinePresetPublish,
  onlinePresetRemove,
  onlinePresetReport,
  onlinePresetRestore,
  onlinePresetRevise,
  onlinePresetSetReplyMail,
  onlinePresetUpdateInfo,
  onlinePresetUse,
  onlinePresetVersions,
  onlinePresetsList,
} from '@/ipc/commands.ts';
import type {
  OnlineAccount,
  OnlinePresetAuthorCard,
  OnlinePresetComment,
  OnlinePresetDetail,
  OnlinePresetListItem,
  OnlinePresetProfile,
  OnlinePresetScope,
  OnlinePresetVersion,
} from '@/types/online.ts';
import type {ApexConfigSnapshot} from '@/types/apex_config_snapshot.ts';
import {buildApexConfigSnapshot, parseApexConfigSnapshot} from '@/utils/game/apex_config_snapshot.ts';
import {
  buildPublishPayload,
  cleanPublishMultiline,
  cleanPublishText,
  launcherRefFromKey,
  loadApexSnapshotBaseline,
  ONLINE_PRESET_DESCRIPTION_MAX,
  ONLINE_PRESET_TITLE_MAX,
  type PublishRemoval,
} from '@/utils/game/apex_publish_payload.ts';
import {snapshotDetails, type SnapshotBlock} from '@/utils/game/apex_snapshot_details.ts';
import ApexSnapshotSection from './ApexSnapshotSection.vue';
import ApexLegendsIcon from '@/components/icons/ApexLegendsIcon.vue';
import coverScene1 from '@/assets/images/apex/cover_fallback/scene_1.webp';
import coverScene2 from '@/assets/images/apex/cover_fallback/scene_2.webp';
import coverScene3 from '@/assets/images/apex/cover_fallback/scene_3.webp';
import {openApexConfigSnapshotWindow} from '@/utils/windows.ts';
import {onlinePresetShareUrl, parseOnlinePresetReference} from '@/utils/game/apex_online_preset_link.ts';
import {openOnlinePresetPreview} from '@/utils/game/apex_online_preset_open.ts';
import {onlinePresetErrorText} from '@/utils/game/apex_online_preset_errors.ts';
import {writeText} from '@tauri-apps/plugin-clipboard-manager';
import {openUrl} from '@tauri-apps/plugin-opener';
import {markdownToPlainText, renderMarkdownLite} from '@/utils/markdown_lite.ts';
import MarkdownEditor from '@/components/common/MarkdownEditor.vue';
import {useOnlineAccount} from '@/composables/useOnlineAccount.ts';
import {IpcCommandError} from '@/ipc/error.ts';
import {
  onlinePresetPreviewAuthor,
  onlinePresetPreviewComments,
  onlinePresetPreviewCover,
  onlinePresetPreviewList,
  onlinePresetPreviewPayload,
  PREVIEW_ACCOUNT_ID,
} from '@/utils/game/apex_online_preset_preview.ts';
import {
  COVER_ACCEPT,
  coverFallbackHue,
  formatCompactCount,
  resizeCoverImage,
} from '@/utils/game/apex_online_preset_cover.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);
// Sample presets only for the plain Vite dev server; tests and the app use real IPC.
const usePreviewFixtures = !isTauriRuntime && import.meta.env.DEV && import.meta.env.MODE !== 'test';

const {t, locale} = useI18n();
const toast = useToast();
const apex_store = useApexStore();

type PanelView = 'browse' | 'mine';
const PAGE_SIZE = 20;
const COMMENT_PAGE_SIZE = 20;
const VERSION_NOTE_MAX = 200;

const view = ref<PanelView>('browse');
const items = ref<OnlinePresetListItem[]>([]);
const loading = ref(false);
const has_more = ref(false);
let list_generation = 0;
let list_request_id = 0;
const keyword = ref('');
const sort = ref<'latest' | 'popular'>('latest');
/** 点击作者后只看该作者的公开预设；工具栏显示可清除的筛选标签。 */
const author_filter = ref<{id: string; name: string} | null>(null);

/** 作者名片（含 Rust 下载的头像 data URL）与封面，按 id 懒加载并去重。 */
const authors = reactive<Record<string, OnlinePresetAuthorCard | null>>({});
const covers = reactive<Record<string, string | null>>({});
const author_requests = new Set<string>();
const cover_requests = new Set<string>();

function load_author(id: string | undefined) {
  if (!id || author_requests.has(id)) return;
  author_requests.add(id);
  if (usePreviewFixtures) {
    authors[id] = onlinePresetPreviewAuthor(id);
    return;
  }
  onlinePresetAuthor(id)
    .then(card => { authors[id] = card; })
    .catch(() => { authors[id] = null; author_requests.delete(id); });
}

function load_cover(preset: OnlinePresetListItem) {
  const version = preset.coverVersion;
  if (!version) return;
  const key = `${preset.id}@${version}`;
  if (cover_requests.has(key)) return;
  cover_requests.add(key);
  if (usePreviewFixtures) {
    covers[preset.id] = onlinePresetPreviewCover(preset.id);
    return;
  }
  onlinePresetCover(preset.id, version)
    .then(dataUrl => { covers[preset.id] = dataUrl; })
    .catch(() => { cover_requests.delete(key); });
}

watch(items, list => {
  for (const preset of list ?? []) {
    load_author(preset.author?.id);
    load_cover(preset);
  }
}, {immediate: true});

function cover_of(preset: OnlinePresetListItem): string | null {
  return preset.coverVersion ? covers[preset.id] ?? null : null;
}

/** 无封面时的默认场景：预先虚化的游戏实拍图，按预设 id 稳定选取一张。 */
const COVER_SCENES = [coverScene1, coverScene2, coverScene3];

function fallback_style(preset: OnlinePresetListItem) {
  const scene = COVER_SCENES[coverFallbackHue(preset.id) % COVER_SCENES.length];
  return {'--cover-scene': `url("${scene}")`};
}

function avatar_of(author: {id: string} | null | undefined): string | null {
  return author ? authors[author.id]?.avatar ?? null : null;
}

function initial_of(author: {displayName: string | null} | null | undefined): string {
  return Array.from(display_name(author))[0]?.toUpperCase() ?? '?';
}

function compact(value: number | undefined): string {
  return formatCompactCount(value ?? 0, locale.value);
}

function filter_by_author(preset: OnlinePresetListItem) {
  if (!preset.author || view.value !== 'browse') return;
  author_filter.value = {id: preset.author.id, name: display_name(preset.author)};
  reload();
}

/** 详情弹窗里点作者：关闭详情后只看该作者的预设（仅社区预设页）。 */
function filter_by_author_from_detail(preset: OnlinePresetListItem) {
  if (!preset.author || view.value !== 'browse') return;
  close_detail();
  filter_by_author(preset);
}

function clear_author_filter() {
  author_filter.value = null;
  reload();
}
// 登录走全局共享流程（与侧栏头像同一个登录窗口）；任一窗口登录/退出都会同步到这里。
const {account: shared_account, startLogin: start_login, refreshAccount: refresh_shared_account} = useOnlineAccount();
const account = ref<OnlineAccount | null>(!usePreviewFixtures
  ? shared_account.value
  : {id: PREVIEW_ACCOUNT_ID, email: null, displayName: '我（预览）'});
watch(shared_account, (value, previous) => {
  if (usePreviewFixtures) return;
  account.value = value;
  if (value?.id !== previous?.id && view.value === 'mine') reload();
});
const using_id = ref('');

const expanded_id = ref('');
/** 详情弹窗展示的预设；与评论共用 expanded_id，打开详情即加载评论。 */
const detail_preset = computed(() => (items.value ?? []).find(item => item.id === expanded_id.value) ?? null);
const detail_description_html = computed(() => renderMarkdownLite(detail_preset.value?.description));
const comments = ref<OnlinePresetComment[]>([]);
const comments_loading = ref(false);
const comments_has_more = ref(false);
const comments_more_loading = ref(false);
const replies_loading_id = ref('');
let comments_request_id = 0;
const comment_body = ref('');
const reply_to_id = ref('');
const reply_to_name = ref('');
const comment_sending = ref(false);
let comment_submit_id = 0;

function invalidate_comments() {
  comments_request_id += 1;
  comment_submit_id += 1;
  comment_sending.value = false;
  comments_loading.value = false;
  comments_more_loading.value = false;
  replies_loading_id.value = '';
}

/** 发布与更新版本共用同一个预览流程；更新版本时上传的是同一预设的新版本。 */
const publish_open = ref(false);
const publish_mode = ref<'publish' | 'revise'>('publish');
const revise_target = ref<OnlinePresetListItem | null>(null);
const revise_note = ref('');
const publish_title = ref('');
const publish_description = ref('');
const publishing = ref(false);
// 发布内容 = 当前配置相对游戏默认值的差异，并剔除设备/个人信息；预览与上传使用同一份草稿。
const publish_loading = ref(false);
const publish_error = ref('');
const publish_payload = ref<ApexConfigSnapshot | null>(null);
const publish_removed = ref<PublishRemoval[]>([]);
let publish_request_id = 0;
const publish_selection = reactive<Record<SnapshotBlock, boolean>>({
  launch: true, aiming: true, controller: true, gameSettings: true, bindings: true, video: true,
});
const PUBLISH_BLOCKS = [
  ['launch', 'blockLaunch'], ['aiming', 'blockAiming'], ['controller', 'blockController'],
  ['gameSettings', 'blockGameSettings'], ['bindings', 'blockBindings'], ['video', 'blockVideo'],
] as const;
const publish_blocks = computed(() => PUBLISH_BLOCKS.map(([id, label]) => {
  const rows = publish_payload.value ? snapshotDetails(publish_payload.value, id) : [];
  return {id, label: t('apex.configSnapshot.' + label), rows, available: rows.length > 0};
}));
function publish_selected(id: SnapshotBlock) {
  return publish_selection[id] && publish_blocks.value.some(block => block.id === id && block.available);
}
/** 详情弹窗的配置明细：读公开详情（不计使用次数），按区块列出该预设会修改的项。 */
const detail_config_snapshot = ref<ApexConfigSnapshot | null>(null);
const detail_config_loading = ref(false);
const detail_config_error = ref('');
let detail_config_request = 0;
const detail_config_blocks = computed(() => {
  const snapshot = detail_config_snapshot.value;
  if (!snapshot) return [];
  return PUBLISH_BLOCKS
    .map(([id, label]) => ({id, label: t('apex.configSnapshot.' + label), rows: snapshotDetails(snapshot, id)}))
    .filter(block => block.rows.length > 0);
});
const detail_config_count = computed(() => detail_config_blocks.value.reduce((sum, block) => sum + block.rows.length, 0));

async function load_detail_config(id: string) {
  const request_id = ++detail_config_request;
  detail_config_snapshot.value = null;
  detail_config_error.value = '';
  if (!id) {
    detail_config_loading.value = false;
    return;
  }
  detail_config_loading.value = true;
  try {
    const payload = usePreviewFixtures ? onlinePresetPreviewPayload(id) : (await onlinePresetDetail(id)).payload;
    const snapshot = parseApexConfigSnapshot(JSON.stringify(payload));
    if (request_id === detail_config_request) detail_config_snapshot.value = snapshot;
  } catch (error) {
    if (request_id !== detail_config_request) return;
    const code = error instanceof IpcCommandError ? error.code : undefined;
    const message = error instanceof Error ? error.message : String(error ?? '');
    const text = onlinePresetErrorText(code, message);
    detail_config_error.value = 'key' in text ? t(text.key) : text.text;
  } finally {
    if (request_id === detail_config_request) detail_config_loading.value = false;
  }
}
// 版本更新后重新读取，保证明细与当前版本一致。
watch(
  () => detail_preset.value ? `${detail_preset.value.id}\n${detail_preset.value.version ?? 1}` : '',
  key => { void load_detail_config(key.split('\n')[0]); },
);

const publish_has_changes = computed(() => publish_blocks.value.some(block => block.available));
const can_publish_selection = computed(() => publish_blocks.value.some(block => publish_selected(block.id)));
const publish_removed_device = computed(() => publish_removed.value.filter(item => item.reason === 'device').length);
const publish_removed_personal = computed(() => publish_removed.value.filter(item => item.reason === 'personal').length);
const publish_title_clean = computed(() => cleanPublishText(publish_title.value, ONLINE_PRESET_TITLE_MAX));
const can_submit_publish = computed(() => !publish_loading.value && can_publish_selection.value
  && (publish_mode.value === 'revise' ? Boolean(revise_target.value) : Boolean(publish_title_clean.value)));

/** 发布与编辑对话框里的封面草稿：data URL 或 null；edit_cover_dirty 表示需要上传/移除。 */
const publish_cover = ref<string | null>(null);
const edit_cover = ref<string | null>(null);
const edit_cover_dirty = ref(false);
const cover_busy = ref(false);
const cover_input = ref<HTMLInputElement | null>(null);
let cover_target: 'publish' | 'edit' = 'publish';

function pick_cover(target: 'publish' | 'edit') {
  cover_target = target;
  cover_input.value?.click();
}

async function on_cover_file(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (file) await apply_cover_file(cover_target, file);
}

/** 拖入封面框的图片：只取第一张图片文件，其余格式提示无效。 */
const cover_drag_target = ref<'publish' | 'edit' | null>(null);

function on_cover_dragover(target: 'publish' | 'edit', event: DragEvent) {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  cover_drag_target.value = target;
}

function on_cover_dragleave(event: DragEvent) {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  cover_drag_target.value = null;
}

async function on_cover_drop(target: 'publish' | 'edit', event: DragEvent) {
  event.preventDefault();
  cover_drag_target.value = null;
  if (cover_busy.value) return;
  const file = Array.from(event.dataTransfer?.files ?? []).find(item => item.type.startsWith('image/'));
  if (!file) {
    toast.error(t('apex.onlinePresets.coverInvalid'));
    return;
  }
  await apply_cover_file(target, file);
}

async function apply_cover_file(target: 'publish' | 'edit', file: File) {
  cover_target = target;
  cover_busy.value = true;
  try {
    const dataUrl = await resizeCoverImage(file);
    if (target === 'publish') publish_cover.value = dataUrl;
    else {
      edit_cover.value = dataUrl;
      edit_cover_dirty.value = true;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    toast.error(t(message === 'apex.onlinePresets.coverTooLarge' ? message : 'apex.onlinePresets.coverInvalid'));
  } finally {
    cover_busy.value = false;
  }
}

function clear_cover(target: 'publish' | 'edit') {
  if (target === 'publish') publish_cover.value = null;
  else {
    edit_cover.value = null;
    edit_cover_dirty.value = true;
  }
}

/** 上传或移除封面后同步卡片：直接用本地 data URL，不再回源下载。 */
async function save_cover(id: string, image: string | null) {
  const updated = await onlinePresetSetCover(id, image);
  merge_detail(updated);
  if (updated.coverVersion) cover_requests.add(`${id}@${updated.coverVersion}`);
  covers[id] = image;
}

const report_open = ref(false);
const report_target = ref('');
const report_reason = ref('OTHER');
const report_detail = ref('');
const reporting = ref(false);

const edit_open = ref(false);
const edit_target = ref<OnlinePresetListItem | null>(null);
const edit_title = ref('');
const edit_description = ref('');
const edit_saving = ref(false);
const edit_title_clean = computed(() => cleanPublishText(edit_title.value, ONLINE_PRESET_TITLE_MAX));

const remove_open = ref(false);
const remove_target = ref<OnlinePresetListItem | null>(null);
const status_busy_id = ref('');

const versions_open = ref(false);
const versions_target = ref<OnlinePresetListItem | null>(null);
const versions = ref<OnlinePresetVersion[]>([]);
const versions_loading = ref(false);
let versions_request_id = 0;

const profile = ref<OnlinePresetProfile | null>(null);
const profile_saving = ref(false);

const liking = new Set<string>();

const reason_options = computed(() => [
  {value: 'SPAM', title: t('apex.onlinePresets.reasonSpam')},
  {value: 'HARASSMENT', title: t('apex.onlinePresets.reasonHarassment')},
  {value: 'OFFTOPIC', title: t('apex.onlinePresets.reasonOfftopic')},
  {value: 'OTHER', title: t('apex.onlinePresets.reasonOther')},
]);

function scope_label(scope: OnlinePresetScope): string {
  if (scope === 'launchOptions') return t('apex.onlinePresets.scopeLaunch');
  if (scope === 'videoConfig') return t('apex.onlinePresets.scopeVideo');
  return t('apex.onlinePresets.scopeGameSettings');
}

function scope_icon(scope: OnlinePresetScope): string {
  if (scope === 'launchOptions') return 'mdi-rocket-launch-outline';
  if (scope === 'videoConfig') return 'mdi-monitor';
  return 'mdi-tune-variant';
}

/** 列表为空时区分「搜索无结果」「尚无预设」「我还没发布」，避免误导。 */
const searched_keyword = ref('');
const empty_text = computed(() => {
  if (view.value === 'mine') return t('apex.onlinePresets.emptyMine');
  return searched_keyword.value ? t('apex.onlinePresets.emptySearch') : t('apex.onlinePresets.emptyList');
});

function format_date(iso: string): string {
  return new Date(iso).toLocaleDateString();
}

/** 卡片封面空间有限：两位年份（26/10/31）。 */
function format_short_date(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {year: '2-digit', month: '2-digit', day: '2-digit'});
}

function display_name(author: {displayName: string | null} | null | undefined): string {
  return author?.displayName || t('apex.onlinePresets.anonymousAuthor');
}

function plain_description(preset: OnlinePresetListItem): string {
  return markdownToPlainText(preset.description);
}

function open_detail(preset: OnlinePresetListItem) {
  if (expanded_id.value === preset.id) return;
  if (is_removed(preset)) {
    invalidate_comments();
    comments.value = [];
    expanded_id.value = preset.id;
    return;
  }
  void toggle_comments(preset);
}

function close_detail() {
  invalidate_comments();
  expanded_id.value = '';
}

/** 说明中的链接交给系统浏览器；不在打开白名单内时改为复制链接。 */
async function on_markdown_click(event: MouseEvent) {
  const link = (event.target as HTMLElement | null)?.closest('a[data-href]');
  if (!link) return;
  event.preventDefault();
  const href = link.getAttribute('data-href') ?? '';
  try {
    await openUrl(href);
  } catch {
    try {
      await writeText(href);
      toast.info(t('apex.onlinePresets.linkCopied'));
    } catch (error) {
      toast_error(error);
    }
  }
}

function is_removed(preset: OnlinePresetListItem): boolean {
  return preset.status === 'REMOVED';
}

/** 作者在「浏览」里看到自己的预设时，也给出管理入口，不必先切到「我的」。 */
function is_own(preset: OnlinePresetListItem): boolean {
  return Boolean(account.value && preset.author?.id === account.value.id);
}

/** 登录确实失效（refresh 也被拒）时清掉本地账号并直接拉起登录，草稿保留在原对话框里。 */
function handle_session_expired(error: unknown): boolean {
  if (!(error instanceof IpcCommandError)) return false;
  if (error.code !== 'online_auth.session_expired' && error.code !== 'online_auth.not_logged_in') return false;
  account.value = null;
  void refresh_shared_account();
  toast.warning(t('apex.onlinePresets.sessionExpired'));
  void start_login();
  return true;
}

function toast_error(error: unknown) {
  if (handle_session_expired(error)) return;
  const code = error instanceof IpcCommandError ? error.code : undefined;
  const message = error instanceof Error ? error.message : String(error ?? '');
  const text = onlinePresetErrorText(code, message);
  toast.error('key' in text ? t(text.key) : text.text);
}

async function load_list(cursor?: string) {
  if (usePreviewFixtures) {
    // 浏览器预览：用示例数据渲染列表，便于在 Vite 中检查布局。
    if (cursor) return;
    items.value = onlinePresetPreviewList(view.value, keyword.value, sort.value, author_filter.value?.id);
    searched_keyword.value = view.value === 'mine' ? '' : keyword.value.trim();
    has_more.value = false;
    return;
  }
  const generation = list_generation;
  const request_id = ++list_request_id;
  const mine = view.value === 'mine';
  if (mine && !account.value) {
    items.value = [];
    has_more.value = false;
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const page = mine
      ? await onlineMyPresets({cursor, limit: PAGE_SIZE})
      : await onlinePresetsList({
        q: keyword.value.trim() || undefined,
        sort: sort.value,
        cursor,
        limit: PAGE_SIZE,
        author: author_filter.value?.id,
      });
    if (generation !== list_generation || request_id !== list_request_id) return;
    items.value = cursor ? [...items.value, ...page] : page;
    if (!cursor) searched_keyword.value = mine ? '' : keyword.value.trim();
    has_more.value = page.length === PAGE_SIZE;
  } catch (error) {
    if (generation === list_generation && request_id === list_request_id) toast_error(error);
  } finally {
    if (request_id === list_request_id) loading.value = false;
  }
}

function reload() {
  list_generation += 1;
  invalidate_comments();
  expanded_id.value = '';
  void load_list();
  if (view.value === 'mine') void load_profile();
}

function switch_view() {
  author_filter.value = null;
  items.value = [];
  has_more.value = false;
  reload();
}

function load_more() {
  if (loading.value || !has_more.value) return;
  const last = items.value[items.value.length - 1];
  if (last) void load_list(last.id);
}

async function refresh_account() {
  if (!isTauriRuntime) return;
  try {
    account.value = await onlineAuthGetAccount();
  } catch {
    account.value = null;
  }
}

async function load_profile() {
  if (!isTauriRuntime || !account.value) {
    profile.value = null;
    return;
  }
  try {
    profile.value = await onlinePresetProfile();
  } catch {
    profile.value = null;
  }
}

/** 回复邮件提醒；失败时回滚开关。 */
async function set_reply_mail(enabled: boolean | null) {
  if (!profile.value || profile_saving.value) return;
  const previous = profile.value;
  profile.value = {...previous, notifyReplies: Boolean(enabled)};
  profile_saving.value = true;
  try {
    profile.value = await onlinePresetSetReplyMail(Boolean(enabled));
  } catch (error) {
    profile.value = previous;
    toast_error(error);
  } finally {
    profile_saving.value = false;
  }
}

onMounted(async () => {
  await refresh_account();
  void load_list();
});

/** 使用：匿名 +1 → 取回 payload → 进入现有导入预览（可撤销）。 */
async function use_preset(preset: OnlinePresetListItem) {
  if (using_id.value) return;
  using_id.value = preset.id;
  try {
    const result = await onlinePresetUse(preset.id);
    const snapshot = parseApexConfigSnapshot(JSON.stringify(result.payload));
    await openApexConfigSnapshotWindow('import', undefined, apex_store.launcher_selection_key, JSON.stringify(snapshot));
  } catch (error) {
    toast_error(error);
  } finally {
    using_id.value = '';
  }
}

/** 复制公开分享链接；好友打开网页详情后可一键在 MxTools 中查看。 */
async function share_preset(preset: Pick<OnlinePresetListItem, 'id'>) {
  const url = onlinePresetShareUrl(preset.id);
  if (!url) return;
  try {
    await writeText(url);
    toast.success(t('apex.onlinePresets.shareCopied'));
  } catch (error) {
    toast_error(error);
  }
}

/** 搜索框里粘贴分享链接时直接打开预览，而不是当作关键词搜索。 */
async function search_or_open() {
  const id = parseOnlinePresetReference(keyword.value);
  if (!id) {
    reload();
    return;
  }
  if (using_id.value) return;
  using_id.value = id;
  try {
    await openOnlinePresetPreview(id);
  } catch (error) {
    toast_error(error);
  } finally {
    using_id.value = '';
  }
}

type LikeTarget = {id: string; liked?: boolean; likeCount?: number};

/** 乐观更新点赞，服务端结果为准；失败回滚。 */
async function toggle_like(target: 'preset' | 'comment', entity: LikeTarget) {
  if (!account.value) {
    void start_login();
    return;
  }
  const key = `${target}:${entity.id}`;
  if (liking.has(key)) return;
  liking.add(key);
  const previous_liked = entity.liked === true;
  const previous_count = entity.likeCount ?? 0;
  const next = !previous_liked;
  entity.liked = next;
  entity.likeCount = Math.max(0, previous_count + (next ? 1 : -1));
  try {
    const result = await onlinePresetLike({target, id: entity.id, liked: next});
    entity.liked = result.liked;
    entity.likeCount = result.likeCount;
  } catch (error) {
    entity.liked = previous_liked;
    entity.likeCount = previous_count;
    toast_error(error);
  } finally {
    liking.delete(key);
  }
}

async function toggle_comments(preset: OnlinePresetListItem) {
  invalidate_comments();
  if (expanded_id.value === preset.id) {
    expanded_id.value = '';
    return;
  }
  const request_id = comments_request_id;
  expanded_id.value = preset.id;
  comments.value = [];
  comments_has_more.value = false;
  comment_body.value = '';
  reply_to_id.value = '';
  reply_to_name.value = '';
  if (usePreviewFixtures) {
    comments.value = onlinePresetPreviewComments(preset.id);
    return;
  }
  comments_loading.value = true;
  try {
    const next_comments = await onlinePresetComments(preset.id);
    if (request_id !== comments_request_id || expanded_id.value !== preset.id) return;
    comments.value = next_comments;
    comments_has_more.value = next_comments.length === COMMENT_PAGE_SIZE;
  } catch (error) {
    if (request_id === comments_request_id && expanded_id.value === preset.id) toast_error(error);
  } finally {
    if (request_id === comments_request_id) comments_loading.value = false;
  }
}

async function load_more_comments() {
  const id = expanded_id.value;
  const last = comments.value[comments.value.length - 1];
  if (!id || !last || comments_more_loading.value) return;
  const request_id = comments_request_id;
  comments_more_loading.value = true;
  try {
    const page = await onlinePresetComments(id, last.id);
    if (request_id !== comments_request_id || expanded_id.value !== id) return;
    const seen = new Set(comments.value.map(comment => comment.id));
    comments.value = [...comments.value, ...page.filter(comment => !seen.has(comment.id))];
    comments_has_more.value = page.length === COMMENT_PAGE_SIZE;
  } catch (error) {
    if (request_id === comments_request_id && expanded_id.value === id) toast_error(error);
  } finally {
    if (request_id === comments_request_id) comments_more_loading.value = false;
  }
}

async function load_more_replies(comment: OnlinePresetComment) {
  const id = expanded_id.value;
  if (!id || replies_loading_id.value) return;
  const request_id = comments_request_id;
  replies_loading_id.value = comment.id;
  try {
    const page = await onlinePresetCommentReplies({
      id,
      parentId: comment.id,
      cursor: comment.childrenNextCursor ?? undefined,
    });
    if (request_id !== comments_request_id || expanded_id.value !== id) return;
    const children = comment.children ?? [];
    const seen = new Set(children.map(child => child.id));
    comment.children = [...children, ...page.items.filter(child => !seen.has(child.id))];
    comment.childrenHasMore = page.hasMore;
    comment.childrenNextCursor = page.nextCursor;
  } catch (error) {
    if (request_id === comments_request_id && expanded_id.value === id) toast_error(error);
  } finally {
    if (request_id === comments_request_id) replies_loading_id.value = '';
  }
}

/** 回复只有一层：回复楼中楼时挂到所在楼层，提示里显示被回复的人。 */
function start_reply(comment: OnlinePresetComment, root: OnlinePresetComment = comment) {
  if (!account.value) return;
  reply_to_id.value = root.id;
  reply_to_name.value = display_name(comment.author);
  comment_body.value = '';
}

function cancel_reply() {
  reply_to_id.value = '';
  reply_to_name.value = '';
  comment_body.value = '';
}

async function submit_comment() {
  const body = comment_body.value.trim();
  if (!body || !expanded_id.value || comment_sending.value) return;
  const id = expanded_id.value;
  const generation = list_generation;
  const request_id = comments_request_id;
  const submit_id = ++comment_submit_id;
  const is_current = () => generation === list_generation
    && request_id === comments_request_id && submit_id === comment_submit_id
    && expanded_id.value === id;
  comment_sending.value = true;
  try {
    await onlinePresetCommentCreate({
      id,
      body,
      parentId: reply_to_id.value || undefined,
    });
    toast.success(t('apex.onlinePresets.commentSuccess'));
    if (!is_current()) return;
    comment_body.value = '';
    reply_to_id.value = '';
    reply_to_name.value = '';
    const preset = items.value.find(item => item.id === id);
    if (preset) preset.commentCount += 1;
    const next_comments = await onlinePresetComments(id);
    if (!is_current()) return;
    comments.value = next_comments;
    comments_has_more.value = next_comments.length === COMMENT_PAGE_SIZE;
  } catch (error) {
    if (is_current()) toast_error(error);
  } finally {
    if (submit_id === comment_submit_id) comment_sending.value = false;
  }
}

/** 列表项只保留列表字段，避免把 payload 留在内存里。 */
function merge_detail(detail: OnlinePresetDetail) {
  const rest: Partial<OnlinePresetDetail> = {...detail};
  delete rest.payload;
  const index = items.value.findIndex(item => item.id === detail.id);
  if (index >= 0) items.value[index] = {...items.value[index], ...rest};
}

function reset_publish_selection(scopes?: OnlinePresetScope[]) {
  const all = !scopes;
  const game = all || scopes.includes('gameSettings');
  Object.assign(publish_selection, {
    launch: all || scopes.includes('launchOptions'),
    video: all || scopes.includes('videoConfig'),
    gameSettings: game, aiming: game, controller: game, bindings: game,
  });
}

function open_publish() {
  publish_mode.value = 'publish';
  revise_target.value = null;
  publish_title.value = '';
  publish_description.value = '';
  publish_cover.value = null;
  reset_publish_selection();
  publish_open.value = true;
  void load_publish_preview();
}

/** 更新版本：默认勾选该预设原有的范围，用当前配置生成新版本。 */
function open_revise(preset: OnlinePresetListItem) {
  if (is_removed(preset)) return;
  publish_mode.value = 'revise';
  revise_target.value = preset;
  revise_note.value = '';
  reset_publish_selection(preset.scopes);
  publish_open.value = true;
  void load_publish_preview();
}

async function load_publish_preview() {
  const request_id = ++publish_request_id;
  publish_loading.value = true;
  publish_error.value = '';
  publish_payload.value = null;
  publish_removed.value = [];
  try {
    const launcher = launcherRefFromKey(apex_store.launcher_selection_key);
    if (!launcher) throw new Error(t('apex.noLauncherAccount'));
    const [current, baseline] = await Promise.all([
      apex_store.build_config_snapshot({
        launchOptions: true, videoConfig: true, gameSettings: true, aiming: true, controller: true, bindings: true,
      }),
      loadApexSnapshotBaseline(launcher),
    ]);
    if (request_id !== publish_request_id) return;
    const result = buildPublishPayload(current, baseline);
    publish_payload.value = result.snapshot;
    publish_removed.value = result.removed;
  } catch (error) {
    if (request_id !== publish_request_id) return;
    const message = error instanceof Error ? error.message : String(error);
    publish_error.value = message.startsWith('apex.') ? t(message) : message;
  } finally {
    if (request_id === publish_request_id) publish_loading.value = false;
  }
}

/** 只上传预览中显示并勾选的差异项，不从 store 重新读取。 */
function build_selected_snapshot(draft: ApexConfigSnapshot) {
  return buildApexConfigSnapshot({
    selection: {
      launchOptions: publish_selected('launch'), videoConfig: publish_selected('video'),
      gameSettings: publish_selected('gameSettings'), aiming: publish_selected('aiming'),
      controller: publish_selected('controller'), bindings: publish_selected('bindings'),
    },
    launchOptionsRaw: draft.launchOptions?.raw,
    videoConfig: draft.videoConfig,
    gameSettings: draft.gameSettings,
  });
}

async function submit_publish() {
  const draft = publish_payload.value;
  if (!draft || !can_submit_publish.value || publishing.value) return;
  publishing.value = true;
  try {
    const snapshot = build_selected_snapshot(draft);
    if (publish_mode.value === 'revise') {
      const target = revise_target.value!;
      const updated = await onlinePresetRevise({
        id: target.id,
        payload: snapshot,
        note: cleanPublishText(revise_note.value, VERSION_NOTE_MAX) || undefined,
      });
      merge_detail(updated);
      toast.success(t('apex.onlinePresets.reviseSuccess', {version: updated.version ?? ''}));
      publish_open.value = false;
      return;
    }
    const published = await onlinePresetPublish({
      title: publish_title_clean.value,
      description: cleanPublishMultiline(publish_description.value, ONLINE_PRESET_DESCRIPTION_MAX) || undefined,
      payload: snapshot,
    });
    if (publish_cover.value) {
      // 封面失败不影响已发布的预设，作者可以稍后在「编辑」里重新设置。
      try {
        await onlinePresetSetCover(published.id, publish_cover.value);
      } catch (error) {
        toast_error(error);
      }
    }
    toast.success(t('apex.onlinePresets.publishSuccess'));
    publish_open.value = false;
    void share_preset(published);
    reload();
  } catch (error) {
    toast_error(error);
  } finally {
    publishing.value = false;
  }
}

function open_edit(preset: OnlinePresetListItem) {
  edit_target.value = preset;
  edit_title.value = preset.title;
  edit_description.value = preset.description ?? '';
  edit_cover.value = cover_of(preset);
  edit_cover_dirty.value = false;
  edit_open.value = true;
}

async function submit_edit() {
  const target = edit_target.value;
  const title = edit_title_clean.value;
  if (!target || !title || edit_saving.value) return;
  edit_saving.value = true;
  try {
    const updated = await onlinePresetUpdateInfo({
      id: target.id,
      title,
      description: cleanPublishMultiline(edit_description.value, ONLINE_PRESET_DESCRIPTION_MAX) || undefined,
    });
    merge_detail(updated);
    if (edit_cover_dirty.value) await save_cover(target.id, edit_cover.value);
    toast.success(t('apex.onlinePresets.editSuccess'));
    edit_open.value = false;
  } catch (error) {
    toast_error(error);
  } finally {
    edit_saving.value = false;
  }
}

function open_remove(preset: OnlinePresetListItem) {
  remove_target.value = preset;
  remove_open.value = true;
}

async function submit_remove() {
  const target = remove_target.value;
  if (!target || status_busy_id.value) return;
  status_busy_id.value = target.id;
  try {
    await onlinePresetRemove(target.id);
    const item = items.value.find(entry => entry.id === target.id);
    if (item) {
      item.status = 'REMOVED';
      item.moderated = false;
    }
    if (expanded_id.value === target.id) {
      invalidate_comments();
      expanded_id.value = '';
    }
    toast.success(t('apex.onlinePresets.removeSuccess'));
    remove_open.value = false;
  } catch (error) {
    toast_error(error);
  } finally {
    status_busy_id.value = '';
  }
}

async function restore_preset(preset: OnlinePresetListItem) {
  if (status_busy_id.value || preset.moderated) return;
  status_busy_id.value = preset.id;
  try {
    merge_detail(await onlinePresetRestore(preset.id));
    toast.success(t('apex.onlinePresets.restoreSuccess'));
  } catch (error) {
    toast_error(error);
  } finally {
    status_busy_id.value = '';
  }
}

async function open_versions(preset: OnlinePresetListItem) {
  const request_id = ++versions_request_id;
  versions_target.value = preset;
  versions.value = [];
  versions_open.value = true;
  versions_loading.value = true;
  try {
    const result = await onlinePresetVersions(preset.id);
    if (request_id === versions_request_id) versions.value = result;
  } catch (error) {
    if (request_id === versions_request_id) toast_error(error);
  } finally {
    if (request_id === versions_request_id) versions_loading.value = false;
  }
}

function open_report(preset: OnlinePresetListItem) {
  report_target.value = preset.id;
  report_reason.value = 'OTHER';
  report_detail.value = '';
  report_open.value = true;
}

async function submit_report() {
  if (!report_target.value || reporting.value) return;
  reporting.value = true;
  try {
    await onlinePresetReport({
      id: report_target.value,
      reason: report_reason.value,
      detail: report_detail.value.trim() || undefined,
    });
    toast.success(t('apex.onlinePresets.reportSuccess'));
    report_open.value = false;
  } catch (error) {
    toast_error(error);
  } finally {
    reporting.value = false;
  }
}
</script>

<template>
  <section class="online-presets-panel">
    <div class="online-presets-toolbar">
      <v-btn-toggle
        v-model="view"
        class="game-page-segmented-toggle"
        mandatory
        divided
        density="compact"
        color="primary"
        variant="text"
        border
        :aria-label="t('apex.onlinePresets.viewLabel')"
        @update:model-value="switch_view"
      >
        <v-btn size="small" value="browse">{{ t('apex.onlinePresets.viewBrowse') }}</v-btn>
        <v-btn size="small" value="mine">{{ t('apex.onlinePresets.viewMine') }}</v-btn>
      </v-btn-toggle>
      <template v-if="view === 'browse'">
        <v-text-field
          v-model="keyword"
          class="online-presets-search"
          density="compact"
          variant="outlined"
          hide-details
          clearable
          prepend-inner-icon="mdi-magnify"
          :placeholder="t('apex.onlinePresets.searchPlaceholder')"
          :aria-label="t('apex.onlinePresets.searchLabel')"
          @keyup.enter="search_or_open"
          @click:clear="reload"
        />
        <v-btn-toggle
          v-model="sort"
          class="game-page-segmented-toggle"
          mandatory
          divided
          density="compact"
          color="primary"
          variant="text"
          border
          :aria-label="t('apex.onlinePresets.sortLabel')"
          @update:model-value="reload"
        >
          <v-btn size="small" value="latest">{{ t('apex.onlinePresets.sortLatest') }}</v-btn>
          <v-btn size="small" value="popular">{{ t('apex.onlinePresets.sortPopular') }}</v-btn>
        </v-btn-toggle>
        <v-chip
          v-if="author_filter"
          class="online-presets-author-chip"
          size="small"
          color="primary"
          variant="tonal"
          closable
          prepend-icon="mdi-account-outline"
          :close-label="t('apex.onlinePresets.authorFilterClear')"
          @click:close="clear_author_filter"
        >
          {{ t('apex.onlinePresets.authorFilter', {name: author_filter.name}) }}
        </v-chip>
      </template>
      <v-btn
        icon="mdi-refresh"
        size="small"
        variant="text"
        density="compact"
        class="online-presets-icon-btn"
        :title="t('common.refresh')"
        :aria-label="t('common.refresh')"
        :loading="loading && items.length > 0"
        @click="reload"
      />
      <div class="online-presets-toolbar-end">
        <v-btn
          v-if="account"
          color="primary"
          variant="flat"
          size="small"
          prepend-icon="mdi-plus"
          class="online-presets-publish-btn"
          @click="open_publish"
        >
          {{ t('apex.onlinePresets.publishAction') }}
        </v-btn>
        <v-btn
          v-else
          color="primary"
          variant="tonal"
          size="small"
          prepend-icon="mdi-account-outline"
          class="online-presets-publish-btn online-presets-login-btn"
          :title="t('apex.onlinePresets.publishNeedLogin')"
          @click="start_login"
        >
          {{ t('apex.onlinePresets.publishLoginAction') }}
        </v-btn>
      </div>
    </div>

    <div v-if="view === 'mine' && account && profile" class="online-presets-mine-bar">
      <v-icon icon="mdi-email-outline" size="16"/>
      <div class="online-presets-mine-bar-text">
        <span>{{ t('apex.onlinePresets.replyMailLabel') }}</span>
        <small v-if="profile.hasEmail === false">{{ t('apex.onlinePresets.replyMailNoEmail') }}</small>
        <small v-else>{{ t('apex.onlinePresets.replyMailHint') }}</small>
      </div>
      <v-switch
        :model-value="profile.notifyReplies === true"
        class="online-presets-mail-switch"
        color="primary"
        density="compact"
        hide-details
        inset
        :disabled="profile_saving || profile.hasEmail === false"
        :aria-label="t('apex.onlinePresets.replyMailLabel')"
        @update:model-value="set_reply_mail"
      />
    </div>

    <div class="online-presets-scroll">
      <div v-if="view === 'mine' && !account" class="online-presets-empty">
        <span class="online-presets-empty-icon" aria-hidden="true">
          <v-icon icon="mdi-account-outline" size="26"/>
        </span>
        <p>{{ t('apex.onlinePresets.mineNeedLogin') }}</p>
        <v-btn color="primary" variant="tonal" size="small" class="online-presets-publish-btn" @click="start_login">
          {{ t('settings.onlineAccountLogin') }}
        </v-btn>
      </div>
      <div v-else-if="loading && !items.length" class="online-presets-skeletons" aria-busy="true">
        <div v-for="index in 6" :key="index" class="online-preset-skeleton">
          <span class="online-preset-skeleton-line is-cover"/>
          <span class="online-preset-skeleton-line is-title"/>
          <span class="online-preset-skeleton-line is-chips"/>
          <span class="online-preset-skeleton-line is-meta"/>
        </div>
      </div>
      <div v-else-if="!items.length" class="online-presets-empty">
        <span class="online-presets-empty-icon" aria-hidden="true">
          <v-icon icon="mdi-cloud-outline" size="26"/>
        </span>
        <p>{{ empty_text }}</p>
      </div>

      <ul v-else class="online-presets-list">
        <li
          v-for="preset in items"
          :key="preset.id"
          class="online-preset-card"
          :class="{'is-active': expanded_id === preset.id, 'is-removed': is_removed(preset)}"
          tabindex="0"
          :aria-label="t('apex.onlinePresets.openDetail', {title: preset.title})"
          @click="open_detail(preset)"
          @keydown.enter.self.prevent="open_detail(preset)"
        >
          <div class="online-preset-cover" :style="fallback_style(preset)">
            <img
              v-if="cover_of(preset)"
              class="online-preset-cover-img"
              :src="cover_of(preset) ?? undefined"
              alt=""
              decoding="async"
            >
            <span v-else class="online-preset-cover-fallback" aria-hidden="true">
              <ApexLegendsIcon class="online-preset-cover-logo" :size="34"/>
            </span>
            <span class="online-preset-cover-badges">
              <span
                v-if="view === 'mine' || (preset.version ?? 1) > 1"
                class="online-preset-badge is-version"
                :title="preset.versionNote || undefined"
              >
                {{ t('apex.onlinePresets.versionLabel', {version: preset.version ?? 1}) }}
              </span>
              <span v-if="is_removed(preset)" class="online-preset-badge" :class="{'is-warning': preset.moderated}">
                {{ preset.moderated ? t('apex.onlinePresets.statusModerated') : t('apex.onlinePresets.statusRemoved') }}
              </span>
            </span>
            <span class="online-preset-cover-actions" @click.stop @keydown.stop>
              <v-btn
                v-if="!is_removed(preset)"
                icon="mdi-share-variant-outline"
                size="small"
                variant="text"
                density="compact"
                class="online-preset-cover-btn"
                :title="t('apex.onlinePresets.shareTitle')"
                :aria-label="t('apex.onlinePresets.shareAction')"
                @click="share_preset(preset)"
              />
              <v-menu
                v-if="view === 'mine' || is_own(preset) || (account && preset.author?.id !== account.id)"
                location="bottom end"
              >
                <template #activator="{props: menu_props}">
                  <v-btn
                    v-bind="menu_props"
                    icon="mdi-dots-horizontal"
                    size="small"
                    variant="text"
                    density="compact"
                    class="online-preset-cover-btn"
                    :title="t('apex.onlinePresets.moreActions')"
                    :aria-label="t('apex.onlinePresets.moreActions')"
                  />
                </template>
                <v-list density="compact" class="online-preset-menu">
                  <template v-if="view === 'mine' || is_own(preset)">
                    <v-list-item
                      v-if="view !== 'mine'"
                      prepend-icon="mdi-cloud-upload-outline"
                      :title="t('apex.onlinePresets.reviseAction')"
                      :disabled="is_removed(preset)"
                      @click="open_revise(preset)"
                    />
                    <v-list-item
                      prepend-icon="mdi-pencil-outline"
                      :title="t('apex.onlinePresets.editAction')"
                      @click="open_edit(preset)"
                    />
                    <v-list-item
                      prepend-icon="mdi-history"
                      :title="t('apex.onlinePresets.versionsAction')"
                      @click="open_versions(preset)"
                    />
                    <v-list-item
                      v-if="is_removed(preset)"
                      prepend-icon="mdi-archive-arrow-up-outline"
                      :title="t('apex.onlinePresets.restoreAction')"
                      :subtitle="preset.moderated ? t('apex.onlinePresets.restoreModerated') : undefined"
                      :disabled="preset.moderated || status_busy_id === preset.id"
                      @click="restore_preset(preset)"
                    />
                    <v-list-item
                      v-else
                      prepend-icon="mdi-archive-arrow-down-outline"
                      :title="t('apex.onlinePresets.removeAction')"
                      :disabled="status_busy_id === preset.id"
                      @click="open_remove(preset)"
                    />
                  </template>
                  <v-list-item
                    v-else
                    prepend-icon="mdi-flag-outline"
                    :title="t('apex.onlinePresets.reportAction')"
                    @click="open_report(preset)"
                  />
                </v-list>
              </v-menu>
            </span>
            <span class="online-preset-cover-stats">
              <span class="online-preset-cover-stat" :title="t('apex.onlinePresets.usageCount', {count: preset.usageCount})">
                <v-icon icon="mdi-download" size="13"/>
                {{ compact(preset.usageCount) }}
              </span>
              <button
                type="button"
                class="online-preset-cover-stat online-preset-cover-like"
                :class="{'is-liked': preset.liked}"
                :aria-pressed="preset.liked === true"
                :disabled="is_removed(preset)"
                :title="t('apex.onlinePresets.likeAction') + ' · ' + t('apex.onlinePresets.likeCount', {count: preset.likeCount ?? 0})"
                @click.stop="toggle_like('preset', preset)"
              >
                <v-icon :icon="preset.liked ? 'mdi-heart' : 'mdi-heart-outline'" size="13"/>
                {{ compact(preset.likeCount ?? 0) }}
              </button>
              <span class="online-preset-cover-stat" :title="t('apex.onlinePresets.commentCount', {count: preset.commentCount})">
                <v-icon icon="mdi-comment-outline" size="13"/>
                {{ compact(preset.commentCount) }}
              </span>
              <span class="online-preset-cover-scopes">
                <v-icon
                  v-for="scope in preset.scopes"
                  :key="scope"
                  class="online-preset-cover-scope"
                  :icon="scope_icon(scope)"
                  :title="scope_label(scope)"
                  :aria-label="scope_label(scope)"
                  aria-hidden="false"
                  role="img"
                  size="13"
                />
              </span>
              <span class="online-preset-cover-date" :title="t('apex.onlinePresets.updatedAt')">
                {{ format_short_date(view === 'mine' ? preset.updatedAt : preset.createdAt) }}
              </span>
            </span>
          </div>

          <div class="online-preset-body">
            <h3 class="online-preset-title" :title="preset.title">{{ preset.title }}</h3>
            <p class="online-preset-desc">
              {{ plain_description(preset) || t('apex.onlinePresets.noDescription') }}
            </p>

            <div class="online-preset-meta">
              <v-menu
                v-if="view === 'browse' && preset.author"
                open-on-hover
                :open-delay="350"
                :close-delay="120"
                location="top start"
                offset="6"
              >
                <template #activator="{props: menu_props}">
                  <button
                    v-bind="menu_props"
                    type="button"
                    class="online-preset-author"
                    :title="t('apex.onlinePresets.onlyThisAuthor')"
                    @click.stop="filter_by_author(preset)"
                  >
                    <span class="online-preset-avatar">
                      <img v-if="avatar_of(preset.author)" :src="avatar_of(preset.author) ?? undefined" alt="">
                      <template v-else>{{ initial_of(preset.author) }}</template>
                    </span>
                    <span class="online-preset-author-name">{{ display_name(preset.author) }}</span>
                  </button>
                </template>
                <div class="online-preset-author-card">
                  <div class="online-preset-author-card-head">
                    <span class="online-preset-avatar is-large">
                      <img v-if="avatar_of(preset.author)" :src="avatar_of(preset.author) ?? undefined" alt="">
                      <template v-else>{{ initial_of(preset.author) }}</template>
                    </span>
                    <strong>{{ display_name(preset.author) }}</strong>
                  </div>
                  <dl class="online-preset-author-stats">
                    <div>
                      <dt>{{ t('apex.onlinePresets.authorPresets') }}</dt>
                      <dd>{{ authors[preset.author.id] ? compact(authors[preset.author.id]?.presetCount) : '–' }}</dd>
                    </div>
                    <div>
                      <dt>{{ t('apex.onlinePresets.authorUsage') }}</dt>
                      <dd>{{ authors[preset.author.id] ? compact(authors[preset.author.id]?.usageCount) : '–' }}</dd>
                    </div>
                    <div>
                      <dt>{{ t('apex.onlinePresets.authorLikes') }}</dt>
                      <dd>{{ authors[preset.author.id] ? compact(authors[preset.author.id]?.likeCount) : '–' }}</dd>
                    </div>
                  </dl>
                  <v-btn
                    v-if="author_filter?.id !== preset.author.id"
                    block
                    variant="tonal"
                    color="primary"
                    size="small"
                    prepend-icon="mdi-filter-variant"
                    @click="filter_by_author(preset)"
                  >
                    {{ t('apex.onlinePresets.onlyThisAuthor') }}
                  </v-btn>
                </div>
              </v-menu>
              <span class="online-preset-meta-end">
                <v-btn
                  v-if="view === 'mine'"
                  color="primary"
                  variant="tonal"
                  size="small"
                  prepend-icon="mdi-cloud-upload-outline"
                  class="online-preset-use"
                  :disabled="is_removed(preset)"
                  :title="is_removed(preset) ? t('apex.onlinePresets.reviseNeedRestore') : t('apex.onlinePresets.reviseTip')"
                  @click.stop="open_revise(preset)"
                >
                  {{ t('apex.onlinePresets.reviseShort') }}
                </v-btn>
                <v-btn
                  v-else
                  color="primary"
                  variant="tonal"
                  size="small"
                  prepend-icon="mdi-tray-arrow-down"
                  class="online-preset-use"
                  :loading="using_id === preset.id"
                  :disabled="Boolean(using_id) && using_id !== preset.id"
                  :title="t('apex.onlinePresets.useTip')"
                  @click.stop="use_preset(preset)"
                >
                  {{ t('apex.onlinePresets.useAction') }}
                </v-btn>
              </span>
            </div>
          </div>
        </li>
      </ul>

      <div v-if="has_more && items.length" class="online-presets-more">
        <v-btn
          variant="text"
          size="small"
          prepend-icon="mdi-chevron-down"
          :loading="loading"
          @click="load_more"
        >
          {{ t('apex.onlinePresets.loadMore') }}
        </v-btn>
      </div>
    </div>

    <v-dialog
      :model-value="Boolean(detail_preset)"
      max-width="880"
      scrollable
      @update:model-value="value => { if (!value) close_detail(); }"
    >
      <v-card v-if="detail_preset" class="online-preset-detail">
        <div class="online-preset-detail-scroll">
          <div class="online-preset-detail-hero">
            <div class="online-preset-detail-cover" :style="fallback_style(detail_preset)">
              <img v-if="cover_of(detail_preset)" :src="cover_of(detail_preset) ?? undefined" alt="">
              <span v-else class="online-preset-cover-fallback is-large" aria-hidden="true">
                <ApexLegendsIcon class="online-preset-cover-logo" :size="64"/>
              </span>
            </div>
            <div class="online-preset-detail-info">
              <h2 class="online-preset-detail-title">{{ detail_preset.title }}</h2>
              <div class="online-preset-detail-author">
                <template v-if="detail_preset.author">
                  <v-menu
                    open-on-hover
                    :open-delay="350"
                    :close-delay="120"
                    location="bottom start"
                    offset="6"
                  >
                    <template #activator="{props: menu_props}">
                      <button
                        v-bind="menu_props"
                        type="button"
                        class="online-preset-author is-detail"
                        :title="view === 'browse' ? t('apex.onlinePresets.onlyThisAuthor') : undefined"
                        @click="filter_by_author_from_detail(detail_preset)"
                      >
                        <span class="online-preset-avatar">
                          <img v-if="avatar_of(detail_preset.author)" :src="avatar_of(detail_preset.author) ?? undefined" alt="">
                          <template v-else>{{ initial_of(detail_preset.author) }}</template>
                        </span>
                        <span class="online-preset-author-name online-preset-detail-author-name">{{ display_name(detail_preset.author) }}</span>
                      </button>
                    </template>
                    <div class="online-preset-author-card">
                      <div class="online-preset-author-card-head">
                        <span class="online-preset-avatar is-large">
                          <img v-if="avatar_of(detail_preset.author)" :src="avatar_of(detail_preset.author) ?? undefined" alt="">
                          <template v-else>{{ initial_of(detail_preset.author) }}</template>
                        </span>
                        <strong>{{ display_name(detail_preset.author) }}</strong>
                      </div>
                      <dl class="online-preset-author-stats">
                        <div>
                          <dt>{{ t('apex.onlinePresets.authorPresets') }}</dt>
                          <dd>{{ authors[detail_preset.author.id] ? compact(authors[detail_preset.author.id]?.presetCount) : '–' }}</dd>
                        </div>
                        <div>
                          <dt>{{ t('apex.onlinePresets.authorUsage') }}</dt>
                          <dd>{{ authors[detail_preset.author.id] ? compact(authors[detail_preset.author.id]?.usageCount) : '–' }}</dd>
                        </div>
                        <div>
                          <dt>{{ t('apex.onlinePresets.authorLikes') }}</dt>
                          <dd>{{ authors[detail_preset.author.id] ? compact(authors[detail_preset.author.id]?.likeCount) : '–' }}</dd>
                        </div>
                      </dl>
                      <v-btn
                        v-if="view === 'browse' && author_filter?.id !== detail_preset.author.id"
                        block
                        variant="tonal"
                        color="primary"
                        size="small"
                        prepend-icon="mdi-filter-variant"
                        @click="filter_by_author_from_detail(detail_preset)"
                      >
                        {{ t('apex.onlinePresets.onlyThisAuthor') }}
                      </v-btn>
                    </div>
                  </v-menu>
                  <span aria-hidden="true">·</span>
                </template>
                <span>{{ format_date(view === 'mine' ? detail_preset.updatedAt : detail_preset.createdAt) }}</span>
                <span
                  v-if="(detail_preset.version ?? 1) > 1"
                  class="online-preset-detail-version"
                  :title="detail_preset.versionNote || undefined"
                >
                  · {{ t('apex.onlinePresets.versionLabel', {version: detail_preset.version ?? 1}) }}
                </span>
              </div>
              <div class="online-preset-scopes is-wrap">
                <span v-for="scope in detail_preset.scopes" :key="scope" class="online-preset-scope">
                  <v-icon :icon="scope_icon(scope)" size="12"/>
                  {{ scope_label(scope) }}
                </span>
              </div>
              <div class="online-preset-detail-stats">
                <span class="online-preset-stat" :title="t('apex.onlinePresets.usageCount', {count: detail_preset.usageCount})">
                  <v-icon icon="mdi-download" size="14"/>
                  {{ compact(detail_preset.usageCount) }}
                </span>
                <button
                  type="button"
                  class="online-preset-link"
                  :class="{'is-liked': detail_preset.liked}"
                  :aria-pressed="detail_preset.liked === true"
                  :disabled="is_removed(detail_preset)"
                  :title="t('apex.onlinePresets.likeAction')"
                  @click="toggle_like('preset', detail_preset)"
                >
                  <v-icon :icon="detail_preset.liked ? 'mdi-heart' : 'mdi-heart-outline'" size="14"/>
                  {{ compact(detail_preset.likeCount ?? 0) }}
                </button>
                <span class="online-preset-stat" :title="t('apex.onlinePresets.commentCount', {count: detail_preset.commentCount})">
                  <v-icon icon="mdi-comment-outline" size="14"/>
                  {{ compact(detail_preset.commentCount) }}
                </span>
              </div>
              <div class="online-preset-detail-actions">
                <v-btn
                  v-if="!is_removed(detail_preset)"
                  variant="text"
                  prepend-icon="mdi-share-variant-outline"
                  class="online-preset-detail-btn"
                  :title="t('apex.onlinePresets.shareTitle')"
                  @click="share_preset(detail_preset)"
                >
                  {{ t('apex.onlinePresets.shareAction') }}
                </v-btn>
                <v-btn
                  v-if="view === 'mine' || is_own(detail_preset)"
                  variant="text"
                  prepend-icon="mdi-pencil-outline"
                  class="online-preset-detail-btn"
                  @click="open_edit(detail_preset)"
                >
                  {{ t('apex.onlinePresets.editAction') }}
                </v-btn>
                <v-btn
                  v-if="view === 'mine'"
                  color="primary"
                  variant="flat"
                  prepend-icon="mdi-cloud-upload-outline"
                  class="online-preset-detail-btn"
                  :disabled="is_removed(detail_preset)"
                  :title="is_removed(detail_preset) ? t('apex.onlinePresets.reviseNeedRestore') : t('apex.onlinePresets.reviseTip')"
                  @click="open_revise(detail_preset)"
                >
                  {{ t('apex.onlinePresets.reviseAction') }}
                </v-btn>
                <v-btn
                  v-else
                  color="primary"
                  variant="flat"
                  prepend-icon="mdi-tray-arrow-down"
                  class="online-preset-detail-btn"
                  :loading="using_id === detail_preset.id"
                  :disabled="Boolean(using_id) && using_id !== detail_preset.id"
                  :title="t('apex.onlinePresets.useTip')"
                  @click="use_preset(detail_preset)"
                >
                  {{ t('apex.onlinePresets.useAction') }}
                </v-btn>
              </div>
            </div>
            <v-btn
              class="online-preset-detail-close"
              icon="mdi-close"
              variant="text"
              size="small"
              :aria-label="t('common.close')"
              @click="close_detail"
            />
          </div>

          <section class="online-preset-detail-section">
            <h3 class="online-preset-detail-heading">{{ t('apex.onlinePresets.detailDescription') }}</h3>
            <!-- eslint-disable-next-line vue/no-v-html -- renderMarkdownLite 先整体转义，只输出白名单标签 -->
            <div v-if="detail_preset.description" class="online-preset-markdown md-markdown" @click="on_markdown_click" v-html="detail_description_html"/>
            <p v-else class="online-preset-muted">{{ t('apex.onlinePresets.noDescription') }}</p>
            <p v-if="detail_preset.versionNote" class="online-preset-detail-note">
              <v-icon icon="mdi-history" size="13"/>
              {{ t('apex.onlinePresets.versionLabel', {version: detail_preset.version ?? 1}) }} · {{ detail_preset.versionNote }}
            </p>
          </section>

          <section class="online-preset-detail-section">
            <h3 class="online-preset-detail-heading">
              {{ t('apex.onlinePresets.detailConfig') }}
              <span v-if="detail_config_count" class="online-preset-detail-count">
                {{ t('apex.onlinePresets.detailConfigCount', {count: detail_config_count}) }}
              </span>
            </h3>
            <p v-if="detail_config_loading" class="online-preset-muted">{{ t('apex.onlinePresets.detailConfigLoading') }}</p>
            <p v-else-if="detail_config_error" class="online-preset-muted">{{ detail_config_error }}</p>
            <p v-else-if="!detail_config_blocks.length" class="online-preset-muted">{{ t('apex.onlinePresets.detailConfigEmpty') }}</p>
            <template v-else>
              <div class="online-preset-detail-config">
                <ApexSnapshotSection
                  v-for="block in detail_config_blocks"
                  :key="block.id"
                  readonly
                  :title="block.label"
                  :rows="block.rows"
                />
              </div>
              <p class="online-preset-detail-note">
                <v-icon icon="mdi-information-outline" size="13"/>
                {{ t('apex.onlinePresets.detailConfigHint') }}
              </p>
            </template>
          </section>

          <section v-if="!is_removed(detail_preset)" class="online-preset-detail-section online-preset-comments">
            <h3 class="online-preset-detail-heading">
              {{ t('apex.onlinePresets.detailComments', {count: detail_preset.commentCount}) }}
            </h3>
            <div v-if="comments_loading" class="online-presets-loading">
              <v-progress-circular indeterminate size="18" width="2" color="primary"/>
            </div>
            <template v-else>
              <p v-if="!comments.length" class="online-preset-muted">
                {{ t('apex.onlinePresets.commentEmpty') }}
              </p>
              <div
                v-for="comment in comments"
                :key="comment.id"
                class="online-preset-comment"
                :class="{'is-reply-target': reply_to_id === comment.id}"
              >
                <div class="online-preset-comment-head">
                  <span class="online-preset-comment-author">{{ display_name(comment.author) }}</span>
                  <span class="online-preset-comment-date">{{ format_date(comment.createdAt) }}</span>
                  <span class="online-preset-comment-actions">
                    <button
                      type="button"
                      class="online-preset-link"
                      :class="{'is-liked': comment.liked}"
                      :aria-pressed="comment.liked === true"
                      :title="t('apex.onlinePresets.likeAction')"
                      @click="toggle_like('comment', comment)"
                    >
                      <v-icon :icon="comment.liked ? 'mdi-heart' : 'mdi-heart-outline'" size="12"/>
                      {{ comment.likeCount ?? 0 }}
                    </button>
                    <button
                      v-if="account"
                      type="button"
                      class="online-preset-link"
                      @click="start_reply(comment)"
                    >
                      <v-icon icon="mdi-reply" size="12"/>
                      {{ t('apex.onlinePresets.replyAction') }}
                    </button>
                  </span>
                </div>
                <p class="online-preset-comment-body">{{ comment.body }}</p>
                <div
                  v-for="child in comment.children ?? []"
                  :key="child.id"
                  class="online-preset-comment online-preset-comment--child"
                >
                  <div class="online-preset-comment-head">
                    <span class="online-preset-comment-author">{{ display_name(child.author) }}</span>
                    <span class="online-preset-comment-date">{{ format_date(child.createdAt) }}</span>
                    <span class="online-preset-comment-actions">
                      <button
                        type="button"
                        class="online-preset-link"
                        :class="{'is-liked': child.liked}"
                        :aria-pressed="child.liked === true"
                        :title="t('apex.onlinePresets.likeAction')"
                        @click="toggle_like('comment', child)"
                      >
                        <v-icon :icon="child.liked ? 'mdi-heart' : 'mdi-heart-outline'" size="12"/>
                        {{ child.likeCount ?? 0 }}
                      </button>
                      <button
                        v-if="account"
                        type="button"
                        class="online-preset-link"
                        @click="start_reply(child, comment)"
                      >
                        <v-icon icon="mdi-reply" size="12"/>
                        {{ t('apex.onlinePresets.replyAction') }}
                      </button>
                    </span>
                  </div>
                  <p class="online-preset-comment-body">{{ child.body }}</p>
                </div>
                <button
                  v-if="comment.childrenHasMore === true"
                  type="button"
                  class="online-preset-link online-preset-more-replies"
                  :disabled="replies_loading_id === comment.id"
                  @click="load_more_replies(comment)"
                >
                  <v-icon icon="mdi-chevron-down" size="12"/>
                  {{ t('apex.onlinePresets.loadMoreReplies') }}
                </button>
              </div>
              <div v-if="comments_has_more" class="online-presets-more">
                <v-btn
                  variant="text"
                  size="small"
                  prepend-icon="mdi-chevron-down"
                  :loading="comments_more_loading"
                  @click="load_more_comments"
                >
                  {{ t('apex.onlinePresets.loadMoreComments') }}
                </v-btn>
              </div>
            </template>

            <div v-if="account" class="online-preset-comment-editor">
              <span v-if="reply_to_id" class="online-preset-replying">
                <v-icon icon="mdi-reply" size="12"/>
                {{ t('apex.onlinePresets.replying', {name: reply_to_name}) }}
                <button type="button" class="online-preset-link" @click="cancel_reply">
                  {{ t('common.cancel') }}
                </button>
              </span>
              <v-text-field
                v-model="comment_body"
                class="online-preset-comment-input"
                density="compact"
                variant="outlined"
                hide-details
                maxlength="1000"
                :placeholder="t('apex.onlinePresets.commentPlaceholder')"
                @keyup.enter="submit_comment"
              />
              <v-btn
                color="primary"
                variant="tonal"
                size="small"
                prepend-icon="mdi-send"
                class="online-preset-comment-send"
                :loading="comment_sending"
                :disabled="!comment_body.trim()"
                @click="submit_comment"
              >
                {{ t('apex.onlinePresets.commentSubmit') }}
              </v-btn>
            </div>
            <p v-else class="online-preset-muted online-preset-login-row">
              <span>{{ t('apex.onlinePresets.commentNeedLogin') }}</span>
              <v-btn
                color="primary"
                variant="text"
                size="small"
                class="online-preset-login-link"
                @click="start_login"
              >
                {{ t('settings.onlineAccountLogin') }}
              </v-btn>
            </p>
          </section>
        </div>
      </v-card>
    </v-dialog>

    <input
      ref="cover_input"
      type="file"
      class="online-presets-file-input"
      :accept="COVER_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="on_cover_file"
    >

    <v-dialog v-model="publish_open" max-width="640" scrollable>
      <v-card class="online-presets-subcard">
        <header class="online-presets-header">
          <span class="online-presets-header-icon" aria-hidden="true">
            <v-icon :icon="publish_mode === 'revise' ? 'mdi-cloud-upload-outline' : 'mdi-cloud-outline'" size="18"/>
          </span>
          <div class="online-presets-header-text">
            <h2 class="online-presets-title">
              {{ publish_mode === 'revise' ? t('apex.onlinePresets.reviseTitle') : t('apex.onlinePresets.publishTitle') }}
            </h2>
            <p v-if="publish_mode === 'revise' && revise_target" class="online-presets-hint">
              {{ t('apex.onlinePresets.reviseHint', {title: revise_target.title, version: (revise_target.version ?? 1) + 1}) }}
            </p>
          </div>
        </header>
        <v-card-text class="online-presets-form">
          <template v-if="publish_mode === 'revise'">
            <v-text-field
              v-model="revise_note"
              density="compact"
              variant="outlined"
              :label="t('apex.onlinePresets.reviseNoteLabel')"
              :maxlength="VERSION_NOTE_MAX"
              counter
            />
          </template>
          <template v-else>
            <v-text-field
              v-model="publish_title"
              density="compact"
              variant="outlined"
              :label="t('apex.onlinePresets.publishTitleLabel')"
              :maxlength="ONLINE_PRESET_TITLE_MAX"
              counter
            />
            <MarkdownEditor
              v-model="publish_description"
              :rows="4"
              :label="t('apex.onlinePresets.publishDescriptionLabel')"
              :maxlength="ONLINE_PRESET_DESCRIPTION_MAX"
            />
            <div class="online-presets-cover-field">
              <span class="online-presets-cover-label">{{ t('apex.onlinePresets.coverLabel') }}</span>
              <div class="online-presets-cover-row">
                <button
                  type="button"
                  class="online-presets-cover-preview"
                  :class="{'is-dragover': cover_drag_target === 'publish'}"
                  :disabled="cover_busy || publishing"
                  :aria-label="t('apex.onlinePresets.coverPick')"
                  @click="pick_cover('publish')"
                  @dragover="on_cover_dragover('publish', $event)"
                  @dragleave="on_cover_dragleave"
                  @drop="on_cover_drop('publish', $event)"
                >
                  <img v-if="publish_cover" :src="publish_cover" alt="">
                  <v-icon v-else icon="mdi-image-outline" size="22"/>
                </button>
                <div class="online-presets-cover-side">
                  <p class="online-presets-hint">{{ t('apex.onlinePresets.coverHint') }}</p>
                  <div class="online-presets-cover-actions">
                    <v-btn
                      size="small"
                      variant="tonal"
                      prepend-icon="mdi-image-outline"
                      :loading="cover_busy"
                      :disabled="publishing"
                      @click="pick_cover('publish')"
                    >
                      {{ t('apex.onlinePresets.coverPick') }}
                    </v-btn>
                    <v-btn
                      v-if="publish_cover"
                      size="small"
                      variant="text"
                      prepend-icon="mdi-delete-outline"
                      :disabled="cover_busy || publishing"
                      @click="clear_cover('publish')"
                    >
                      {{ t('apex.onlinePresets.coverRemove') }}
                    </v-btn>
                  </div>
                </div>
              </div>
            </div>
          </template>
          <p class="online-presets-hint">{{ t('apex.onlinePresets.publishPreviewHint') }}</p>
          <div v-if="publish_loading" class="online-presets-publish-state" aria-busy="true">
            <v-progress-circular indeterminate size="18" width="2" color="primary"/>
            <span>{{ t('apex.onlinePresets.publishPreviewLoading') }}</span>
          </div>
          <v-alert v-else-if="publish_error" type="error" variant="tonal" density="compact">
            <div>{{ t('apex.onlinePresets.publishPreviewFailed') }}</div>
            <div class="online-presets-publish-error">{{ publish_error }}</div>
            <template #append>
              <v-btn size="small" variant="text" prepend-icon="mdi-refresh" @click="load_publish_preview">
                {{ t('common.refresh') }}
              </v-btn>
            </template>
          </v-alert>
          <v-alert v-else-if="!publish_has_changes" type="info" variant="tonal" density="compact">
            {{ t('apex.onlinePresets.publishNothingChanged') }}
          </v-alert>
          <template v-else>
            <div class="online-presets-publish-preview">
              <ApexSnapshotSection
                v-for="block in publish_blocks"
                :key="block.id"
                v-model="publish_selection[block.id]"
                :title="block.label"
                :rows="block.rows"
                :disabled="publishing || !block.available"
              />
            </div>
            <p v-if="publish_removed_device" class="online-presets-hint">
              <v-icon icon="mdi-shield-check-outline" size="14"/>
              {{ t('apex.onlinePresets.publishRemovedDevice', {count: publish_removed_device}) }}
            </p>
            <p v-if="publish_removed_personal" class="online-presets-hint">
              <v-icon icon="mdi-shield-check-outline" size="14"/>
              {{ t('apex.onlinePresets.publishRemovedPersonal', {count: publish_removed_personal}) }}
            </p>
          </template>
        </v-card-text>
        <v-card-actions>
          <v-spacer/>
          <v-btn variant="text" @click="publish_open = false">{{ t('common.cancel') }}</v-btn>
          <v-btn
            color="primary"
            variant="flat"
            :loading="publishing"
            :disabled="!can_submit_publish"
            @click="submit_publish"
          >
            {{ publish_mode === 'revise' ? t('apex.onlinePresets.reviseSubmit') : t('apex.onlinePresets.publishSubmit') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="edit_open" max-width="520">
      <v-card class="online-presets-subcard">
        <header class="online-presets-header">
          <span class="online-presets-header-icon" aria-hidden="true">
            <v-icon icon="mdi-pencil-outline" size="18"/>
          </span>
          <div class="online-presets-header-text">
            <h2 class="online-presets-title">{{ t('apex.onlinePresets.editTitle') }}</h2>
          </div>
        </header>
        <v-card-text class="online-presets-form">
          <v-text-field
            v-model="edit_title"
            density="compact"
            variant="outlined"
            :label="t('apex.onlinePresets.publishTitleLabel')"
            :maxlength="ONLINE_PRESET_TITLE_MAX"
            counter
          />
          <MarkdownEditor
            v-model="edit_description"
            :rows="4"
            :label="t('apex.onlinePresets.publishDescriptionLabel')"
            :maxlength="ONLINE_PRESET_DESCRIPTION_MAX"
          />
          <div class="online-presets-cover-field">
            <span class="online-presets-cover-label">{{ t('apex.onlinePresets.coverLabel') }}</span>
            <div class="online-presets-cover-row">
              <button
                type="button"
                class="online-presets-cover-preview"
                :class="{'is-dragover': cover_drag_target === 'edit'}"
                :disabled="cover_busy || edit_saving"
                :aria-label="t('apex.onlinePresets.coverPick')"
                @click="pick_cover('edit')"
                @dragover="on_cover_dragover('edit', $event)"
                @dragleave="on_cover_dragleave"
                @drop="on_cover_drop('edit', $event)"
              >
                <img v-if="edit_cover" :src="edit_cover" alt="">
                <v-icon v-else icon="mdi-image-outline" size="22"/>
              </button>
              <div class="online-presets-cover-side">
                <p class="online-presets-hint">{{ t('apex.onlinePresets.coverHint') }}</p>
                <div class="online-presets-cover-actions">
                  <v-btn
                    size="small"
                    variant="tonal"
                    prepend-icon="mdi-image-outline"
                    :loading="cover_busy"
                    :disabled="edit_saving"
                    @click="pick_cover('edit')"
                  >
                    {{ t('apex.onlinePresets.coverPick') }}
                  </v-btn>
                  <v-btn
                    v-if="edit_cover"
                    size="small"
                    variant="text"
                    prepend-icon="mdi-delete-outline"
                    :disabled="cover_busy || edit_saving"
                    @click="clear_cover('edit')"
                  >
                    {{ t('apex.onlinePresets.coverRemove') }}
                  </v-btn>
                </div>
              </div>
            </div>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer/>
          <v-btn variant="text" @click="edit_open = false">{{ t('common.cancel') }}</v-btn>
          <v-btn
            color="primary"
            variant="flat"
            :loading="edit_saving"
            :disabled="!edit_title_clean"
            @click="submit_edit"
          >
            {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="remove_open" max-width="420">
      <v-card class="online-presets-subcard">
        <header class="online-presets-header">
          <span class="online-presets-header-icon is-report" aria-hidden="true">
            <v-icon icon="mdi-archive-arrow-down-outline" size="18"/>
          </span>
          <div class="online-presets-header-text">
            <h2 class="online-presets-title">{{ t('apex.onlinePresets.removeTitle') }}</h2>
            <p class="online-presets-hint">{{ t('apex.onlinePresets.removeHint', {title: remove_target?.title ?? ''}) }}</p>
          </div>
        </header>
        <v-card-actions>
          <v-spacer/>
          <v-btn variant="text" @click="remove_open = false">{{ t('common.cancel') }}</v-btn>
          <v-btn
            color="error"
            variant="tonal"
            :loading="Boolean(status_busy_id) && status_busy_id === remove_target?.id"
            @click="submit_remove"
          >
            {{ t('apex.onlinePresets.removeAction') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="versions_open" max-width="520" scrollable>
      <v-card class="online-presets-subcard">
        <header class="online-presets-header">
          <span class="online-presets-header-icon" aria-hidden="true">
            <v-icon icon="mdi-history" size="18"/>
          </span>
          <div class="online-presets-header-text">
            <h2 class="online-presets-title">{{ t('apex.onlinePresets.versionsTitle') }}</h2>
            <p class="online-presets-hint">{{ versions_target?.title }}</p>
          </div>
        </header>
        <v-card-text class="online-presets-form">
          <div v-if="versions_loading" class="online-presets-loading">
            <v-progress-circular indeterminate size="18" width="2" color="primary"/>
          </div>
          <p v-else-if="!versions.length" class="online-preset-muted">{{ t('apex.onlinePresets.versionsEmpty') }}</p>
          <ol v-else class="online-preset-versions">
            <li v-for="entry in versions" :key="entry.version" class="online-preset-version">
              <div class="online-preset-version-head">
                <strong>{{ t('apex.onlinePresets.versionLabel', {version: entry.version}) }}</strong>
                <span v-if="entry.current" class="online-preset-badge is-primary">{{ t('apex.onlinePresets.versionCurrent') }}</span>
                <span class="online-preset-comment-date">{{ format_date(entry.createdAt) }}</span>
                <span v-if="entry.appVersion" class="online-preset-comment-date">MxTools {{ entry.appVersion }}</span>
              </div>
              <div class="online-preset-scopes">
                <span v-for="scope in entry.scopes" :key="scope" class="online-preset-scope">
                  <v-icon :icon="scope_icon(scope)" size="12"/>
                  {{ scope_label(scope) }}
                </span>
              </div>
              <p v-if="entry.note" class="online-preset-desc">{{ entry.note }}</p>
            </li>
          </ol>
        </v-card-text>
        <v-card-actions>
          <v-spacer/>
          <v-btn variant="text" @click="versions_open = false">{{ t('common.close') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="report_open" max-width="420">
      <v-card class="online-presets-subcard">
        <header class="online-presets-header">
          <span class="online-presets-header-icon is-report" aria-hidden="true">
            <v-icon icon="mdi-flag-outline" size="18"/>
          </span>
          <div class="online-presets-header-text">
            <h2 class="online-presets-title">{{ t('apex.onlinePresets.reportTitle') }}</h2>
          </div>
        </header>
        <v-card-text class="online-presets-form">
          <v-select
            v-model="report_reason"
            density="compact"
            variant="outlined"
            :items="reason_options"
            item-title="title"
            item-value="value"
            :label="t('apex.onlinePresets.reportReasonLabel')"
          />
          <v-textarea
            v-model="report_detail"
            density="compact"
            variant="outlined"
            rows="2"
            auto-grow
            counter
            :label="t('apex.onlinePresets.reportDetailLabel')"
            maxlength="500"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer/>
          <v-btn variant="text" @click="report_open = false">{{ t('common.cancel') }}</v-btn>
          <v-btn
            color="error"
            variant="tonal"
            :loading="reporting"
            @click="submit_report"
          >
            {{ t('apex.onlinePresets.reportSubmit') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped>
.online-presets-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

/* ---- dialog header ---- */
.online-presets-header {
  display: flex;
  align-items: flex-start;
  gap: var(--app-space-3);
  padding: var(--app-space-4) var(--app-space-4) var(--app-space-3) var(--app-space-5);
}
.online-presets-header-icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--app-radius-md);
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
}
.online-presets-header-icon.is-report {
  color: rgb(var(--v-theme-error));
  background: rgba(var(--v-theme-error), 0.1);
}
.online-presets-header-text {
  flex: 1 1 auto;
  min-width: 0;
  padding-top: 1px;
}
.online-presets-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
}
.online-presets-hint {
  margin: 2px 0 0;
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 12px;
  line-height: 1.6;
}

/* ---- toolbar ---- */
.online-presets-toolbar {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--app-space-2);
  padding: var(--app-space-3) var(--app-space-5);
  border-bottom: 1px solid var(--app-border);
}
.online-presets-search {
  flex: 1 1 180px;
  max-width: 260px;
}
.online-presets-search :deep(.v-field) {
  --v-input-control-height: var(--app-control-height-compact);
  border-radius: var(--app-radius-sm);
  font-size: 13px;
}
.online-presets-search :deep(.v-field__input) {
  min-height: var(--app-control-height-compact);
  padding-top: 0;
  padding-bottom: 0;
}
.online-presets-icon-btn {
  width: var(--app-control-height-compact);
  height: var(--app-control-height-compact);
}
.online-presets-toolbar-end {
  display: flex;
  align-items: center;
  margin-left: auto;
}
.online-presets-publish-btn {
  height: var(--app-control-height-compact);
}
.online-preset-login-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
}
.online-preset-login-link {
  height: var(--app-control-height-compact);
  min-width: 0;
  padding-inline: var(--app-space-2);
}

/* ---- my presets: reply mail ---- */
.online-presets-mine-bar {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--app-space-3);
  padding: var(--app-space-2) var(--app-space-5);
  border-bottom: 1px solid var(--app-border);
  color: rgba(var(--v-theme-on-surface), 0.72);
  background: var(--app-layer-muted);
  font-size: 12px;
}
.online-presets-mine-bar-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  line-height: 1.5;
}
.online-presets-mine-bar-text small {
  color: rgba(var(--v-theme-on-surface), 0.55);
  font-size: 11px;
}
.online-presets-mail-switch {
  flex: 0 0 auto;
}

/* ---- scroll region ---- */
.online-presets-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: var(--app-space-3) var(--app-space-5) var(--app-space-4);
}
.online-presets-loading {
  display: flex;
  justify-content: center;
  padding: var(--app-space-4) 0;
}
.online-presets-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--app-space-2);
  padding: 56px 0 36px;
  color: rgba(var(--v-theme-on-surface), 0.55);
  font-size: 13px;
  text-align: center;
}
.online-presets-empty p { margin: 0; }
.online-presets-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  color: rgba(var(--v-theme-on-surface), 0.42);
  background: var(--app-layer-muted);
}

/* ---- grid + skeleton ---- */
/* 自适应网格：卡片最小 --preset-card-min 宽，多余空间均分；展开评论的卡片独占一行。 */
.online-presets-skeletons,
.online-presets-list {
  --preset-card-min: 230px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--preset-card-min)), 1fr));
  align-items: start;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.online-preset-skeleton {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-bottom: 14px;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}
.online-preset-skeleton-line {
  height: 10px;
  margin: 0 var(--app-space-3);
  border-radius: var(--app-radius-sm);
  background: var(--app-layer-muted);
  animation: online-preset-pulse 1.4s ease-in-out infinite;
}
.online-preset-skeleton-line.is-cover { height: auto; margin: 0 0 3px; aspect-ratio: 12 / 5; border-radius: 0; }
.online-preset-skeleton-line.is-title { width: 62%; height: 13px; }
.online-preset-skeleton-line.is-chips { width: 40%; }
.online-preset-skeleton-line.is-meta { width: 76%; }
@keyframes online-preset-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
@media (prefers-reduced-motion: reduce) {
  .online-preset-skeleton-line { animation: none; }
}

/* ---- preset card ---- */
.online-preset-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-layer);
  cursor: pointer;
  transition:
    border-color var(--app-transition),
    background-color var(--app-transition),
    box-shadow var(--app-transition);
}
.online-preset-card:hover {
  border-color: var(--app-border-strong);
  background: var(--app-layer-raised);
}
.online-preset-card:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.55);
  outline-offset: 1px;
}
.online-preset-card.is-active {
  border-color: rgba(var(--v-theme-primary), 0.45);
}
.online-preset-card.is-removed .online-preset-cover,
.online-preset-card.is-removed .online-preset-body > :not(.online-preset-meta) {
  opacity: 0.6;
}

/* 无封面时的默认封面：虚化的游戏场景（--cover-scene）压暗后，中间放 Apex 标志。 */
.online-preset-cover,
.online-preset-detail-cover {
  background: rgb(var(--v-theme-surface-variant));
}
.online-preset-cover {
  position: relative;
  aspect-ratio: 12 / 5;
  overflow: hidden;
}
.online-preset-cover-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.25s ease;
}
.online-preset-card:hover .online-preset-cover-img {
  transform: scale(1.03);
}
.online-preset-cover-fallback {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(10, 12, 16, 0.18), rgba(10, 12, 16, 0.42)),
    var(--cover-scene) center / cover no-repeat;
  transition: transform 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-bottom: 14px;
}
.online-preset-card:hover .online-preset-cover-fallback {
  transform: scale(1.03);
}
.online-preset-cover-logo {
  fill: rgba(255, 255, 255, 0.82);
  filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.45));
}
.online-preset-cover-fallback.is-large {
  padding-bottom: 0;
}
.online-preset-cover-badges {
  position: absolute;
  top: 6px;
  left: 6px;
  display: flex;
  gap: 4px;
}
.online-preset-cover .online-preset-badge {
  height: 16px;
  padding: 0 5px;
  border-color: transparent;
  color: #fff;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
}
.online-preset-cover .online-preset-badge.is-warning {
  color: rgb(var(--v-theme-warning));
}
/* 版本号属于次要信息：平时隐藏，悬停或键盘聚焦卡片时淡淡显示。 */
.online-preset-cover .online-preset-badge.is-version {
  color: rgba(255, 255, 255, 0.8);
  background: rgba(0, 0, 0, 0.32);
  font-size: 10px;
  opacity: 0;
  transition: opacity var(--app-transition);
}
.online-preset-cover-actions {
  position: absolute;
  top: 5px;
  right: 5px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity var(--app-transition);
}
.online-preset-card:hover .online-preset-badge.is-version,
.online-preset-card:focus-within .online-preset-badge.is-version,
.online-preset-card:hover .online-preset-cover-actions,
.online-preset-card:focus-within .online-preset-cover-actions,
.online-preset-cover-actions:has([aria-expanded='true']) {
  opacity: 1;
}
.online-preset-cover-btn.v-btn {
  width: 24px !important;
  height: 24px !important;
  color: #fff;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}
.online-preset-cover-btn.v-btn:hover {
  background: rgba(0, 0, 0, 0.72);
}
.online-preset-cover-stats {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 14px 8px 4px;
  color: rgba(255, 255, 255, 0.72);
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.5));
  font-size: 11px;
  line-height: 1;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
  white-space: nowrap;
  pointer-events: none;
}
.online-preset-cover-stat {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 3px;
  pointer-events: auto;
}
.online-preset-cover-like {
  padding: 0;
  border: 0;
  color: inherit;
  background: none;
  font: inherit;
  cursor: pointer;
}
.online-preset-cover-like:hover:not(:disabled),
.online-preset-cover-like:focus-visible {
  color: #fff;
}
.online-preset-cover-like:focus-visible {
  outline: 1px solid #fff;
  outline-offset: 2px;
}
.online-preset-cover-like.is-liked {
  color: rgb(var(--v-theme-primary));
}
.online-preset-cover-like:disabled {
  cursor: default;
}
.online-preset-cover-scopes {
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 3px;
  min-width: 0;
  margin-left: auto;
  overflow: hidden;
  pointer-events: auto;
}
.online-preset-cover-scope {
  cursor: help;
}
.online-preset-cover-date {
  flex: 0 0 auto;
  pointer-events: auto;
}

.online-preset-body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  padding: 7px 10px 6px;
}
.online-preset-title {
  overflow: hidden;
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.online-preset-badge {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border: 1px solid var(--app-border-strong);
  border-radius: var(--app-radius-sm);
  color: rgba(var(--v-theme-on-surface), 0.62);
  font-size: 11px;
  line-height: 1;
}
.online-preset-badge.is-warning {
  border-color: rgba(var(--v-theme-warning), 0.5);
  color: rgb(var(--v-theme-warning));
}
.online-preset-scopes {
  display: flex;
  gap: 4px;
  margin-top: 5px;
  overflow: hidden;
  mask-image: linear-gradient(to right, #000 88%, transparent);
}
.online-preset-scope {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 3px;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--app-radius-sm);
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.09);
  font-size: 11px;
  font-weight: 500;
}
.online-preset-desc {
  /* 固定一行高度：空说明也占位，长说明单行省略。 */
  height: calc(12px * 1.5);
  margin: 5px 0 0;
  overflow: hidden;
  color: rgba(var(--v-theme-on-surface), 0.62);
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.online-preset-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  margin-top: 6px;
  color: rgba(var(--v-theme-on-surface), 0.52);
  font-size: 12px;
}
.online-preset-author {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 22px;
  padding: 0 6px 0 0;
  border: 0;
  border-radius: 11px;
  color: rgba(var(--v-theme-on-surface), 0.78);
  background: none;
  font: inherit;
  cursor: pointer;
}
.online-preset-author:hover .online-preset-author-name { color: rgb(var(--v-theme-primary)); }
.online-preset-author:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.55);
  outline-offset: 1px;
}
.online-preset-author-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color var(--app-transition);
}
.online-preset-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  overflow: hidden;
  border-radius: 50%;
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.16);
  font-size: 11px;
  font-weight: 600;
}
.online-preset-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.online-preset-avatar.is-large {
  width: 40px;
  height: 40px;
  font-size: 17px;
}
.online-preset-date {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.online-preset-meta-end {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 2px;
  margin-left: auto;
}
/* 卡片操作按钮只在悬停/键盘聚焦卡片时出现；加载中保持可见。 */
.online-preset-card .online-preset-use {
  visibility: hidden;
  opacity: 0;
  transition: opacity 0.15s ease, visibility 0.15s;
}
.online-preset-card:hover .online-preset-use,
.online-preset-card:focus-within .online-preset-use,
.online-preset-card .online-preset-use.v-btn--loading {
  visibility: visible;
  opacity: 1;
}

.online-preset-author-card {
  width: 236px;
  padding: var(--app-space-3);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  /* 菜单内容挂在 overlay 容器里，不继承页面文字色，需显式指定。 */
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
}
.online-preset-author-card-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.online-preset-author-card-head strong {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.online-preset-author-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin: 12px 0;
  text-align: center;
}
.online-preset-author-stats dt {
  color: rgba(var(--v-theme-on-surface), 0.52);
  font-size: 11px;
}
.online-preset-author-stats dd {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.online-preset-use {
  flex: 0 0 auto;
  height: var(--app-control-height-compact);
  margin-left: 2px;
  padding-inline: 8px !important;
}
.online-preset-stat {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 2px;
  padding: 0 4px;
  white-space: nowrap;
}
.online-preset-link {
  display: inline-flex;
  flex: 0 0 auto;
  white-space: nowrap;
  align-items: center;
  gap: 2px;
  height: 22px;
  padding: 0 4px;
  border: 0;
  border-radius: var(--app-radius-sm);
  color: rgba(var(--v-theme-on-surface), 0.62);
  background: none;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: color var(--app-transition), background-color var(--app-transition);
}
.online-preset-link:hover:not(:disabled) {
  color: rgb(var(--v-theme-primary));
  background: var(--app-hover);
}
.online-preset-link:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.55);
  outline-offset: 1px;
}
.online-preset-link:disabled {
  cursor: default;
  opacity: 0.45;
}
.online-preset-link.is-active,
.online-preset-link.is-liked { color: rgb(var(--v-theme-primary)); }

/* ---- cover picker ---- */
.online-presets-file-input {
  display: none;
}
.online-presets-cover-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.online-presets-cover-label {
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-size: 12px;
}
.online-presets-cover-row {
  display: flex;
  align-items: center;
  gap: var(--app-space-3);
}
.online-presets-cover-preview {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 160px;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  padding: 0;
  border: 1px dashed var(--app-border-strong);
  border-radius: var(--app-radius-md);
  color: rgba(var(--v-theme-on-surface), 0.45);
  background: var(--app-layer-muted);
  cursor: pointer;
}
.online-presets-cover-preview:hover:not(:disabled) { border-color: rgb(var(--v-theme-primary)); }
.online-presets-cover-preview.is-dragover {
  border-style: solid;
  border-color: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
}
.online-presets-cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.online-presets-cover-side {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.online-presets-cover-side .online-presets-hint { margin: 0; }
.online-presets-cover-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.online-presets-author-chip {
  max-width: 200px;
}

/* ---- detail dialog ---- */
.online-preset-detail.v-card {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
}
.online-preset-detail-scroll {
  overflow-y: auto;
}
.online-preset-detail-hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 340px) minmax(0, 1fr);
  gap: var(--app-space-4);
  padding: var(--app-space-4);
  padding-right: 44px;
}
.online-preset-detail-cover {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--app-radius-md);
}
.online-preset-detail-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.online-preset-detail-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.online-preset-detail-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.online-preset-detail-author {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: rgba(var(--v-theme-on-surface), 0.55);
  font-size: 12px;
}
.online-preset-detail-author-name {
  color: rgba(var(--v-theme-on-surface), 0.85);
}
.online-preset-author.is-detail {
  height: 20px;
  font-size: 12px;
}
.online-preset-detail-version {
  color: rgba(var(--v-theme-on-surface), 0.45);
}
.online-preset-scopes.is-wrap {
  flex-wrap: wrap;
  margin-top: 0;
  mask-image: none;
}
.online-preset-detail-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(var(--v-theme-on-surface), 0.62);
  font-size: 12px;
}
.online-preset-detail-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: auto;
}
.online-preset-detail-btn.v-btn {
  height: var(--app-control-height-action) !important;
  letter-spacing: 0;
  text-transform: none;
}
.online-preset-detail-close.v-btn {
  position: absolute;
  top: 8px;
  right: 8px;
}
.online-preset-detail-section {
  padding: var(--app-space-3) var(--app-space-4) var(--app-space-4);
  border-top: 1px solid var(--app-border);
}
.online-preset-detail-heading {
  margin: 0 0 8px;
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-size: 13px;
  font-weight: 600;
}
.online-preset-detail-count {
  margin-left: 6px;
  color: rgba(var(--v-theme-on-surface), 0.45);
  font-weight: 400;
}
.online-preset-detail-config {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
}
.online-preset-detail-config > :last-child {
  border-bottom: 0;
}
.online-preset-detail-note {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 10px 0 0;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-size: 12px;
}
.online-preset-markdown {
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
@media (max-width: 640px) {
  .online-preset-detail-hero {
    grid-template-columns: 1fr;
  }
}

/* ---- comments ---- */
.online-preset-comments {
  background: var(--app-layer-muted);
}
.online-preset-muted {
  margin: 2px 0 4px;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-size: 12px;
}
.online-preset-comment {
  padding: 6px 0;
  font-size: 12px;
  line-height: 1.6;
}
.online-preset-comment + .online-preset-comment:not(.online-preset-comment--child) {
  border-top: 1px solid var(--app-border);
}
.online-preset-comment.is-reply-target > .online-preset-comment-head .online-preset-comment-author {
  color: rgb(var(--v-theme-primary));
}
.online-preset-comment--child {
  margin: 4px 0 0 4px;
  padding: 2px 0 2px 10px;
  border-left: 2px solid var(--app-border-strong);
}
.online-preset-comment-head {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
}
.online-preset-comment-author {
  color: rgba(var(--v-theme-on-surface), 0.72);
  font-weight: 600;
}
.online-preset-comment-date {
  color: rgba(var(--v-theme-on-surface), 0.45);
  font-size: 11px;
}
.online-preset-comment-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
}
.online-preset-comment-body {
  margin: 1px 0 0;
  color: rgba(var(--v-theme-on-surface), 0.88);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.online-preset-more-replies {
  margin: 2px 0 0 10px;
}
.online-preset-comment-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--app-space-2);
  margin-top: var(--app-space-2);
}
.online-preset-comment-input {
  flex: 1 1 240px;
}
.online-preset-comment-input :deep(.v-field) {
  --v-input-control-height: var(--app-control-height-action);
  border-radius: var(--app-radius-sm);
  background: rgb(var(--v-theme-surface));
  font-size: 12px;
}
.online-preset-comment-input :deep(.v-field__input) {
  min-height: var(--app-control-height-action);
  padding-top: 0;
  padding-bottom: 0;
}
.online-preset-comment-send {
  height: var(--app-control-height-action);
}
.online-preset-replying {
  display: inline-flex;
  flex: 1 0 100%;
  align-items: center;
  gap: 4px;
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 12px;
}
.online-presets-more {
  display: flex;
  justify-content: center;
  padding-top: var(--app-space-3);
}

/* ---- versions ---- */
.online-preset-versions {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.online-preset-version {
  padding: var(--app-space-2) var(--app-space-3);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  font-size: 12px;
}
.online-preset-version-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

/* ---- sub dialogs ---- */
.online-presets-subcard .online-presets-header {
  padding-bottom: var(--app-space-1);
}
.online-presets-form {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-2);
}
.online-presets-publish-preview {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 46vh;
  overflow-y: auto;
}
.online-presets-publish-state {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
  min-height: var(--app-control-height-field);
  color: rgba(var(--v-theme-on-surface), 0.72);
  font-size: 12px;
}
.online-presets-publish-error {
  font-size: 12px;
  opacity: 0.8;
  word-break: break-word;
}
</style>
