/**
 * Browser-preview fixtures for the online presets panel. Only used when the
 * panel runs outside Tauri (plain Vite dev server) so the layout can be
 * reviewed without the preset service; the desktop app never reads these.
 */
import type {OnlinePresetAuthorCard, OnlinePresetComment, OnlinePresetListItem} from '@/types/online.ts';
import type {ApexConfigSnapshot} from '@/types/apex_config_snapshot.ts';

const now = Date.now();
const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

export const PREVIEW_ACCOUNT_ID = 'preview-me';

export const ONLINE_PRESET_PREVIEW_ITEMS: OnlinePresetListItem[] = [
  {
    id: 'pv-competitive-fps',
    title: '竞技高帧 · 240Hz 职业参数',
    description: '关闭垂直同步、阴影与体积光，纹理超糊，帧率锁 237。适合 240Hz 显示器追求稳定帧时间。',
    scopes: ['launchOptions', 'videoConfig'],
    appVersion: '2.8.0',
    usageCount: 12840,
    commentCount: 46,
    likeCount: 1320,
    liked: true,
    version: 4,
    versionNote: '适配第 27 赛季的新阴影选项',
    status: 'PUBLISHED',
    coverVersion: 'pv-1',
    author: {id: 'u-1001', displayName: '萌新小队长'},
    createdAt: hoursAgo(24 * 40),
    updatedAt: hoursAgo(5),
  },
  {
    id: 'pv-stretched-4-3',
    title: '4:3 拉伸 1440×1080',
    description: '经典拉伸分辨率，配合 110 FOV，人物模型更宽。需要显卡缩放设置为全屏。',
    scopes: ['launchOptions', 'videoConfig'],
    appVersion: '2.7.3',
    usageCount: 8421,
    commentCount: 31,
    likeCount: 905,
    liked: false,
    version: 2,
    versionNote: null,
    status: 'PUBLISHED',
    coverVersion: 'pv-1',
    author: {id: 'u-1002', displayName: 'Stretch_King'},
    createdAt: hoursAgo(24 * 21),
    updatedAt: hoursAgo(24 * 3),
  },
  {
    id: 'pv-controller-alc',
    title: '手柄 ALC 进阶曲线（低死区）',
    description: '高级视角控制：死区 3%，外圈加速 120，适合精英手柄与 PS5 手柄。附带一套键位。',
    scopes: ['gameSettings'],
    appVersion: '2.8.0',
    usageCount: 3920,
    commentCount: 18,
    likeCount: 412,
    liked: false,
    version: 6,
    versionNote: '降低外圈加速，近战更好控',
    status: 'PUBLISHED',
    author: {id: 'u-1003', displayName: '手柄老狗'},
    createdAt: hoursAgo(24 * 60),
    updatedAt: hoursAgo(26),
  },
  {
    id: 'pv-full-pack',
    title: '全套配置：画质 + 启动项 + 键位',
    description: '一键还原主播同款，包含启动项、画面、灵敏度与全部键位绑定。',
    scopes: ['launchOptions', 'videoConfig', 'gameSettings'],
    appVersion: '2.8.0',
    usageCount: 2210,
    commentCount: 9,
    likeCount: 268,
    liked: true,
    version: 1,
    versionNote: null,
    status: 'PUBLISHED',
    coverVersion: 'pv-1',
    author: {id: PREVIEW_ACCOUNT_ID, displayName: '我（预览）'},
    createdAt: hoursAgo(30),
    updatedAt: hoursAgo(30),
  },
  {
    id: 'pv-low-end',
    title: '低配笔记本流畅方案',
    description: '集显/入门独显也能稳 60 帧：自适应分辨率 + 最低模型细节。',
    scopes: ['videoConfig'],
    appVersion: '2.6.1',
    usageCount: 1580,
    commentCount: 4,
    likeCount: 133,
    liked: false,
    version: 3,
    versionNote: '修正 DVS 目标帧率',
    status: 'PUBLISHED',
    author: {id: 'u-1004', displayName: null},
    createdAt: hoursAgo(24 * 90),
    updatedAt: hoursAgo(24 * 12),
  },
  {
    id: 'pv-removed-mine',
    title: '旧版中文语音启动项',
    description: '已下架示例：作者自行下架后可以重新上架。',
    scopes: ['launchOptions'],
    appVersion: '2.5.0',
    usageCount: 312,
    commentCount: 0,
    likeCount: 12,
    liked: false,
    version: 1,
    versionNote: null,
    status: 'REMOVED',
    moderated: false,
    author: {id: PREVIEW_ACCOUNT_ID, displayName: '我（预览）'},
    createdAt: hoursAgo(24 * 120),
    updatedAt: hoursAgo(24 * 30),
  },
];

export function onlinePresetPreviewList(
  view: 'browse' | 'mine',
  keyword: string,
  sort: 'latest' | 'popular',
  author?: string,
): OnlinePresetListItem[] {
  const q = keyword.trim().toLowerCase();
  const items = ONLINE_PRESET_PREVIEW_ITEMS
    .filter(item => view === 'mine'
      ? item.author?.id === PREVIEW_ACCOUNT_ID
      : item.status !== 'REMOVED')
    .filter(item => view === 'mine' || !author || item.author?.id === author)
    .filter(item => !q || `${item.title} ${item.description ?? ''}`.toLowerCase().includes(q));
  return items.sort((a, b) => sort === 'popular'
    ? (b.likeCount ?? 0) - (a.likeCount ?? 0)
    : Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function onlinePresetPreviewComments(presetId: string): OnlinePresetComment[] {
  const preset = ONLINE_PRESET_PREVIEW_ITEMS.find(item => item.id === presetId);
  if (!preset?.commentCount) return [];
  return [
    {
      id: `${presetId}-c1`,
      authorId: 'u-2001',
      author: {id: 'u-2001', displayName: '路过的猎杀者'},
      parentId: null,
      body: '用了一周，帧数稳了很多，感谢分享！',
      createdAt: hoursAgo(8),
      likeCount: 24,
    },
    {
      id: `${presetId}-c2`,
      authorId: 'u-2002',
      author: {id: 'u-2002', displayName: '钻石卡关'},
      parentId: null,
      body: '请问 165Hz 显示器需要改哪个帧率上限？',
      createdAt: hoursAgo(3),
      likeCount: 3,
    },
  ];
}

/** Sample snapshot payload matching each preset's scopes, for the detail dialog. */
export function onlinePresetPreviewPayload(presetId: string): ApexConfigSnapshot | null {
  const preset = ONLINE_PRESET_PREVIEW_ITEMS.find(item => item.id === presetId);
  if (!preset) return null;
  const snapshot: ApexConfigSnapshot = {version: 2, kind: 'apex-config-snapshot', exportedAt: preset.updatedAt};
  if (preset.scopes.includes('launchOptions')) snapshot.launchOptions = {raw: '-novid -high +fps_max 237 -dev'};
  if (preset.scopes.includes('videoConfig')) {
    snapshot.videoConfig = {
      'setting.mat_vsync_mode': '0',
      'setting.csm_enabled': '0',
      'setting.volumetric_lighting': '0',
      'setting.stream_memory': '0',
    };
  }
  if (preset.scopes.includes('gameSettings')) {
    snapshot.gameSettings = {settings: {mouse_sensitivity: '1.6', mouse_use_per_scope_sensitivity_scalars: '1'}, profile: {}};
  }
  return snapshot;
}

const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const PREVIEW_COVERS: Record<string, [string, string, string]> = {
  'pv-competitive-fps': ['#1d2b4f', '#c2414b', '240'],
  'pv-stretched-4-3': ['#2b1d3f', '#d98a2b', '4:3'],
  'pv-full-pack': ['#10343a', '#3fb28f', 'ALL'],
};

/** Sample cover art (inline SVG) so the grid can be reviewed in Vite. */
export function onlinePresetPreviewCover(presetId: string): string | null {
  const cover = PREVIEW_COVERS[presetId];
  if (!cover) return null;
  const [from, to, label] = cover;
  return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><path d="M0 300 L220 120 L380 260 L470 190 L640 330 L640 360 L0 360Z" fill="#000" opacity="0.28"/><text x="40" y="110" font-family="Segoe UI, sans-serif" font-size="96" font-weight="800" fill="#fff" opacity="0.9">${label}</text></svg>`);
}

const PREVIEW_AVATAR_COLORS: Record<string, string> = {'u-1001': '#d0614c', 'u-1002': '#4c7fd0', [PREVIEW_ACCOUNT_ID]: '#3fa07a'};

/** Sample author card; u-1003 and u-1004 have no avatar to show the fallback. */
export function onlinePresetPreviewAuthor(authorId: string): OnlinePresetAuthorCard {
  const own = ONLINE_PRESET_PREVIEW_ITEMS.filter(item => item.author?.id === authorId && item.status !== 'REMOVED');
  const name = own[0]?.author?.displayName ?? null;
  const color = PREVIEW_AVATAR_COLORS[authorId];
  return {
    id: authorId,
    displayName: name,
    avatar: color
      ? svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${color}"/><circle cx="32" cy="25" r="12" fill="#fff" opacity="0.9"/><path d="M10 64 C14 44 50 44 54 64Z" fill="#fff" opacity="0.9"/></svg>`)
      : null,
    presetCount: own.length,
    usageCount: own.reduce((sum, item) => sum + item.usageCount, 0),
    likeCount: own.reduce((sum, item) => sum + (item.likeCount ?? 0), 0),
  };
}
