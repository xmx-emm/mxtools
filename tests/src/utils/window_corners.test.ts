import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';

const applyWindowRoundedCorners = vi.fn();
vi.mock('@/ipc/commands.ts', () => ({applyWindowRoundedCorners}));

const {initWindowCorners, WINDOW_CORNERS_ATTR, WINDOW_MAXIMIZED_ATTR} = await import('@/utils/window_corners.ts');

function fakeWindow(maximized = false) {
  let onResized: (() => void) | null = null;
  const window = {
    isMaximized: vi.fn(async () => maximized),
    isFullscreen: vi.fn(async () => false),
    onResized: vi.fn(async (handler: () => void) => {
      onResized = handler;
      return () => undefined;
    }),
  };
  return {
    window,
    setMaximized(value: boolean) {
      maximized = value;
    },
    resize: () => onResized?.(),
  };
}

const attrs = new Map<string, string>();
const fakeRoot = {
  getAttribute: (name: string) => attrs.get(name) ?? null,
  hasAttribute: (name: string) => attrs.has(name),
  setAttribute: (name: string, value: string) => void attrs.set(name, value),
  removeAttribute: (name: string) => void attrs.delete(name),
  toggleAttribute: (name: string, force: boolean) => {
    if (force) attrs.set(name, '');
    else attrs.delete(name);
    return force;
  },
};
vi.stubGlobal('document', {documentElement: fakeRoot});
const root = () => fakeRoot;

afterEach(() => {
  root().removeAttribute(WINDOW_CORNERS_ATTR);
  root().removeAttribute(WINDOW_MAXIMIZED_ATTR);
  applyWindowRoundedCorners.mockReset();
});

describe('window corners', () => {
  it('leaves the page alone when DWM rounds the window', async () => {
    applyWindowRoundedCorners.mockResolvedValue('native');
    const fake = fakeWindow();
    await initWindowCorners(fake.window as never);
    expect(root().hasAttribute(WINDOW_CORNERS_ATTR)).toBe(false);
    expect(fake.window.onResized).not.toHaveBeenCalled();
  });

  it('rounds in CSS on Windows 10 and squares while maximized', async () => {
    applyWindowRoundedCorners.mockResolvedValue('css');
    const fake = fakeWindow();
    await initWindowCorners(fake.window as never);
    expect(root().getAttribute(WINDOW_CORNERS_ATTR)).toBe('css');
    expect(root().hasAttribute(WINDOW_MAXIMIZED_ATTR)).toBe(false);

    fake.setMaximized(true);
    fake.resize();
    await vi.waitFor(() => expect(root().hasAttribute(WINDOW_MAXIMIZED_ATTR)).toBe(true));
  });

  it('makes frameless windows transparent and clips the page', () => {
    const windows = readFileSync(resolve('src/utils/windows.ts'), 'utf8');
    expect(windows).toContain("options?.decorations === false ? {transparent: true} : {}");
    const conf = JSON.parse(readFileSync(resolve('src-tauri/tauri.conf.json'), 'utf8'));
    expect(conf.app.windows[0]).toMatchObject({decorations: false, transparent: true});
    const css = readFileSync(resolve('src/assets/styles/global.css'), 'utf8');
    expect(css).toContain("html[data-mx-window-corners='css']:not([data-mx-window-maximized]) body");
    expect(css).toContain('clip-path: inset(0 round var(--mx-window-radius, 8px))');
  });
});
