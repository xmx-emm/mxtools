import {tokenizeApexLaunchOptions} from './apex_custom_launch_options.ts';

/** One selectable launch option: a `+cvar`/`-flag` start token plus its arguments. */
export interface ApexLaunchSyncItem {
  /** Merge key; mutually exclusive window flags share one key. */
  key: string;
  /** Start token as written, e.g. `+cl_fovScale`. */
  name: string;
  /** Full source text of the option, e.g. `+cl_fovScale "1.7"`. */
  text: string;
}

const WINDOW_FLAGS = new Set(['-fullscreen', '-window', '-windowed', '-noborder']);
const START_TOKEN = /^[+-][A-Za-z_]/;

function itemKey(name: string): string {
  const lower = name.toLowerCase();
  return WINDOW_FLAGS.has(lower) ? 'window-mode' : lower;
}

/** Split a launch string into per-option items; text before the first option becomes one item. */
export function splitApexLaunchSyncItems(raw: string): ApexLaunchSyncItem[] {
  const tokens = tokenizeApexLaunchOptions(raw);
  const starts = tokens.filter(token => START_TOKEN.test(token.value) && !token.hasQuotes);
  if (!starts.length) return raw.trim() ? [{key: 'raw', name: raw.trim(), text: raw.trim()}] : [];
  const items = starts.map((token, index) => ({
    key: itemKey(token.value),
    name: token.raw,
    text: raw.slice(token.start, starts[index + 1]?.start ?? raw.length).trim(),
  }));
  const prefix = raw.slice(0, starts[0].start).trim();
  return prefix ? [{key: 'prefix', name: prefix, text: prefix}, ...items] : items;
}

/**
 * Write the selected source items into a target launch string: a matching
 * target option is replaced in place, a missing one is appended, and every
 * other target option is kept as it was.
 */
export function mergeApexLaunchSyncItems(targetRaw: string, selected: readonly ApexLaunchSyncItem[]): string {
  const pending = new Map<string, string[]>();
  for (const item of selected) pending.set(item.key, [...(pending.get(item.key) ?? []), item.text]);
  const out: string[] = [];
  for (const item of splitApexLaunchSyncItems(targetRaw)) {
    const replacement = pending.get(item.key);
    if (!replacement) out.push(item.text);
    else if (replacement.length) {
      out.push(...replacement);
      pending.set(item.key, []);
    }
  }
  for (const texts of pending.values()) out.push(...texts);
  return out.join(' ');
}
