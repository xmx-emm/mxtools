/** account.0w0.online 在线账号（应用内 OIDC 登录窗口） */

export interface OnlineAccount {
  /** 账号服务的 sub，跨产品稳定 */
  id: string;
  email: string | null;
  displayName: string | null;
  /** 账号中心同步的头像地址；前端通过 onlineAuthGetAvatar 取 data URL 显示 */
  avatarUrl?: string | null;
}

/** 在线预设（mxtools.0w0.online /api/v1/presets；账号由 account.0w0.online 授权） */

export type OnlinePresetScope = 'launchOptions' | 'videoConfig' | 'gameSettings';

export interface OnlinePresetListItem {
  id: string;
  title: string;
  description: string | null;
  scopes: OnlinePresetScope[];
  appVersion: string | null;
  usageCount: number;
  commentCount: number;
  /** 服务端新增字段；旧服务端缺省时按 0 / false / 1 处理。 */
  likeCount?: number;
  liked?: boolean;
  version?: number;
  versionNote?: string | null;
  status?: OnlinePresetStatus;
  /** 仅作者列表：被管理员下架后不能自行重新上架。 */
  moderated?: boolean;
  /** 封面更新时间；null 表示没有封面，显示生成的占位封面。 */
  coverVersion?: string | null;
  author: {id: string; displayName: string | null; avatarUrl?: string | null} | null;
  createdAt: string;
  updatedAt: string;
}

export type OnlinePresetStatus = 'PUBLISHED' | 'REMOVED';

export interface OnlinePresetVersion {
  version: number;
  scopes: OnlinePresetScope[];
  appVersion: string | null;
  note: string | null;
  createdAt: string;
  current: boolean;
}

export interface OnlinePresetLikeResult {
  id: string;
  liked: boolean;
  likeCount: number;
}

export interface OnlinePresetReplyPage {
  items: OnlinePresetComment[];
  hasMore: boolean;
  nextCursor: string | null;
}

/** 预设服务中的账号资料；未同步过资料时只有 id/displayName/role。 */
export interface OnlinePresetProfile {
  id: string;
  displayName: string | null;
  role?: string;
  hasEmail?: boolean;
  notifyReplies?: boolean;
}

export interface OnlinePresetDetail extends OnlinePresetListItem {
  /** ApexConfigSnapshot v1 原文 */
  payload: unknown;
}

export interface OnlinePresetUseResult {
  id: string;
  usageCount: number;
  /** ApexConfigSnapshot v1 原文 */
  payload: unknown;
}

export interface OnlinePresetComment {
  id: string;
  authorId: string;
  author: {id: string; displayName: string | null} | null;
  parentId: string | null;
  body: string;
  createdAt: string;
  likeCount?: number;
  liked?: boolean;
  children?: OnlinePresetComment[];
  childrenHasMore?: boolean;
  childrenNextCursor?: string | null;
}

export interface OnlinePresetListQuery {
  q?: string;
  scope?: OnlinePresetScope;
  sort?: 'latest' | 'popular';
  cursor?: string;
  limit?: number;
  /** 只看某位作者的公开预设。 */
  author?: string;
}

/** 作者名片：统计只含公开预设；avatar 是 Rust 下载后的 data URL。 */
export interface OnlinePresetAuthorCard {
  id: string;
  displayName: string | null;
  avatar: string | null;
  presetCount: number;
  usageCount: number;
  likeCount: number;
}
