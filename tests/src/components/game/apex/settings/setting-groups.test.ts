import {beforeEach, expect, it, vi} from 'vitest';
import {createPinia, setActivePinia} from 'pinia';
import {ref} from 'vue';
import {useApexStore} from '@/stores/game/apex.ts';

const toast = vi.hoisted(() => ({warning: vi.fn(), error: vi.fn()}));
vi.mock('vue-toastification', () => ({useToast: () => toast}));
vi.mock('vue', async () => ({...await vi.importActual('vue'), onMounted: vi.fn(), onBeforeUnmount: vi.fn(),
  useSSRContext: () => ({modules: new Set()})}));
vi.mock('vue-i18n', async () => ({...await vi.importActual('vue-i18n'), useI18n: () => ({locale: ref('zh-CN'), te: () => false,
  t: (key: string, params: unknown) => JSON.stringify({key, params})})}));
import Component from '@/components/game/apex/settings/ApexGameSettings.vue';
vi.mock('vuetify/components/VBtn', () => ({VBtn: {}}));
vi.mock('vuetify/components/VBtnToggle', () => ({VBtnToggle: {}}));
vi.mock('vuetify/components/VChip', () => ({VChip: {}}));
vi.mock('vuetify/components/VIcon', () => ({VIcon: {}}));
vi.mock('vuetify/components/VList', () => ({VList: {}, VListItem: {}}));
vi.mock('vuetify/components/VSwitch', () => ({VSwitch: {}}));
vi.mock('vuetify/components/VTextField', () => ({VTextField: {}}));
vi.mock('@/components/game/apex/common/ApexNumberInput.vue', () => ({default: {}}));
vi.mock('@/components/game/apex/common/ApexRangeInput.vue', () => ({default: {}}));
vi.mock('@/components/game/apex/settings/ApexBindingSelect.vue', () => ({default: {}}));
vi.mock('@/components/game/apex/settings/ApexGameSettingTip.vue', () => ({default: {}}));
vi.mock('@/components/game/apex/settings/ApexLaserSightColorInput.vue', () => ({default: {}}));


beforeEach(() => { setActivePinia(createPinia()); });

type Field = {id: string};
type State = {
  visibleFields: {value: Field[]};
  setValue(field: Field, value: string): void;
  toggleGroup(field: Field): void;
};

function setup(alcEnabled: string) {
  const store = useApexStore();
  store.game_settings_section = 'controller';
  store.game_settings_values.profile.gamepad_custom_enabled = alcEnabled;
  store.game_settings_values.profile.gamepad_use_per_scope_sensitivity_scalars = '0';
  const state = (Component as unknown as {setup(props: object, context: object): State})
    .setup({}, {expose: vi.fn()});
  const ids = () => state.visibleFields.value.map(field => field.id);
  const field = (id: string) => ({id, ...state.visibleFields.value.find(item => item.id === id)});
  return {store, state, ids, field};
}

it('collapses children while the parent toggle is off and expands them when switched on', () => {
  const {state, ids, field} = setup('0');
  expect(ids()).toContain('alcEnabled');
  expect(ids()).not.toContain('alcDeadzone');
  state.setValue(field('alcEnabled'), '1');
  expect(ids()).toContain('alcDeadzone');
  expect(ids()).toContain('alcPerOpticEnabled');
  // Nested group follows its own parent toggle.
  expect(ids()).not.toContain('alcScope0');
});

it('lets the user collapse and re-expand a group manually', () => {
  const {state, ids, field} = setup('1');
  expect(ids()).toContain('alcDeadzone');
  state.toggleGroup(field('alcEnabled'));
  expect(ids()).not.toContain('alcDeadzone');
  expect(ids()).not.toContain('alcScope0');
  state.toggleGroup(field('alcEnabled'));
  expect(ids()).toContain('alcDeadzone');
});

it('shows matching children while searching even when the group is collapsed', () => {
  const {store, ids} = setup('0');
  store.game_settings_filter_search = 'gamepad_custom_deadzone_in';
  expect(ids()).toEqual(['alcDeadzone']);
});
