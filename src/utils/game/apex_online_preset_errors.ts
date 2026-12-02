/**
 * 在线预设错误提示：服务端对校验失败、权限、冲突等返回具体的中文说明，直接展示；
 * 网络、限流、维护和服务器内部错误只有 HTTP 状态或底层英文报错，换成固定文案。
 */
const GENERIC_ERROR_KEYS: Readonly<Record<string, string>> = {
  'online_presets.rate_limited': 'apex.onlinePresets.errors.rateLimited',
  'online_presets.unavailable': 'apex.onlinePresets.errors.unavailable',
  'online_presets.server_error': 'apex.onlinePresets.errors.serverError',
  'online_presets.protocol': 'apex.onlinePresets.errors.serverError',
  'online_presets.network': 'apex.onlinePresets.errors.network',
  'online_auth.network': 'apex.onlinePresets.errors.network',
};

/** 服务端未给出说明时（消息只是 `HTTP 404` 之类），按错误码兜底。 */
const FALLBACK_ERROR_KEYS: Readonly<Record<string, string>> = {
  'online_presets.not_found': 'apex.onlinePresets.errors.notFound',
  'online_presets.conflict': 'apex.onlinePresets.errors.conflict',
  'online_presets.rejected': 'apex.onlinePresets.errors.rejected',
  'online_auth.unauthorized': 'apex.onlinePresets.errors.forbidden',
};

export type OnlinePresetErrorText = {key: string} | {text: string};

export function onlinePresetErrorText(code: string | undefined, message: string): OnlinePresetErrorText {
  const generic = code ? GENERIC_ERROR_KEYS[code] : undefined;
  if (generic) return {key: generic};
  const trimmed = message.trim();
  const fallback = code ? FALLBACK_ERROR_KEYS[code] : undefined;
  if (fallback && (!trimmed || /^HTTP \d{3}$/.test(trimmed))) return {key: fallback};
  return trimmed ? {text: trimmed} : {key: 'apex.onlinePresets.errors.serverError'};
}
