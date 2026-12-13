import {invoke} from '@tauri-apps/api/core';
import {IpcCommandError, normalizeIpcError} from '@/ipc/error.ts';
import type {InputMethodItem, WubiLexiconInfo} from '@/types/inputMethod.ts';
import type {PortForwarding} from '@/types/network.ts';
import type {RdpConnection} from '@/types/rdp.ts';
import type {WindowsUser} from '@/types/windows.ts';
import type {SteamUser} from '@/types/steam.ts';
import type {EaDesktopUser} from '@/types/ea.ts';
import type {ContextMenuItem, CustomBackgroundFolder} from '@/types/explorer.ts';
import type {AppInfo} from '@/types/app.ts';
import type {PrimaryDisplayInfo} from '@/types/apex_quick_preset.ts';
import type {
  ApexConfigHistoryEntry,
  ApexHistorySnapshotRequest,
  ApexConfigMutationRequest,
  ApexConfigMutationResult,
  ApexConfigMutationMeta,
  ApexHistoryRestoreResult,
  ApexLauncherRef,
  ApexResetResult,
} from '@/types/apex_history.ts';
import type {
  ApexGameSettingsApplyRequest,
  ApexGameSettingsReport,
  ApexGameSettingsRestoreRequest,
} from '@/types/apex_game_settings.ts';
import type {
  GameOptimizerActionResult,
  GameOptimizerReport,
  NetworkBenchmark,
} from '@/types/game_optimizer.ts';
import type {
  RazerPollingApplyResult,
  RazerPollingCapabilityResult,
  RazerPollingConfig,
  RazerPollingStatus,
} from '@/types/razer_polling.ts';
import type {
  LocalShare,
  MappedDrive,
  NetworkDevice,
  NtfsAclPreview,
  RemoteConnectionRequest,
  RemoteShare,
  RemoveShareResult,
  RepairResult,
  ShareAccount,
  ShareAccessSummary,
  ShareApplyResult,
  ShareDetails,
  ShareHealthReport,
  ShareMutationRequest,
  SmbActivity,
} from '@/types/folder_sharing.ts';
import type {
  AppRepairActionResult,
  AppRepairCheckResult,
  AppRepairTarget,
} from '@/types/app_repair.ts';
import type {
  NetworkRepairActionResult,
  NetworkRepairCheck,
} from '@/types/network_repair.ts';
import type {
  ApexLaunchRepairActionResult,
  ApexLaunchRepairCheckResult,
  ApexLaunchRepairTarget,
} from '@/types/apex_launch_repair.ts';
import type {
  BackgroundRuntimeConfig,
  BackgroundRuntimeRazerUpdate,
  BackgroundRuntimeSnapshot,
  RazerBackgroundConfig,
} from '@/types/background_runtime.ts';
import type {InstalledGameScanReport} from '@/types/game_scan.ts';
import type {
  OnlineAccount,
  OnlinePresetAuthorCard,
  OnlinePresetComment,
  OnlinePresetListItem,
  OnlinePresetListQuery,
  OnlinePresetDetail,
  OnlinePresetUseResult,
  OnlinePresetLikeResult,
  OnlinePresetProfile,
  OnlinePresetReplyPage,
  OnlinePresetVersion,
} from '@/types/online.ts';

/** Typed wrapper around Tauri `invoke`. */
export async function ipcInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args);
  } catch (error) {
    const payload = normalizeIpcError(error, cmd);
    console.error('Tauri IPC command failed', {command: cmd, payload, error});
    throw new IpcCommandError(cmd, payload, error);
  }
}

/** Restore the native desktop cursor after a drag fallback. */
export function restoreCursorPosition(x: number, y: number): Promise<void> {
  return ipcInvoke<void>('restore_cursor_position', {x, y});
}

/** Capture the native desktop cursor position for a drag fallback. */
export function getCursorPosition(): Promise<[number, number]> {
  return ipcInvoke<[number, number]>('get_cursor_position');
}

export function getBackgroundRuntime(): Promise<BackgroundRuntimeSnapshot> {
  return ipcInvoke<BackgroundRuntimeSnapshot>('background_runtime_get');
}

export function setBackgroundRuntimeAutostart(enabled: boolean): Promise<BackgroundRuntimeSnapshot> {
  return ipcInvoke<BackgroundRuntimeSnapshot>('background_runtime_set_autostart', {enabled});
}

export function configureBackgroundRuntime(config: BackgroundRuntimeConfig): Promise<BackgroundRuntimeSnapshot> {
  return ipcInvoke<BackgroundRuntimeSnapshot>('background_runtime_configure', {config});
}

export function setBackgroundRuntimeBetaFeatures(enabled: boolean): Promise<BackgroundRuntimeSnapshot> {
  return ipcInvoke<BackgroundRuntimeSnapshot>('background_runtime_set_beta_features', {enabled});
}

export function updateBackgroundRuntimeRazer(
  razer: RazerBackgroundConfig,
): Promise<BackgroundRuntimeRazerUpdate> {
  return ipcInvoke<BackgroundRuntimeRazerUpdate>('background_runtime_update_razer', {razer});
}

export function setBackgroundRuntimeLocale(
  locale: BackgroundRuntimeConfig['locale'],
): Promise<BackgroundRuntimeSnapshot> {
  return ipcInvoke<BackgroundRuntimeSnapshot>('background_runtime_set_locale', {locale});
}

export function destroyMainWindow(): Promise<boolean> {
  return ipcInvoke<boolean>('destroy_main_window');
}

export function markBackgroundMainWindowReady(): Promise<void> {
  return ipcInvoke<void>('background_runtime_main_window_ready');
}

export function scanInstalledGames(): Promise<InstalledGameScanReport> {
  return ipcInvoke<InstalledGameScanReport>('scan_installed_games');
}

// ── elevated ──────────────────────────────────────────────

export function isElevated(): Promise<boolean> {
  return ipcInvoke<boolean>('is_elevated');
}

export function restartRequestElevation(): Promise<void> {
  return ipcInvoke<void>('restart_request_elevation');
}

// ── game optimizer ───────────────────────────────────────

export function scanGameOptimizer(args: {
  gamePath?: string | null;
} = {}): Promise<GameOptimizerReport> {
  return ipcInvoke<GameOptimizerReport>('scan_game_optimizer', args);
}

export function applyGameOptimizer(args: {
  actions: string[];
}): Promise<GameOptimizerActionResult[]> {
  return ipcInvoke<GameOptimizerActionResult[]>('apply_game_optimizer', args);
}

export function benchmarkGameNetwork(args: {
  host: string;
  count?: number;
}): Promise<NetworkBenchmark> {
  return ipcInvoke<NetworkBenchmark>('benchmark_game_network', args);
}

// ── Razer polling rate ───────────────────────────────────

export function probeRazerPolling(): Promise<RazerPollingStatus[]> {
  return ipcInvoke<RazerPollingStatus[]>('razer_polling_probe');
}

export function getRazerPollingStatus(): Promise<RazerPollingStatus[]> {
  return ipcInvoke<RazerPollingStatus[]>('razer_polling_status');
}

export function readGameExecutableIcon(path: string): Promise<string | null> {
  return ipcInvoke<string | null>('read_game_executable_icon', {path});
}

export function configureRazerPolling(config: RazerPollingConfig): Promise<RazerPollingStatus[]> {
  return ipcInvoke<RazerPollingStatus[]>('razer_polling_configure', {config});
}

export function setRazerPollingRate(deviceId: string, rateHz: number): Promise<RazerPollingApplyResult> {
  return ipcInvoke<RazerPollingApplyResult>('razer_polling_set_rate', {deviceId, rateHz});
}

export function restoreRazerPollingRate(deviceId: string): Promise<RazerPollingApplyResult> {
  return ipcInvoke<RazerPollingApplyResult>('razer_polling_restore', {deviceId});
}

export function verifyRazerPollingCapabilities(deviceId: string): Promise<RazerPollingCapabilityResult> {
  return ipcInvoke<RazerPollingCapabilityResult>('razer_polling_verify_capabilities', {deviceId});
}

// ── Windows app repair ───────────────────────────────────

export function diagnoseAppRepairCheck(args: {
  target: AppRepairTarget;
  checkId: string;
}): Promise<AppRepairCheckResult> {
  return ipcInvoke<AppRepairCheckResult>('diagnose_app_repair_check', args);
}

export function repairAppIssues(args: {
  target: AppRepairTarget;
  actions: string[];
}): Promise<AppRepairActionResult[]> {
  return ipcInvoke<AppRepairActionResult[]>('repair_app_issues', args);
}

export function diagnoseNetworkRepairCheck(checkId: string): Promise<NetworkRepairCheck> {
  return ipcInvoke<NetworkRepairCheck>('diagnose_network_repair_check', {checkId});
}

export function diagnoseApexLaunchRepairCheck(args: {
  target: ApexLaunchRepairTarget;
  checkId: string;
}): Promise<ApexLaunchRepairCheckResult> {
  return ipcInvoke<ApexLaunchRepairCheckResult>('diagnose_apex_launch_repair_check', args);
}

export function repairApexLaunchIssues(args: {
  target: ApexLaunchRepairTarget;
  actions: string[];
}): Promise<ApexLaunchRepairActionResult[]> {
  return ipcInvoke<ApexLaunchRepairActionResult[]>('repair_apex_launch_issues', args);
}

export function repairNetwork(actions: string[]): Promise<NetworkRepairActionResult[]> {
  return ipcInvoke<NetworkRepairActionResult[]>('repair_network', {request: {actions}});
}

// ── folder sharing ───────────────────────────────────────

export function listLocalShares(): Promise<LocalShare[]> {
  return ipcInvoke<LocalShare[]>('list_local_shares');
}

export function listLocalShareAccess(): Promise<ShareAccessSummary[]> {
  return ipcInvoke<ShareAccessSummary[]>('list_local_share_access');
}

export function listShareAccounts(): Promise<ShareAccount[]> {
  return ipcInvoke<ShareAccount[]>('list_share_accounts');
}

export function previewLocalShare(args: {
  request: ShareMutationRequest;
}): Promise<NtfsAclPreview> {
  return ipcInvoke<NtfsAclPreview>('preview_local_share', args);
}

export function applyLocalShare(args: {
  request: ShareMutationRequest;
}): Promise<ShareApplyResult> {
  return ipcInvoke<ShareApplyResult>('apply_local_share', args);
}

export function getLocalShareDetails(args: {name: string}): Promise<ShareDetails> {
  return ipcInvoke<ShareDetails>('get_local_share_details', args);
}

export function removeLocalShare(args: {
  name: string;
  force: boolean;
  cleanupNtfs: boolean;
}): Promise<RemoveShareResult> {
  return ipcInvoke<RemoveShareResult>('remove_local_share', args);
}

export function discoverNetworkDevices(): Promise<NetworkDevice[]> {
  return ipcInvoke<NetworkDevice[]>('discover_network_devices');
}

export function listRemoteShares(args: {server: string}): Promise<RemoteShare[]> {
  return ipcInvoke<RemoteShare[]>('list_remote_shares', args);
}

export function listMappedDrives(): Promise<MappedDrive[]> {
  return ipcInvoke<MappedDrive[]>('list_mapped_drives');
}

export function openSharedFolder(args: {path: string}): Promise<void> {
  return ipcInvoke<void>('open_shared_folder', args);
}

export function connectRemoteShare(args: {
  request: RemoteConnectionRequest;
}): Promise<MappedDrive> {
  return ipcInvoke<MappedDrive>('connect_remote_share', args);
}

export function disconnectRemoteShare(args: {
  name: string;
  remotePath: string;
  forgetPersistent: boolean;
  force: boolean;
  forgetCredentials: boolean;
}): Promise<void> {
  return ipcInvoke<void>('disconnect_remote_share', args);
}

export function disconnectRemoteServer(args: {
  server: string;
  force: boolean;
  forgetCredentials: boolean;
}): Promise<number> {
  return ipcInvoke<number>('disconnect_remote_server', args);
}

export function getSmbActivity(): Promise<SmbActivity> {
  return ipcInvoke<SmbActivity>('get_smb_activity');
}

export function closeSmbSession(args: {sessionId: string}): Promise<void> {
  return ipcInvoke<void>('close_smb_session', args);
}

export function closeSmbOpenFile(args: {fileId: string}): Promise<void> {
  return ipcInvoke<void>('close_smb_open_file', args);
}

export function scanFolderSharingHealth(): Promise<ShareHealthReport> {
  return ipcInvoke<ShareHealthReport>('scan_folder_sharing_health');
}

export function repairFolderSharing(args: {
  actions: string[];
  confirmPublicProfileChange: boolean;
}): Promise<RepairResult[]> {
  return ipcInvoke<RepairResult[]>('repair_folder_sharing', args);
}

// ── rdp ───────────────────────────────────────────────────

export function getRdpEnabled(): Promise<boolean> {
  return ipcInvoke<boolean>('get_rdp_enabled');
}

export function setRdpEnabled(args: {enabled: boolean}): Promise<void> {
  return ipcInvoke<void>('set_rdp_enabled', args);
}

export function getRdpPort(): Promise<number> {
  return ipcInvoke<number>('get_rdp_port');
}

export function setRdpPort(args: {port: number}): Promise<void> {
  return ipcInvoke<void>('set_rdp_port', args);
}

export function getRdpUsers(): Promise<string[]> {
  return ipcInvoke<string[]>('get_rdp_users');
}

export function addRdpUser(args: {username: string}): Promise<void> {
  return ipcInvoke<void>('add_rdp_user', args);
}

export function removeRdpUser(args: {username: string}): Promise<void> {
  return ipcInvoke<void>('remove_rdp_user', args);
}

export function createRdpLocalUser(args: {username: string; password: string}): Promise<void> {
  return ipcInvoke<void>('create_rdp_local_user', args);
}

export function checkRemotePort(args: {ip: string; port: number}): Promise<boolean> {
  return ipcInvoke<boolean>('check_remote_port', args);
}

export function connectRdp(args: {
  ip: string;
  port: number;
  username?: string | null;
}): Promise<void> {
  return ipcInvoke<void>('connect_rdp', args);
}

export function loadRdpConnections(): Promise<RdpConnection[]> {
  return ipcInvoke<RdpConnection[]>('load_rdp_connections');
}

export function saveRdpConnections(args: {connections: RdpConnection[]}): Promise<void> {
  return ipcInvoke<void>('save_rdp_connections', args);
}

export function exportRdpFile(args: {connection: RdpConnection; path: string}): Promise<void> {
  return ipcInvoke<void>('export_rdp_file', args);
}

// ── windows users ─────────────────────────────────────────

export function getWindowsUsers(): Promise<WindowsUser[]> {
  return ipcInvoke<WindowsUser[]>('get_windows_users');
}

export function addWindowsUser(args: {
  username: string;
  password: string;
}): Promise<void> {
  return ipcInvoke<void>('add_windows_user', args);
}

export function deleteWindowsUser(args: {username: string}): Promise<void> {
  return ipcInvoke<void>('delete_windows_user', args);
}

export function modifyWindowsUserPassword(args: {
  username: string;
  newPassword: string;
}): Promise<void> {
  return ipcInvoke<void>('modify_windows_user_password', args);
}

export function renameWindowsUser(args: {
  oldName: string;
  newName: string;
}): Promise<void> {
  return ipcInvoke<void>('rename_windows_user', args);
}

// ── port forwarding ───────────────────────────────────────

export function getPortForwarding(): Promise<PortForwarding[]> {
  return ipcInvoke<PortForwarding[]>('get_port_forwarding');
}

export function resetPortForwarding(): Promise<PortForwarding[]> {
  return ipcInvoke<PortForwarding[]>('reset_port_forwarding');
}

export function setPortForwarding(args: {item: PortForwarding}): Promise<PortForwarding[]> {
  return ipcInvoke<PortForwarding[]>('set_port_forwarding', args);
}

export function createMultiplePortForwarding(args: {
  list: PortForwarding[];
}): Promise<PortForwarding[]> {
  return ipcInvoke<PortForwarding[]>('create_multiple_port_forwarding', args);
}

export function delPortForwarding(args: {item: PortForwarding}): Promise<PortForwarding[]> {
  return ipcInvoke<PortForwarding[]>('del_port_forwarding', args);
}

export function loadPortForwarding(args: {filepath: string}): Promise<PortForwarding[]> {
  return ipcInvoke<PortForwarding[]>('load_port_forwarding', args);
}

export function backupsPortForwarding(args: {output: string}): Promise<boolean> {
  return ipcInvoke<boolean>('backups_port_forwarding', args);
}

export function backupsPortForwardingDefaultPath(): Promise<string | null> {
  return ipcInvoke<string | null>('backups_port_forwarding_default_path');
}

// ── input method ──────────────────────────────────────────

export function getInputMethods(): Promise<InputMethodItem[]> {
  return ipcInvoke<InputMethodItem[]>('get_input_methods');
}

export function getAvailableInputMethods(): Promise<InputMethodItem[]> {
  return ipcInvoke<InputMethodItem[]>('get_available_input_methods');
}

export function reorderInputMethods(args: {ids: string[]}): Promise<void> {
  return ipcInvoke<void>('reorder_input_methods', args);
}

export function addInputMethod(args: {id: string}): Promise<void> {
  return ipcInvoke<void>('add_input_method', args);
}

export function removeInputMethod(args: {id: string; tip?: string | null}): Promise<void> {
  return ipcInvoke<void>('remove_input_method', args);
}

export function addUsKeyboard(): Promise<void> {
  return ipcInvoke<void>('add_us_keyboard');
}

export function openInputMethodSettings(args: {id: string; name: string}): Promise<void> {
  return ipcInvoke<void>('open_input_method_settings', args);
}

export function disableChsSimplifiedTraditionalHotkey(): Promise<void> {
  return ipcInvoke<void>('disable_chs_simplified_traditional_hotkey');
}

export function getWubiLexiconInfo(): Promise<WubiLexiconInfo> {
  return ipcInvoke<WubiLexiconInfo>('get_wubi_lexicon_info');
}

export function importWubiSystemLexicon(args: {filePath: string}): Promise<void> {
  return ipcInvoke<void>('import_wubi_system_lexicon', args);
}

export function importWubiUserPhrases(args: {filePath: string}): Promise<void> {
  return ipcInvoke<void>('import_wubi_user_phrases', args);
}

export function exportWubiUserPhrases(args: {filePath: string}): Promise<void> {
  return ipcInvoke<void>('export_wubi_user_phrases', args);
}

export function restoreWubiSystemLexicon(args: {backupId?: string | null}): Promise<void> {
  return ipcInvoke<void>('restore_wubi_system_lexicon', args);
}

export function openMsSettingsPage(args: {uri: string}): Promise<void> {
  return ipcInvoke<void>('open_ms_settings_page', args);
}

// ── process: apex / steam / ea ────────────────────────────

export function apexIsRunning(): Promise<boolean> {
  return ipcInvoke<boolean>('apex_is_running');
}

export function startApexEa(eaUserId: string): Promise<void> {
  return ipcInvoke<void>('start_apex_ea', {eaUserId});
}


export function thoroughlyKillApex(): Promise<number> {
  return ipcInvoke<number>('thoroughly_kill_apex');
}

export function steamIsRunningByTasklist(): Promise<boolean> {
  return ipcInvoke<boolean>('steam_is_running_by_tasklist');
}

export function thoroughlyKillSteam(): Promise<number> {
  return ipcInvoke<number>('thoroughly_kill_steam');
}

export function eaDesktopIsRunningByTasklist(): Promise<boolean> {
  return ipcInvoke<boolean>('ea_desktop_is_running_by_tasklist');
}

export function thoroughlyKillEaDesktop(): Promise<number> {
  return ipcInvoke<number>('thoroughly_kill_ea_desktop');
}

// ── common folders / explorer ─────────────────────────────

export function getAllCommonFolders(): Promise<Record<string, boolean>> {
  return ipcInvoke<Record<string, boolean>>('get_all_common_folders');
}

export function hideCommonFolders(args: {key: string}): Promise<boolean> {
  return ipcInvoke<boolean>('hide_common_folders', args);
}

export function showCommonFolders(args: {key: string}): Promise<boolean> {
  return ipcInvoke<boolean>('show_common_folders', args);
}

export function explorerFolder(): Promise<string> {
  return ipcInvoke<string>('explorer_folder');
}

export function explorerRegistryPath(): Promise<string> {
  return ipcInvoke<string>('explorer_registry_path');
}

export function checkBackupsExplorerRegistry(): Promise<boolean> {
  return ipcInvoke<boolean>('check_backups_explorer_registry');
}

export function backupsExplorerRegistry(): Promise<boolean> {
  return ipcInvoke<boolean>('backups_explorer_registry');
}

export function openFolderDetached(args: {path: string}): Promise<void> {
  return ipcInvoke<void>('open_folder_detached', args);
}

// ── PUBG ──────────────────────────────────────────────────

export function getPubgLaunchOption(args: {id: number}): Promise<string> {
  return ipcInvoke<string>('get_pubg_launch_option', args);
}

export function setPubgLaunchOption(args: {
  id: number;
  launchOption: string;
}): Promise<void> {
  return ipcInvoke<void>('set_pubg_launch_option', args);
}

export function checkPubgSkipIntroMoviesDisabled(): Promise<boolean> {
  return ipcInvoke<boolean>('check_pubg_skip_intro_movies_disabled');
}

export function setPubgSkipIntroMoviesDisabled(args: {
  disabled: boolean;
}): Promise<void> {
  return ipcInvoke<void>('set_pubg_skip_intro_movies_disabled', args);
}

export function systemTotalMemoryMb(): Promise<number> {
  return ipcInvoke<number>('system_total_memory_mb');
}

export function getPubgLogsFolderPath(): Promise<string> {
  return ipcInvoke<string>('get_pubg_logs_folder_path');
}

// ── Steam / EA users ──────────────────────────────────────

export function getSteamUsers(): Promise<SteamUser[]> {
  return ipcInvoke<SteamUser[]>('get_steam_users');
}

export function getEaDesktopUsers(): Promise<EaDesktopUser[]> {
  return ipcInvoke<EaDesktopUser[]>('get_ea_desktop_users');
}

// ── Apex ──────────────────────────────────────────────────

export function getApexLaunchOption(args: {id: number}): Promise<string> {
  return ipcInvoke<string>('get_apex_launch_option', args);
}

export function getApexLaunchOptionEa(args: {eaUserId: string}): Promise<string> {
  return ipcInvoke<string>('get_apex_launch_option_ea', args);
}

export function setApexLaunchOption(args: {
  id: number;
  launchOption: string;
} & ApexConfigMutationMeta): Promise<void> {
  return ipcInvoke<void>('set_apex_launch_option', {...args});
}

export function setApexLaunchOptionEa(args: {
  eaUserId: string;
  launchOption: string;
} & ApexConfigMutationMeta): Promise<void> {
  return ipcInvoke<void>('set_apex_launch_option_ea', {...args});
}

export function getApexVideoConfig(): Promise<Record<string, string>> {
  return ipcInvoke<Record<string, string>>('get_apex_video_config');
}

export function getApexConfigFile(args: {kind: string}): Promise<Record<string, string>> {
  return ipcInvoke<Record<string, string>>('get_apex_config_file', args);
}

export function getApexGameSettings(): Promise<ApexGameSettingsReport> {
  return ipcInvoke<ApexGameSettingsReport>('get_apex_game_settings');
}

export function applyApexGameSettings(
  request: ApexGameSettingsApplyRequest,
): Promise<ApexGameSettingsReport> {
  return ipcInvoke<ApexGameSettingsReport>('apply_apex_game_settings', {request});
}

export function restoreApexGameSettings(
  request: ApexGameSettingsRestoreRequest,
): Promise<ApexGameSettingsReport> {
  return ipcInvoke<ApexGameSettingsReport>('restore_apex_game_settings', {request});
}

export function setApexVideoConfig(args: {
  updates: Record<string, string>;
} & ApexConfigMutationMeta): Promise<void> {
  return ipcInvoke<void>('set_apex_video_config', {...args});
}

export function getApexVideoconfigReadonly(): Promise<boolean> {
  return ipcInvoke<boolean>('get_apex_videoconfig_readonly');
}

export function prepareApexVideoConfigRegeneration(): Promise<void> {
  return ipcInvoke<void>('prepare_apex_video_config_regeneration');
}

export function setApexVideoconfigReadonly(args: {locked: boolean}): Promise<void> {
  return ipcInvoke<void>('set_apex_videoconfig_readonly', args);
}

export function getApexVideoconfigFolderPath(): Promise<string> {
  return ipcInvoke<string>('get_apex_videoconfig_folder_path');
}

export function listApexConfigHistory(): Promise<ApexConfigHistoryEntry[]> {
  return ipcInvoke<ApexConfigHistoryEntry[]>('list_apex_config_history');
}

export function createApexConfigSnapshot(args: {
  request: ApexHistorySnapshotRequest;
}): Promise<ApexConfigHistoryEntry> {
  return ipcInvoke<ApexConfigHistoryEntry>('create_apex_config_snapshot', args);
}

export function renameApexConfigHistory(args: {
  request: {entryId: string; alias: string | null};
}): Promise<ApexConfigHistoryEntry> {
  return ipcInvoke<ApexConfigHistoryEntry>('rename_apex_config_history', args);
}

export function mutateApexConfig(args: {
  request: ApexConfigMutationRequest;
}): Promise<ApexConfigMutationResult> {
  return ipcInvoke<ApexConfigMutationResult>('mutate_apex_config', args);
}

export function restoreApexConfigHistory(args: {
  request: {entryId: string; launcher: ApexLauncherRef | null};
}): Promise<ApexHistoryRestoreResult> {
  return ipcInvoke<ApexHistoryRestoreResult>('restore_apex_config_history', args);
}

export function resetApexToGameDefaults(args: {
  launcher: ApexLauncherRef;
}): Promise<ApexResetResult> {
  return ipcInvoke<ApexResetResult>('reset_apex_to_game_defaults', args);
}

export function getApexSnapshotDefaults(args: {launcher: ApexLauncherRef}): Promise<{
  videoConfig: Record<string, string>;
  settings: Record<string, string>;
  profile: Record<string, string>;
  bindings: import('@/types/apex_game_settings.ts').ApexBindingSnapshot[];
}> {
  return ipcInvoke('get_apex_snapshot_defaults', args);
}

export function getPrimaryDisplayInfo(): Promise<PrimaryDisplayInfo> {
  return ipcInvoke<PrimaryDisplayInfo>('get_primary_display_info');
}

export function readUtf8File(args: {path: string}): Promise<string> {
  return ipcInvoke<string>('read_utf8_file', args);
}

export function writeUtf8File(args: {path: string; content: string}): Promise<void> {
  return ipcInvoke<void>('write_utf8_file', args);
}

export function checkApexMilesLanguage(args: {
  language: string;
  platform: string;
  eaUserId?: string | null;
}): Promise<boolean> {
  return ipcInvoke<boolean>('check_apex_miles_language', args);
}

export function applyApexMilesLanguage(args: {
  depot: string | number;
  platform: string;
  eaUserId?: string | null;
}): Promise<void> {
  return ipcInvoke<void>('apply_apex_miles_language', args);
}

export function openApexAudioFolderPath(args: {
  platform: string;
  eaUserId?: string | null;
}): Promise<void> {
  return ipcInvoke<void>('open_apex_audio_folder_path', args);
}

export function openApexDepotDownloadFolderPath(args: {
  depot: string | number;
  platform: string;
  eaUserId?: string | null;
}): Promise<void> {
  return ipcInvoke<void>('open_apex_depot_download_folder_path', args);
}

/** Steam 一键下载语音包进度（apex-miles-download-progress 事件负载）。 */
export interface ApexMilesDownloadProgress {
  /** checking | restartingSteam | waitingSteam | downloading | applying | done | error | cancelled */
  phase: string;
  depot: number;
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
  progressKnown?: boolean;
  downloadedChunks?: number;
  totalChunks?: number;
  sourcePlatform?: 'steam' | 'ea' | '';
  /** 错误/信息码（i18n key） */
  message: string;
  /** 探测到的 Steam CEF 版本（诊断用） */
  cefBrowser: string;
}

export const APEX_MILES_DOWNLOAD_EVENT = 'apex-miles-download-progress';

export interface DownloadJob {
  id: number;
  platform: 'steam' | 'ea';
  language: string;
  eaUserId?: string | null;
  depot: number;
  status: string;
  progress: ApexMilesDownloadProgress;
  createdAt: string;
  updatedAt: string;
  requested: string | null;
}
export interface DownloadSnapshot {revision: number; jobs: DownloadJob[]}
export const DOWNLOAD_MANAGER_EVENT = 'download-manager-changed';
export function getInstalledGameVersion(args: {game: 'apex' | 'pubg'; platform: 'steam' | 'ea'; eaUserId: string | null}) {
  return ipcInvoke<import('@/utils/game/version_support.ts').InstalledGameVersion>('get_installed_game_version', args);
}
export function getDownloadQueue(): Promise<DownloadSnapshot> {
  return ipcInvoke<DownloadSnapshot>('get_download_queue');
}
export function enqueueApexDownload(args: {platform: 'steam' | 'ea'; language: string; eaUserId?: string | null}): Promise<number> {
  return ipcInvoke<number>('enqueue_apex_download', args);
}
export function controlDownload(args: {id: number; action: 'pause' | 'resume' | 'retry' | 'cancel'}): Promise<void> {
  return ipcInvoke<void>('control_download', args);
}
export function clearFinishedDownloads(): Promise<void> {
  return ipcInvoke<void>('clear_finished_downloads');
}

export function startApexLanguageDownload(args: {depot: number}): Promise<void> {
  return ipcInvoke<void>('start_apex_language_download', args);
}

export function cancelApexLanguageDownload(args: {stopSteam: boolean}): Promise<void> {
  return ipcInvoke<void>('cancel_apex_language_download', args);
}

export function getApexLanguageDownloadState(): Promise<ApexMilesDownloadProgress | null> {
  return ipcInvoke<ApexMilesDownloadProgress | null>('get_apex_language_download_state');
}

/** EA destination: prefer Steam transport; otherwise use the EA language workflow. */
export function startApexLanguageDownloadEa(args: {language: string; eaUserId: string}): Promise<void> {
  return ipcInvoke<void>('start_apex_language_download_ea', args);
}

export function cancelApexLanguageDownloadEa(args: {stopEa: boolean}): Promise<void> {
  return ipcInvoke<void>('cancel_apex_language_download_ea', args);
}

export function getApexLanguageDownloadStateEa(): Promise<ApexMilesDownloadProgress | null> {
  return ipcInvoke<ApexMilesDownloadProgress | null>('get_apex_language_download_state_ea');
}

// ── explorer / context menu ───────────────────────────────

export function listContextMenuItems(): Promise<ContextMenuItem[]> {
  return ipcInvoke<ContextMenuItem[]>('list_context_menu_items');
}

export function setContextMenuItemEnabled(args: {
  id: string;
  enabled: boolean;
}): Promise<ContextMenuItem> {
  return ipcInvoke<ContextMenuItem>('set_context_menu_item_enabled', args);
}

export function listCustomBackgroundFolders(): Promise<CustomBackgroundFolder[]> {
  return ipcInvoke<CustomBackgroundFolder[]>('list_custom_background_folders');
}

export function addCustomBackgroundFolder(args: {
  name: string;
  path: string;
}): Promise<void> {
  return ipcInvoke<void>('add_custom_background_folder', args);
}

export function setCustomBackgroundFolderEnabled(args: {
  id: string;
  enabled: boolean;
}): Promise<void> {
  return ipcInvoke<void>('set_custom_background_folder_enabled', args);
}

export function removeCustomBackgroundFolder(args: {id: string}): Promise<void> {
  return ipcInvoke<void>('remove_custom_background_folder', args);
}

export function modifyWindowsUpdateTime(args: {days: number}): Promise<void> {
  return ipcInvoke<void>('modify_windows_update_time', args);
}

// ── app / logs / misc ─────────────────────────────────────

export function getAppInfo(): Promise<AppInfo> {
  return ipcInvoke<AppInfo>('get_app_info');
}

/** 是否由开机自启拉起（带 `--autostart` 参数） */
export function isLaunchedFromAutostart(): Promise<boolean> {
  return ipcInvoke<boolean>('is_launched_from_autostart');
}

export function getLogFolderPath(): Promise<string> {
  return ipcInvoke<string>('get_log_folder_path');
}

export function getLogsForFeedback(): Promise<{backend: string; frontend: string}> {
  return ipcInvoke<{backend: string; frontend: string}>('get_logs_for_feedback');
}

export function getSystemInfo(): Promise<[string, string][]> {
  return ipcInvoke<[string, string][]>('system_info');
}

export function repairWindowsIconCache(): Promise<void> {
  return ipcInvoke<void>('repair_windows_icon_cache');
}

export function writeFrontendLog(args: {
  level: string;
  message: string;
}): Promise<void> {
  return ipcInvoke<void>('write_frontend_log', args);
}

/** How the calling window gets rounded corners: `css` means the page rounds itself. */
export type WindowCornerMode = 'none' | 'native' | 'css';

/** Round the calling frameless window (DWM on Windows 11, CSS on Windows 10). */
export function applyWindowRoundedCorners(): Promise<WindowCornerMode> {
  return ipcInvoke<WindowCornerMode>('window_apply_rounded_corners');
}

export function openDevtools(): Promise<void> {
  return ipcInvoke<void>('open_devtools');
}

export function setCloseToTray(args: {enabled: boolean}): Promise<void> {
  return ipcInvoke<void>('tray_set_close_to_tray', args);
}

/** 主窗口可见时隐藏托盘，隐藏时显示托盘 */
export function syncTrayWithMainWindow(): Promise<void> {
  return ipcInvoke<void>('sync_tray_with_main_window');
}

export function setTrayLocale(locale: string): Promise<void> {
  return ipcInvoke<void>('set_tray_locale', {locale});
}

export function setTrayBetaFeatures(enabled: boolean): Promise<void> {
  return ipcInvoke<void>('set_tray_beta_features', {enabled});
}

// ── online account (account.0w0.online) ──────────────────

/** 打开应用内登录窗口，完成后返回账号；关闭窗口时以 online_auth.cancelled 失败。 */
export function onlineAuthLogin(): Promise<OnlineAccount> {
  return ipcInvoke<OnlineAccount>('online_auth_login');
}

export function onlineAuthCancelLogin(): Promise<void> {
  return ipcInvoke<void>('online_auth_cancel_login');
}

export function onlineAuthGetAccount(): Promise<OnlineAccount | null> {
  return ipcInvoke<OnlineAccount | null>('online_auth_get_account');
}

/** 当前账号头像的 data URL；无头像或下载失败返回 null。 */
export function onlineAuthGetAvatar(): Promise<string | null> {
  return ipcInvoke<string | null>('online_auth_get_avatar');
}

export function onlineAuthLogout(): Promise<void> {
  return ipcInvoke<void>('online_auth_logout');
}

export function onlinePresetsList(query: OnlinePresetListQuery): Promise<OnlinePresetListItem[]> {
  return ipcInvoke<OnlinePresetListItem[]>('online_presets_list', {query});
}

export function onlinePresetDetail(id: string): Promise<OnlinePresetDetail> {
  return ipcInvoke<OnlinePresetDetail>('online_preset_detail', {id});
}

/** Takes the preset id of a pending `mxtools://preset/{id}` link, if any. */
export function onlinePresetTakePendingLink(): Promise<string | null> {
  return ipcInvoke<string | null>('online_preset_take_pending_link');
}

export function onlinePresetUse(id: string): Promise<OnlinePresetUseResult> {
  return ipcInvoke<OnlinePresetUseResult>('online_preset_use', {id});
}

export function onlinePresetPublish(args: {
  title: string;
  description?: string;
  payload: unknown;
}): Promise<OnlinePresetListItem> {
  return ipcInvoke<OnlinePresetListItem>('online_preset_publish', args);
}

export function onlinePresetComments(id: string, cursor?: string): Promise<OnlinePresetComment[]> {
  return ipcInvoke<OnlinePresetComment[]>('online_preset_comments', {id, cursor});
}

export function onlinePresetCommentReplies(args: {
  id: string;
  parentId: string;
  cursor?: string;
}): Promise<OnlinePresetReplyPage> {
  return ipcInvoke<OnlinePresetReplyPage>('online_preset_comment_replies', args);
}

export function onlinePresetLike(args: {
  target: 'preset' | 'comment';
  id: string;
  liked: boolean;
}): Promise<OnlinePresetLikeResult> {
  return ipcInvoke<OnlinePresetLikeResult>('online_preset_like', args);
}

/** 当前账号发布的预设（含已下架）。 */
export function onlineMyPresets(query?: OnlinePresetListQuery): Promise<OnlinePresetListItem[]> {
  return ipcInvoke<OnlinePresetListItem[]>('online_my_presets', {query});
}

export function onlinePresetUpdateInfo(args: {
  id: string;
  title: string;
  description?: string;
}): Promise<OnlinePresetDetail> {
  return ipcInvoke<OnlinePresetDetail>('online_preset_update_info', args);
}

export function onlinePresetRemove(id: string): Promise<{id: string; status: 'REMOVED'}> {
  return ipcInvoke<{id: string; status: 'REMOVED'}>('online_preset_remove', {id});
}

export function onlinePresetRestore(id: string): Promise<OnlinePresetDetail> {
  return ipcInvoke<OnlinePresetDetail>('online_preset_restore', {id});
}

/** 用新的配置快照发布新版本；保留链接、点赞、使用数与评论。 */
export function onlinePresetRevise(args: {
  id: string;
  payload: unknown;
  note?: string;
}): Promise<OnlinePresetDetail> {
  return ipcInvoke<OnlinePresetDetail>('online_preset_revise', args);
}

export function onlinePresetVersions(id: string): Promise<OnlinePresetVersion[]> {
  return ipcInvoke<OnlinePresetVersion[]>('online_preset_versions', {id});
}

/** 作者名片（头像已由 Rust 下载为 data URL），带 5 分钟缓存。 */
export function onlinePresetAuthor(author: string): Promise<OnlinePresetAuthorCard> {
  return ipcInvoke<OnlinePresetAuthorCard>('online_preset_author', {author});
}

/** 预设封面 data URL；version 为列表中的 coverVersion。没有封面时为 null。 */
export function onlinePresetCover(id: string, version: string): Promise<string | null> {
  return ipcInvoke<string | null>('online_preset_cover', {id, version});
}

/** 作者设置（640×360 data URL）或移除（null）封面，返回更新后的详情。 */
export function onlinePresetSetCover(id: string, image: string | null): Promise<OnlinePresetDetail> {
  return ipcInvoke<OnlinePresetDetail>('online_preset_set_cover', {id, image});
}

export function onlinePresetProfile(): Promise<OnlinePresetProfile | null> {
  return ipcInvoke<OnlinePresetProfile | null>('online_preset_profile');
}

export function onlinePresetSetReplyMail(enabled: boolean): Promise<OnlinePresetProfile> {
  return ipcInvoke<OnlinePresetProfile>('online_preset_set_reply_mail', {enabled});
}

export function onlinePresetCommentCreate(args: {
  id: string;
  body: string;
  parentId?: string;
}): Promise<unknown> {
  return ipcInvoke<unknown>('online_preset_comment_create', args);
}

export function onlinePresetReport(args: {
  id: string;
  reason: string;
  detail?: string;
}): Promise<unknown> {
  return ipcInvoke<unknown>('online_preset_report', args);
}
