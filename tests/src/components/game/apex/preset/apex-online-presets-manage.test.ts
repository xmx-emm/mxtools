import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {effectScope, type Ref} from 'vue';
import type {OnlineAccount, OnlinePresetDetail, OnlinePresetListItem} from '@/types/online.ts';

const mocks = vi.hoisted(() => ({
  onlinePresetsList: vi.fn(), onlineMyPresets: vi.fn(), onlineAuthGetAccount: vi.fn(),
  onlinePresetLike: vi.fn(), onlinePresetRevise: vi.fn(), onlinePresetRemove: vi.fn(),
  onlinePresetRestore: vi.fn(), onlinePresetProfile: vi.fn(),
  startLogin: vi.fn(), buildSnapshot: vi.fn(),
  success: vi.fn(), error: vi.fn(), warning: vi.fn(),
}));
const account = vi.hoisted(() => ({value: null as unknown}));
vi.mock('@/ipc/commands.ts', () => ({...mocks,
  onlinePresetAuthor: vi.fn(() => Promise.resolve(null)), onlinePresetCover: vi.fn(() => Promise.resolve(null)),
  onlinePresetCommentCreate: vi.fn(), onlinePresetComments: vi.fn(), onlinePresetCommentReplies: vi.fn(),
  onlinePresetPublish: vi.fn(), onlinePresetReport: vi.fn(), onlinePresetUse: vi.fn(),
  onlinePresetSetReplyMail: vi.fn(), onlinePresetUpdateInfo: vi.fn(), onlinePresetVersions: vi.fn(),
}));
vi.mock('@/stores/game/apex.ts', () => ({useApexStore: () => ({})}));
vi.mock('@/utils/windows.ts', () => ({openApexConfigSnapshotWindow: vi.fn()}));
vi.mock('@/utils/game/apex_online_preset_open.ts', () => ({openOnlinePresetPreview: vi.fn()}));
vi.mock('@/utils/game/apex_snapshot_details.ts', () => ({snapshotDetails: () => [{key: 'k', value: 'v'}]}));
vi.mock('@/utils/game/apex_config_snapshot.ts', () => ({
  buildApexConfigSnapshot: mocks.buildSnapshot, parseApexConfigSnapshot: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-clipboard-manager', () => ({writeText: vi.fn()}));
vi.mock('@/ipc/error.ts', () => ({IpcCommandError: class IpcCommandError extends Error { code = ''; }}));
vi.mock('vue-i18n', () => ({useI18n: () => ({t: (key: string) => key})}));
vi.mock('vue-toastification', () => ({useToast: () => mocks}));
vi.mock('@/composables/useOnlineAccount.ts', async () => {
  const {ref} = await vi.importActual<typeof import('vue')>('vue');
  return {useOnlineAccount: () => {
    const shared = ref(account.value);
    return {account: shared, startLogin: mocks.startLogin, refreshAccount: vi.fn()};
  }};
});
vi.mock('vue', async () => ({...await vi.importActual<typeof import('vue')>('vue'),
  useSSRContext: () => ({modules: new Set()}),
}));
vi.mock('vuetify/components/VDialog', () => ({VDialog: {}}));
vi.mock('vuetify/components/VCard', () => ({VCard: {}, VCardText: {}, VCardActions: {}}));
vi.mock('vuetify/components/VTextField', () => ({VTextField: {}}));
vi.mock('vuetify/components/VTextarea', () => ({VTextarea: {}}));
vi.mock('vuetify/components/VBtnToggle', () => ({VBtnToggle: {}}));
vi.mock('vuetify/components/VBtn', () => ({VBtn: {}}));
vi.mock('vuetify/components/VGrid', () => ({VSpacer: {}}));
vi.mock('vuetify/components/VProgressCircular', () => ({VProgressCircular: {}}));
vi.mock('vuetify/components/VCheckbox', () => ({VCheckbox: {}, VCheckboxBtn: {}}));
vi.mock('vuetify/components/VIcon', () => ({VIcon: {}}));
vi.mock('vuetify/components/transitions', () => ({VExpandTransition: {}}));
vi.mock('vuetify/components/VSelect', () => ({VSelect: {}}));
vi.mock('vuetify/components/VAlert', () => ({VAlert: {}}));
vi.mock('vuetify/components/VSwitch', () => ({VSwitch: {}}));
vi.mock('vuetify/components/VMenu', () => ({VMenu: {}}));
vi.mock('vuetify/components/VList', () => ({VList: {}, VListItem: {}}));
vi.mock('vuetify/components/VChip', () => ({VChip: {}}));
vi.mock('@/components/common/MarkdownEditor.vue', () => ({default: {}}));
import Component from '@/components/game/apex/preset/ApexOnlinePresetsPanel.vue';

type Selection = Record<'launch' | 'aiming' | 'controller' | 'gameSettings' | 'bindings' | 'video', boolean>;
type State = {
  items: Ref<OnlinePresetListItem[]>;
  account: Ref<OnlineAccount | null>;
  view: Ref<'browse' | 'mine'>;
  publish_open: Ref<boolean>;
  publish_mode: Ref<'publish' | 'revise'>;
  publish_payload: Ref<unknown>;
  publish_selection: Selection;
  revise_note: Ref<string>;
  toggle_like(target: 'preset' | 'comment', entity: OnlinePresetListItem): Promise<void>;
  open_revise(preset: OnlinePresetListItem): void;
  submit_publish(): Promise<void>;
  open_remove(preset: OnlinePresetListItem): void;
  submit_remove(): Promise<void>;
  restore_preset(preset: OnlinePresetListItem): Promise<void>;
  load_list(cursor?: string): Promise<void>;
};

const ME: OnlineAccount = {id: 'me', email: null, displayName: 'Me'};
const scopes: ReturnType<typeof effectScope>[] = [];
function item(patch: Partial<OnlinePresetListItem> = {}): OnlinePresetListItem {
  return {
    id: 'p1', title: 'Preset', description: null, scopes: ['videoConfig'], appVersion: null,
    usageCount: 0, commentCount: 0, likeCount: 2, liked: false, version: 1, status: 'PUBLISHED',
    author: {id: 'me', displayName: 'Me'}, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
    ...patch,
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => {resolve = yes; reject = no;});
  return {promise, resolve, reject};
}
function setupPanel() {
  const scope = effectScope();
  scopes.push(scope);
  const setup = (Component as unknown as {
    setup(props: object, context: {expose: () => void; emit: () => void}): State;
  }).setup;
  return scope.run(() => setup({}, {expose: vi.fn(), emit: vi.fn()}))!;
}

beforeEach(() => {
  vi.resetAllMocks();
  account.value = ME;
});
afterEach(() => {scopes.splice(0).forEach(scope => scope.stop());});

describe('online preset likes', () => {
  it('updates optimistically and keeps the server count', async () => {
    const state = setupPanel();
    const preset = item();
    state.items.value = [preset];
    const like = deferred<{id: string; liked: boolean; likeCount: number}>();
    mocks.onlinePresetLike.mockReturnValueOnce(like.promise);
    const pending = state.toggle_like('preset', state.items.value[0]);
    expect(state.items.value[0]).toMatchObject({liked: true, likeCount: 3});
    expect(mocks.onlinePresetLike).toHaveBeenCalledWith({target: 'preset', id: 'p1', liked: true});
    like.resolve({id: 'p1', liked: true, likeCount: 7});
    await pending;
    expect(state.items.value[0]).toMatchObject({liked: true, likeCount: 7});
  });

  it('rolls back and reports on failure, and ignores double clicks in flight', async () => {
    const state = setupPanel();
    state.items.value = [item({liked: true, likeCount: 1})];
    const like = deferred<never>();
    mocks.onlinePresetLike.mockReturnValueOnce(like.promise);
    const pending = state.toggle_like('preset', state.items.value[0]);
    await state.toggle_like('preset', state.items.value[0]);
    expect(mocks.onlinePresetLike).toHaveBeenCalledTimes(1);
    like.reject(new Error('like failed'));
    await pending;
    expect(state.items.value[0]).toMatchObject({liked: true, likeCount: 1});
    expect(mocks.error).toHaveBeenCalledWith('like failed');
  });

  it('asks a signed-out user to sign in instead of calling the server', async () => {
    account.value = null;
    const state = setupPanel();
    state.items.value = [item()];
    await state.toggle_like('preset', state.items.value[0]);
    expect(mocks.startLogin).toHaveBeenCalledOnce();
    expect(mocks.onlinePresetLike).not.toHaveBeenCalled();
    expect(state.items.value[0]).toMatchObject({liked: false, likeCount: 2});
  });
});

describe('author preset management', () => {
  it('preselects the original scopes and publishes a new version of the same preset', async () => {
    const state = setupPanel();
    state.items.value = [item({scopes: ['launchOptions', 'videoConfig']})];
    state.open_revise(state.items.value[0]);
    expect(state.publish_open.value).toBe(true);
    expect(state.publish_mode.value).toBe('revise');
    expect({...state.publish_selection}).toEqual({
      launch: true, video: true, gameSettings: false, aiming: false, controller: false, bindings: false,
    });
    state.publish_payload.value = {launchOptions: {raw: '-novid'}, videoConfig: {}, gameSettings: {}};
    state.revise_note.value = '  fixed fov  ';
    mocks.buildSnapshot.mockReturnValueOnce({snapshot: true});
    mocks.onlinePresetRevise.mockResolvedValueOnce({
      ...item({version: 2, versionNote: 'fixed fov', scopes: ['launchOptions', 'videoConfig']}),
      payload: {large: true},
    } satisfies OnlinePresetDetail);
    await state.submit_publish();
    expect(mocks.buildSnapshot.mock.calls[0][0].selection).toEqual({
      launchOptions: true, videoConfig: true, gameSettings: false, aiming: false, controller: false, bindings: false,
    });
    expect(mocks.onlinePresetRevise).toHaveBeenCalledWith({id: 'p1', payload: {snapshot: true}, note: 'fixed fov'});
    expect(state.items.value[0]).toMatchObject({version: 2, versionNote: 'fixed fov'});
    expect(state.items.value[0]).not.toHaveProperty('payload');
    expect(state.publish_open.value).toBe(false);
  });

  it('does not open the revise flow for a removed preset', () => {
    const state = setupPanel();
    state.open_revise(item({status: 'REMOVED'}));
    expect(state.publish_open.value).toBe(false);
  });

  it('takes a preset down and restores it, but never restores a moderator removal', async () => {
    const state = setupPanel();
    state.items.value = [item()];
    mocks.onlinePresetRemove.mockResolvedValueOnce({id: 'p1', status: 'REMOVED'});
    state.open_remove(state.items.value[0]);
    await state.submit_remove();
    expect(state.items.value[0].status).toBe('REMOVED');

    mocks.onlinePresetRestore.mockResolvedValueOnce({...item({status: 'PUBLISHED'}), payload: {}});
    await state.restore_preset(state.items.value[0]);
    expect(state.items.value[0].status).toBe('PUBLISHED');

    state.items.value = [item({status: 'REMOVED', moderated: true})];
    await state.restore_preset(state.items.value[0]);
    expect(mocks.onlinePresetRestore).toHaveBeenCalledOnce();
  });
});
