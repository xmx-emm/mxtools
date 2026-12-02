import {useToast} from 'vue-toastification';
import {
  applyApexGameSettings,
  getApexGameSettings,
  restoreApexGameSettings,
  setApexVideoConfig,
} from '@/ipc/commands.ts';
import type {
  ApexBinding,
  ApexGameSettingsApplyRequest,
  ApexGameSettingsFile,
  ApexGameSettingsReport,
} from '@/types/apex_game_settings.ts';
import type {ApexStoreThis} from './types.ts';
import type {ApexConfigMutationMeta} from '@/types/apex_history.ts';
import {createApexHistoryTransactionId} from '@/utils/game/apex_history.ts';
import {
  APEX_MASTER_VOLUME_KEY,
  isApexMasterVolumeModified,
} from '@/utils/game/apex_video_config.ts';

const gameSettingsLoadRequests = new WeakMap<object, Promise<void>>();

function invalidateGameSettingsLoad(store: ApexStoreThis) {
  store.game_settings_request_generation += 1;
  store.is_game_settings_loading = false;
  if (store.game_settings_load_status === 'loading') {
    store.game_settings_load_status = store.game_settings_loaded ? 'ready' : 'idle';
  }
}

function gameSettingsWriteInProgress(store: ApexStoreThis): boolean {
  return store.is_game_settings_saving
    || store.is_game_settings_restoring
    || store.is_video_config_saving
    || store.is_config_snapshot_applying
    || store.quick_preset_applying;
}

function releaseBindingInput(store: ApexStoreThis, targetId: string | null, input: string): boolean {
  if (!input) return true;
  const conflicts = store.game_settings_bindings.filter(binding => (
    binding.id !== targetId && binding.input.toUpperCase() === input.toUpperCase()
  ));
  if (conflicts.some(binding => !binding.editable)) return false;
  for (const binding of conflicts) binding.input = '';
  return true;
}

export function adoptApexGameSettingsReport(
  store: ApexStoreThis,
  report: ApexGameSettingsReport,
) {
  store.game_settings_report = report;
  store.game_settings_values = {
    settings: {...report.settings.values},
    profile: {...report.profile.values},
  };
  store.original_game_settings_values = {
    settings: {...report.settings.values},
    profile: {...report.profile.values},
  };
  store.game_settings_bindings = report.bindings.map(binding => ({...binding}));
  store.original_game_settings_bindings = Object.fromEntries(
    report.bindings.map(binding => [binding.id, binding.input]),
  );
  store.game_settings_binding_draft_sequence = 0;
  store.game_settings_loaded = true;
  store.game_settings_loaded_key = 'machine';
  store.game_settings_load_status = 'ready';
  store.game_settings_load_error = null;
  store.reset_pending_scopes = store.reset_pending_scopes.filter(
    scope => scope !== 'gameSettings',
  );
}

export function buildApexGameSettingsMutation(
  store: ApexStoreThis,
): Omit<ApexGameSettingsApplyRequest, 'historySource' | 'transactionId'> | null {
  const report = store.game_settings_report;
  if (!report) return null;
  const settingsUpdates = changedValues(
    store.game_settings_values.settings,
    store.original_game_settings_values.settings,
  );
  const profileUpdates = changedValues(
    store.game_settings_values.profile,
    store.original_game_settings_values.profile,
  );
  const bindingMutations: ApexGameSettingsApplyRequest['bindingMutations'] = [];
  const currentById = new Map(store.game_settings_bindings.map(binding => [binding.id, binding]));
  for (const [id, originalInput] of Object.entries(store.original_game_settings_bindings)) {
    const binding = currentById.get(id);
    if (!binding || !binding.input) {
      bindingMutations.push({operation: 'delete', id});
    } else if (binding.input !== originalInput) {
      bindingMutations.push({operation: 'update', id, input: binding.input});
    }
  }
  for (const binding of store.game_settings_bindings) {
    if (binding.id in store.original_game_settings_bindings || !binding.input) continue;
    if (binding.createCommand) {
      bindingMutations.push({
        operation: 'createCommand',
        command: binding.createCommand,
        input: binding.input,
        context: binding.context === 1 ? 1 : 0,
      });
      continue;
    }
    if (!binding.templateId) continue;
    bindingMutations.push({
      operation: 'create',
      templateId: binding.templateId,
      input: binding.input,
      context: binding.context === 1 ? 1 : 0,
    });
  }
  return {
    settingsRevision: report.settings.revision,
    profileRevision: report.profile.revision,
    settingsUpdates,
    profileUpdates,
    bindingMutations,
  };
}

function changedValues(
  current: Record<string, string>,
  original: Record<string, string>,
): Record<string, string> {
  const updates: Record<string, string> = {};
  for (const [key, value] of Object.entries(current)) {
    if (original[key] !== value) updates[key] = value;
  }
  return updates;
}

export const apexSettingsActions = {
  async load_apex_game_settings(
    this: ApexStoreThis,
    options?: {silent?: boolean; force?: boolean; discardLocal?: boolean},
  ): Promise<void> {
    if (this.is_game_settings_loading && !options?.force) {
      return gameSettingsLoadRequests.get(this) ?? Promise.resolve();
    }
    const generation = ++this.game_settings_request_generation;
    this.is_game_settings_loading = true;
    this.game_settings_load_status = 'loading';
    this.game_settings_load_error = null;
    const request = (async () => {
      try {
        const report = await getApexGameSettings();
        if (generation !== this.game_settings_request_generation) return;
        if (this.is_game_settings_files_modified && !options?.discardLocal) {
          this.game_settings_load_status = this.game_settings_loaded ? 'ready' : 'idle';
          return;
        }
        adoptApexGameSettingsReport(this, report);
      } catch (error) {
        if (generation !== this.game_settings_request_generation) return;
        console.warn('load_apex_game_settings failed', error);
        this.game_settings_load_error = String(error);
        this.game_settings_load_status = 'error';
        if (!options?.silent) useToast().error(String(error));
      } finally {
        if (generation === this.game_settings_request_generation) {
          this.is_game_settings_loading = false;
          gameSettingsLoadRequests.delete(this);
        }
      }
    })();
    gameSettingsLoadRequests.set(this, request);
    return request;
  },

  start_game_settings(this: ApexStoreThis, force = false) {
    // The audio section also shows master volume from videoconfig.txt.
    this.start_video_config();
    if (!force && this.reset_pending_scopes.includes('gameSettings')) return;
    if (!force && this.game_settings_loaded) {
      // Re-read clean cached settings when returning to the tab so external
      // Apex edits are reflected without overwriting local unapplied changes.
      if (!this.is_game_settings_files_modified && !this.is_game_settings_loading) {
        void this.load_apex_game_settings({silent: true, force: true});
      }
      return;
    }
    void this.load_apex_game_settings();
  },

  set_game_setting_value(
    this: ApexStoreThis,
    file: ApexGameSettingsFile,
    key: string,
    value: string,
  ) {
    if (gameSettingsWriteInProgress(this)
      || this.game_settings_values[file][key] === value) return;
    invalidateGameSettingsLoad(this);
    this.game_settings_values[file][key] = value;
  },

  set_game_binding_slot(
    this: ApexStoreThis,
    templateId: string,
    bindingId: string | null,
    input: string,
    context: 0 | 1,
  ) {
    if (gameSettingsWriteInProgress(this)) return;
    if (bindingId) {
      const index = this.game_settings_bindings.findIndex(item => item.id === bindingId);
      if (index < 0) return;
      const binding = this.game_settings_bindings[index];
      if (!binding.editable) return;
      if (binding.input === input) return;
      if (!releaseBindingInput(this, bindingId, input)) return;
      invalidateGameSettingsLoad(this);
      if (binding.templateId && !input) {
        this.game_settings_bindings.splice(index, 1);
      } else {
        binding.input = input;
      }
      return;
    }
    if (!input) return;
    const template = this.game_settings_bindings.find(item => item.id === templateId);
    if (!template?.editable) return;
    if (!releaseBindingInput(this, null, input)) return;
    invalidateGameSettingsLoad(this);
    const sequence = ++this.game_settings_binding_draft_sequence;
    this.game_settings_bindings.push({
      ...template,
      id: `binding:draft:${sequence}`,
      input,
      context,
      occurrence: sequence,
      templateId,
    });
  },

  async apply_apex_game_settings(
    this: ApexStoreThis,
    options?: {silent?: boolean} & ApexConfigMutationMeta,
  ): Promise<boolean> {
    const report = this.game_settings_report;
    if (!report || gameSettingsWriteInProgress(this)) return false;
    const mutation = buildApexGameSettingsMutation(this);
    const filesChanged = Boolean(mutation && (Object.keys(mutation.settingsUpdates).length
      || Object.keys(mutation.profileUpdates).length
      || mutation.bindingMutations.length));
    // Master volume is staged here but stored in videoconfig.txt.
    const volume = isApexMasterVolumeModified(this)
      ? this.video_config_values[APEX_MASTER_VOLUME_KEY]
      : undefined;
    if (!filesChanged && volume === undefined) {
      if (!options?.silent) useToast().info('apex.gameSettings.noChanges');
      return false;
    }

    const historySource = options?.historySource ?? 'apply';
    const transactionId = options?.transactionId ?? createApexHistoryTransactionId();
    this.is_game_settings_saving = true;
    try {
      if (filesChanged && mutation) {
        invalidateGameSettingsLoad(this);
        const next = await applyApexGameSettings({...mutation, historySource, transactionId});
        adoptApexGameSettingsReport(this, next);
      }
      if (volume !== undefined) {
        await setApexVideoConfig({
          updates: {[APEX_MASTER_VOLUME_KEY]: volume},
          historySource,
          transactionId,
        });
        this.original_video_config[APEX_MASTER_VOLUME_KEY] = volume;
      }
      if (!options?.silent) useToast().success('apex.gameSettings.applySuccess');
      return true;
    } catch (error) {
      console.warn('apply_apex_game_settings failed', error);
      if (!options?.silent) useToast().error(String(error), {timeout: 8000});
      return false;
    } finally {
      this.is_game_settings_saving = false;
    }
  },

  async restore_apex_game_settings(
    this: ApexStoreThis,
    restoreSettings: boolean,
    restoreProfile: boolean,
  ): Promise<boolean> {
    const report = this.game_settings_report;
    if (!report || gameSettingsWriteInProgress(this)) return false;
    invalidateGameSettingsLoad(this);
    this.is_game_settings_restoring = true;
    try {
      const next = await restoreApexGameSettings({
        settingsRevision: report.settings.revision,
        profileRevision: report.profile.revision,
        restoreSettings,
        restoreProfile,
      });
      adoptApexGameSettingsReport(this, next);
      useToast().success('apex.gameSettings.restoreSuccess');
      return true;
    } catch (error) {
      console.warn('restore_apex_game_settings failed', error);
      useToast().error(String(error), {timeout: 8000});
      return false;
    } finally {
      this.is_game_settings_restoring = false;
    }
  },

  replace_game_settings_bindings(this: ApexStoreThis, bindings: ApexBinding[]) {
    if (gameSettingsWriteInProgress(this)) return;
    invalidateGameSettingsLoad(this);
    this.game_settings_bindings = bindings.map(binding => ({...binding}));
  },
};
