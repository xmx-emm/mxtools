# MxTools Project Context

## Preset service migration (2026-11-16)

- Online preset HTTP calls now use https://mxtools.0w0.online/api/v1 through
  online::preset_api_base. A separate debug-only MXTOOLS_PRESET_API_BASE permits
  loopback targets. Sign-in uses the 0w0 account center (Logto OIDC issuer
  https://account.0w0.online/oidc; MXTOOLS_ACCOUNT_ISSUER loopback override in
  debug builds). See the Online account entry below.
- Snapshot v1/v2, list, use, publication, comment/reply and report response
  contracts are retained. mxtools-web verifies the Logto JWT access token
  locally against the issuer JWKS (audience https://mxtools.0w0.online/api)
  and uses the token `sub` as the author id; moderators come only from the
  server's MXTOOLS_ADMIN_SUBS. Presets had no production data, so no identity
  migration from the old Apex accounts was performed.
- Reply previews retain the children array and optional childrenHasMore /
  childrenNextCursor fields. When truncated, the desktop panel pages the rest
  in-app via `online_preset_comment_replies`. The legacy website link helper
  (`openOnlinePresetComments`) remains tested but unused by the UI; the opener
  capability still grants only https://mxtools.0w0.online/presets/*.
- Deploy and validate mxtools-web (persistent state volume, account reachability,
  ENABLE_PUBLIC_WRITES=true) before releasing this client. Older clients still
  request preset endpoints on Apex and need a coordinated transition. No deployment, release,
  credential changes or production data migration were performed by this task.
- Verification: cargo test online::tests --lib passed 5 tests and compiled the
  updated native client. Destination tests verify the compatible JSON contract.
  npm run tauri -- build --no-bundle also passed the frontend typecheck, bundle
  budget and optimized native build, producing target/release/mxtools.exe. This
  local 0.1.4 binary reflects the pre-existing version edits; no version bump,
  installer packaging, external publication or repository push was performed.

## Purpose

MxTools is a Windows-focused Tauri + Vue desktop toolbox for local Apex and
PUBG configuration plus Windows maintenance tools. The former APEX Q
OCR/angle workflow and its OCR runtime download were removed. Original project material is
source-available under the custom MxTools Noncommercial License 1.0;
noncommercial mirrors and public modified versions are allowed.

## Architecture

- EA Apex quick launch uses `start_apex_ea` IPC and native Windows COM in
  `game/apex_launch_ea.rs`. A dedicated STA thread locates Explorer's existing
  desktop through `IShellWindows` / `IShellBrowser`, obtains `IDispatch` from
  the background view, and queries `IShellFolderViewDual` / `IShellDispatch2`.
  It invokes installed EALauncher with `origin://launchgame/194908`, show mode 7,
  passing UTF-16 paths as separate COM values. Interfaces drop before the
  apartment is uninitialized. No PowerShell child process is used for launch.
  Direct game launch and a standalone Shell object previously reproduced EA
  CreateProcess access-denied errors; retain Explorer as the launch broker.
  The native desktop lookup passed a read-only interactive Windows test, and
  the user confirmed EA start/exit without a new alert. Steam uses its existing URI.

- Frontend: Vue 3, TypeScript, Pinia, Vuetify, Vite. Desktop backend: Tauri 2
  and Rust under `src-tauri/`. Browser preview (non-Tauri Vite) mounts Vue with
  native window/system-info IPC skipped; desktop behavior is unchanged.
- Dependency pins (2026-11-28): Tauri 2.12 / JS plugins 2.12-compatible. The
  Tauri 2.12 runtime uses `windows` 0.62, so `src-tauri` also uses `windows`
  0.62 and `sysinfo` 0.38 to keep a single `windows-core` build; `sysinfo`
  0.40+ needs a migration because `System::new()` returns `Result`. Every
  game-optimizer child process (PowerShell, powercfg, ping) must call
  `.with_hidden_window()` (guarded by
  `tests/src/pages/game/game-optimizer-hidden-console.test.ts`).
- IPC wrappers: `src/ipc/commands.ts`; all calls pass through `ipcInvoke`,
  which normalizes native failures as `IpcCommandError`. Native IPC errors:
  `src-tauri/src/ipc_error.rs` defines the serialized `domain.reason` contract
  used by every fallible Tauri command.
- Online account: `src-tauri/src/online/auth.rs` signs into the 0w0 account
  center with OIDC authorization code + PKCE (public Native client, scopes
  `openid offline_access profile email`, `prompt=consent`, resource
  `https://mxtools.0w0.online/api` so the access token is a JWT for the preset
  API). Login stays inside the app: `online_auth_login` opens an incognito
  child WebviewWindow (`account-login-window`, 540x720, frameless with rounded
  corners from `window_corners.rs`: DWM on Windows 11; on Windows 10 the shadow
  is turned off (tauri#11321) and, since the page is external, a `SetWindowRgn`
  rounded region follows resize. App windows (main in `tauri.conf.json`,
  frameless `openWebWindow` windows) are `transparent`; `initWindowCorners`
  (`src/utils/window_corners.ts`) asks `window_apply_rounded_corners`, and on
  `css` mode marks `<html data-mx-window-corners>` so `global.css` clips `body`
  to 8px corners, squared while maximized; an injected shadow-DOM bar draws the title and a close button
  that navigates to the intercepted `http://127.0.0.1/mxtools/cancel`; new windows denied) and
  intercepts navigation to the redirect `http://127.0.0.1/mxtools/callback`
  before it loads; state, nonce, iss and aud are checked, closing the window
  cancels, and the flow times out after 15 min. The public client ID
  defaults to the Logto Native app `4s4ol0nfcvmmr7xeyo6hx`; build-time
  `MXTOOLS_LOGTO_CLIENT_ID` overrides it (empty -> `online_auth.not_configured`).
  The Logto app must allow the `profile` and `email` user scopes, otherwise the
  callback returns `invalid_scope` and login fails.
  HTTP runs in Rust reqwest; tokens never enter the WebView. Access tokens are
  reused only while at least 60 s from expiry; refreshes are serialized by one
  process-wide lock and must keep the same `sub`. Logout revokes the refresh
  token. The account (id/email/name/avatar) comes from the id_token and is
  cached with the tokens; old device-login credentials fail to parse and are
  treated as signed out.
  The settings account row shows the account avatar (or a "登录" entry when
  signed out). `online/avatar.rs` downloads only the `avatarUrl` (id_token
  `picture`) (http(s), PNG/JPEG/WebP/GIF/AVIF, ≤512 KiB, no SVG) and returns a data
  URL through `online_auth_get_avatar`, so `img-src` stays unchanged.
  Tokens live only in the Windows Credential Manager (`MxTools/OnlineAccount`).
  Client-verifiable handling and explicitly unknown server retention/deletion
  behavior are documented in `docs/ONLINE_ACCOUNT_DATA_HANDLING.md`. Error
  codes use the `online_auth.*` / `online_presets.*` domains.
- Locale resources: mirrored domain modules under
  `src/i18n/locales/{zh-CN,en-US}/`; `src/i18n/i18n.ts` loads and caches only
  the active locale. `tests/src/i18n/locale-key-parity.test.ts` enforces
  locale-key parity. The shared toast filter in `src/toast.ts` translates
  structured `i18n.key: detail` errors on every line of a multiline
  notification.
- Shared desktop UI sizing lives in `src/assets/styles/search.css` and
  `src/assets/styles/global.css`: compact tool controls are 28 px, inline
  numeric inputs in option rows are 24 px (`--app-control-height-input`), dialog
  actions are 32 px, and standard form fields are 40 px. User-facing `mdi-*`
  icons must be imported and registered in `src/icons/mdi-icons.ts` (the SVG
  icon resolver); an unknown name renders without its declared icon.
- Apex, PUBG and the independent Apex quick-preset window share
  `components/game/common/GameTipDialog.vue` and `GameTipCard.vue` for setting
  explanations. Dialogs use a 720 px width bounded by 16 px viewport margins;
  the title and 32 px close action remain fixed while descriptions and media
  scroll together. Platform wrappers only bind their store's close action.
  Do not let individual tips or the general VDialog defaults determine width.
  Tip video frames keep a 16:9 ratio; galleries bound their preview height and
  reserve each image's aspect ratio before lazy loading to keep anchors stable
  (update these ratios when replacing gallery assets). Long action labels wrap.
  Hover tips (Vuetify and native-title replacements)
  share compact typography and a 320 px width limit, except game-version build
  identities, which stay on one line; native-title positioning uses untransformed
  layout dimensions and clamps both axes to the viewport.
- All five Toastification notification types share a uniform thin border with
  no side stripe. Their surface, text, and icon colors use the global toast
  tokens, with dark overrides on `html.dark` for body-mounted notifications.
  The subtle bottom progress bar remains the notification dismissal clock.
- External application protocol actions use the opener URL API; the Tauri
  capability allows only the HTTPS origins referenced by product links, the
  exact Steam `rungameid`/`validate`/downloads-settings/console and Crosshair V2
  store URI families, and the two Microsoft Store product URIs used by the app.
- The Rust background runtime is coordinated by
  `src-tauri/src/background_coordinator.rs` and
  `src-tauri/src/background_runtime.rs`. `background-runtime.json` is the
  native source of truth for locale, Beta, shared autostart,
  and Razer state. The native tray stays resident in both interactive
  and `--autostart` modes. Frontend startup refreshes are single-flight, and
  pages that mount during startup await the shared snapshot rather than
  initializing from defaults.
  The tray close-to-tray flag is hydrated from the persisted settings store
  file before the tray is created. Elevated relaunch starts the new process
  with `--elevated-relaunch-after <pid>`; it waits for that parent to exit
  before single-instance initialization.
- Preset share links: `tauri-plugin-deep-link` registers `mxtools://`
  (`plugins.deep-link` in `tauri.conf.json`; unpackaged builds call
  `register_all()` at startup, MSIX declares a `windows.protocol` extension in
  `scripts/msix-manifest.mjs`). Single-instance's `deep-link` feature forwards
  second-instance links. `src-tauri/src/preset_link.rs` accepts only
  `mxtools://preset/{cuid}`, stashes the id, shows the main window, and emits
  `online-preset-link`; `useOnlinePresetLinks` (HomeView) takes the pending id
  and opens the import preview via anonymous `online_preset_detail` (no usage
  increment). The dialog's Share button copies the public
  `https://mxtools.0w0.online/presets/{id}` link (the web detail page offers
  "在 MxTools 中打开"), and pasting such a link into the dialog search opens it.
- Authorized preset calls (publish/comment/report) retry once after a 401 with a
  force-refreshed token; a second 401 or failed refresh returns
  `online_auth.session_expired`, which the dialog turns into a relogin prompt.
- Installed game discovery: `src-tauri/src/game_scan.rs` runs a user-triggered,
  bounded local scan of Steam/Epic/Xbox manifests and EA/Ubisoft/Battle.net
  registry or local manifests without disk-wide traversal, networking, or
  a resident watcher. User-edited profiles are preserved when a later scan
  refreshes results.
  Uncatalogued games without a declared EXE use a bounded installation-only
  search (depth 4, 64 directories, 512 entries each, 32 EXEs), excluding
  installer/crash/redistributable helpers and directory reparse points.
  Razer scan reports, Other Games expansion and search live in the persisted
  `razer-game-scan` Pinia store. Adding a scanned game never opens a file picker;
  unresolved games are added disabled with an explicit Add executable action.
  The store is hydrated by an explicit startup load rather than constructing
  auto-started stores ahead of Pinia hydration; it persists its latest
  cross-window state with debounced native synchronization and disk saves.
  Game icons retry a bounded set of manifest executable paths, including
  mixed-slash Steam paths, before showing the generic fallback.
  Merging and deduplicating scan candidates backfills a missing
  `install_location` from a later duplicate without replacing a known one.
- Accent palettes and their accessible Vuetify color derivation live in
  `src/themes.ts`. APEX red is the default for new or reset preferences.
- `settings.performanceMode` is a persisted, default-off preference that
  disables visible CSS animations/transitions and bypasses theme View
  Transitions. The global reduced-motion rule excludes Vue Toastification's
  progress bar because its `animationend` event is the notification timeout
  clock.
- Apex page coordination lives in `src/pages/game/ApexPage.vue` and
  `src/stores/game/apex/`. All Apex/PUBG apply flows share one running-process
  dialog and one close-then-apply coordinator. Launcher reads use one
  quote-aware token classifier for both managed selections and the custom
  remainder: only complete supported command/value sequences are claimed, while
  `+exec` and its next argument are protected from catalog matching.
  Simplified-reticle selection uses the classifier's recognized state for both
  quoted Steam and unquoted EA reticle forms. The current real-device experiment
  emits hyphen-separated RGB; on 2026-10-01 the user confirmed the current Steam
  client produces a usable transparent reticle. The prior space-separated form
  remains readable, while EA effect compatibility is still unverified.
  Reopen
  tests cover every quick-preset optimization individually and all together
  on both launchers, including two fresh-store launch serialization round trips.
  The FPS/performance-display launch option and quick-preset `show_fps` now
  resolve one catalog identifier and emit `+net_netGraph2 1`, matching the
  in-game Performance Display preference. Old `cl_showfps` commands remain custom, not automatically
  migrated. Removing the launch override does not reset the archived profile
  preference. Miles channel 4 is invalid in the current help and remains custom;
  managed choices are 2/6/8. See `docs/GAME_LAUNCH_COMPATIBILITY.md`.
  Platform differences and required regression coverage are listed explicitly
  in `docs/APEX_CONFIG_ALIGNMENT.md`: launcher files/accounts and process checks
  differ; FOV and reticle quoting differ. Both reticle delimiters remain
  readable, so catalog literals cannot alone identify EA readback selections.
- Apex letterbox launch options manage only min/goal. The minimum is clamped
  to 1-2; omitted values use the game defaults 1.59/1.6, while quick presets
  use a minimum of 1. Retired threshold tokens remain in custom launch input.
- Apex/PUBG action footers share `GameVersionStatus.vue`, backed by the
  read-only `get_installed_game_version` IPC. Steam manifests identify the
  installation and build; Apex also reads gameversion.txt/build.txt and selects
  EA's installation from the active account when applicable. PUBG displays the
  installed Steam Build ID, not a guessed marketing patch number. Exact verified
  build identities live in `src/utils/game/version_support.ts`; unknown and
  unverified builds remain distinct. No PUBG build is marked verified yet.
  Historical Apex build reviews are documentation only, not a maintained
  compatibility whitelist or a way to select defaults.
  The September 26 launch-only review covers Steam Build 25358568 / exact
  `R5pc_r5-301_J28_CL11570498_FSv30_1_2026_09_16_17_18` (file version
  `v3.0.1.28`). Launch footers pass an explicit scope: J28 says statically
  reviewed. PUBG Build 25449918 is historical; the October 8 read-only
  recheck of installed Build 25744443 keeps the partial/effects-unverified label.
  Reset maintains current defaults only, shared by Steam and EA, with no build
  whitelist, fingerprint gate or historical parameter branches. Current templates
  have 108 bindings and omit retired preferences. Eight previously implicit
  editable defaults are explicit for immediate readback. The ordinary product
  tests cover all 133 controls/134 storage keys and 23 video groups through the
  native validator; `test:apex-video-native` exercises the complete live catalog.
  `ApexDefaultConfigs.settings` carries the generated text through snapshot,
  write, readback and repeat-reset checks. Parameter changes are recorded in
  `docs/APEX_SETTINGS_COMPATIBILITY.md`. External analysis materials and detailed
  reports belong to their own project; product code/tests must not depend on them.
  No PUBG build is marked fully verified.
  Version reads refresh on target changes and window focus, with stale responses
  ignored. This is an advisory indicator, not an application-blocking gate.
- The September 30 Apex audit covers installed Steam J44 / Build 25522636 /
  `v3.0.2.44`, exact `R5pc_r5-301_J44_CL11595978_FSv30_1_2026_09_23_12_37`.
  All 134 editable-setting storage keys and 183 direct defaults retain their
  reviewed registrations; 108 bindings, 285 UI resources and the 42-field video
  format retain the reviewed definitions. No confirmed new user setting was added.
  Reticle registration is unchanged. Steam transparent-reticle behavior was
  confirmed by the user on 2026-10-01 with the current hyphenated launch value;
  file round trips are not rendering verification for EA or other settings.
  The J44 equal-RGB callback still yields RGB zero for the legacy oversized value
  in an independent SSE arithmetic probe under default rounding/masked exceptions;
  this is not an alpha/transparency test or proof that launch arguments arrived.
  The traced HSV/helper/palette path does not establish a newly added clamp;
  an old native callback body and final rendering comparison remain unavailable.
  Steam now starts through EA Javelin's GameServiceLauncher; startup repair
  detects Javelin versus EAC per install (see the startup-repair entry below).
  The exact Steam J44 build is listed as
  launch-statically-reviewed only; configuration pages remain unverified and the
  local EA build is still J57. See `docs/GAME_LAUNCH_COMPATIBILITY.md` and
  `docs/APEX_SETTINGS_COMPATIBILITY.md`; detailed evidence stays in the Apex project.
- On November 4, 2026 the local Steam installation is Build 26174491 /
  v3.0.4.24, exact R5pc_r5-310_J24_CL11700487_FSv31_0_2026_10_23_17_04 on the
  FSv31_0 branch. The read-only J24 audit recovered 3772 ConVar registrations
  (net +13 vs J65); all 183 product template defaults, 133 controls / 134
  storage keys, 427 boundary samples, 108 bindings, 18 declared launch
  parameters, and the identical 42-key videoconfig serialization are unchanged.
  Registration deltas are engine-internal or development-only; no user-visible
  parameter changed. Product data and the verified-build list remain unchanged.

- On November 30, 2026 the local Steam installation is v3.0.2.40, exact
  R5pc_r5-310_J40_CL11775409_FSv31_0_2026_11_18_15_07 (FSv31_0). The J40 audit
  recovered 3776 ConVar registrations (+4, 0 removed, 5 field changes vs J24:
  development-only flag changes and `net_protocol_increment` 71 -> 73); none
  touches a product storage key, template default, binding, launch parameter or
  video field. The full `test:apex-video-native` gate passed 47/47 and J40 is
  registered in `verifiedGameBuilds`; snapshot in `docs/APEX_J40_PARAMETERS.md`.

- PUBG launch parsing in `src/stores/game/pubg/parse.ts` uses complete token
  boundaries and protects the argument following `+exec`; graphics aliases
  (`-dx9`, `-sm4`/`-d3d10`/`-dx10`, `-d3d11`/`-dx11`, and
  `-d3d12`/`-dx12`) are normalized to one mode. Tokens outside the catalog are
  retained in `custom_launch_options` when the launch string is rebuilt, so an
  Apply cycle does not silently discard unrecognized Steam or game flags.
  Graphics aliases serialize to one canonical token. Conflicting backends and
  window modes stay custom because game precedence is unverified. Windowed
  writes `-windowed`; legacy `-window` and `-force-feature-level-11-0` stay
  custom. Resolution pairs and mouse groups are claimed only when complete.
  Movie-folder handling never consumes existing `-nosplash`/intro flags.
- The shared CEF transport probes both IPv4 and IPv6 loopback without proxies
  and pins WebSocket discovery to the responding address. On Windows, NVIDIA
  Broadcast can own IPv4 port 8080 while Steam listens on IPv6 port 8080.
- Switching the Apex launcher account in `ApexLauncherUser.vue` first resolves
  unsaved launch options through the shared confirmation dialog: save and
  switch, discard and switch, or stay. A failed save keeps the current
  account. Saving launch options broadcasts a `launch` config-change event.
- Apex launch writes through `apex_history.rs`: applying launch options
  without an explicit `+miles_language` also clears the archived `miles_language`
  in `profile.cfg`, even when the launch string is unchanged. Steam/EA setters
  and quick presets use the history mutation engine so the profile change is
  backed up and rolled back with other writes; running-game and read-only
  checks apply. Launch parsing respects quoted tokens and protects `+exec`
  arguments. A verified launch-only profile repair can succeed without a full
  settings report if the unrelated `settings.cfg` is unreadable; combined
  game-setting writes still require that report. Downloaded audio files are
  retained. Focused native coverage is
  in `tests/rust/apex_miles_language_reset.rs`.
- Miles one-click downloads use the local Steam/EA CEF clients in
  `src-tauri/src/game/apex_language_download{,_ea}.rs`, share one native
  progress gate whose `apex-miles-download-progress` event is restored by
  `actions_miles.ts`, and only restart a client after its running-game check
  passes. Each run records whether the client was already debuggable, restarted
  or launched; afterwards a Steam session it started is shut down (and a
  previously running Steam is relaunched normally) unless a game is running.
  EA cleanup closes the debug session only after a successful switch, because
  EA may still be installing after failure or cancel. Focused coverage:
  `tests/rust/src-tauri/game/miles{,_ea}_debug_session_cleanup.rs`.
- Download management lives at `/downloads`, above Settings in navigation.
  Clicking the navigation entry first opens an anchored compact queue popover
  without leaving the current page. Its expand icon opens `/downloads`.
  `components/downloads/DownloadJobList.vue` owns task rendering and launcher
  stop confirmations for both surfaces; queue/history tabs and scrollable rows
  live in `DownloadQueuePopover.vue`. Popover visibility is transient local UI
  state, closes on outside click/Escape/navigation, and does not affect workers.
  The navigation icon shows a determinate ring for known active transfer
  progress, an indeterminate ring for other active phases, and distinct queued,
  paused, and failed states even when the sidebar is collapsed.
  `game/download_manager.rs` owns the session-wide serial Steam/EA queue,
  task identity and revisioned event snapshots; the frontend downloads store
  does not persist those transient events. Pause/cancel of an active task
  explicitly confirms exiting its launcher, retains downloaded files and waits
  for worker acknowledgement. Resume resubmits to the launcher for reuse.
  History is session-only, bounded, and is not evidence that files still exist.
  Reopening the Miles dialog discards stale terminal state and forces a file
  check. Both workers check audio availability before reporting completion.
  Steam's console flow polls `download_sources` for completed chunks and tails
  only new `content_log.txt` records for the requested depot's chunk total.
  `steam_download_progress.rs` rejects overlapping transfers, regressing/out-of-range
  counters and unreadable/truncated logs, leaving those cases indeterminate.
  UI percentages explicitly count chunks, not bytes or preallocated file sizes;
  100% still requires correlated completion and successful file application.
  `app_update_status` and the Downloads overview do not track console depot jobs.
  EA uses known byte progress when available and reports language-restore errors.
  EA destination jobs carry their selected `eaUserId`. With Steam installed,
  they prefer the Steam depot transport in `ea_steam_voice.rs`, including chunk
  progress, then stage and copy only the requested voice pair to EA's audio
  directory without changing EA language. `sourcePlatform` identifies transport
  separately from destination; cancellation stops Steam for these EA jobs.
  Steam failures remain explicit rather than silently triggering EA verification.
  Without Steam (or when an interrupted native EA language restore is pending),
  the EA bridge remains the native route; restore state is account-scoped.
  EA audio discovery in the local `windows_tool` dependency validates Respawn's
  machine installation registry (both views) before the account's default download
  folder. A candidate requires an Apex executable and `audio/ship`; the account
  preference alone is not evidence of the installed location.
- Advanced video input ranges are separate from game-menu endpoints. The
  texture budget has distinct runtime and serialized ladders. CSM coverage
  starts at 1; disabling uses csm_enabled, not coverage=0. The 128/256 CSM
  fields remain advanced choices, with a separate 512-minimum atlas calculation.
  Full consumer-side extrema for model extensions remain unverified.
- Apex quick presets run in the independent `/apex-quick-preset` Tauri WebView
  with the shared `VMain + AppTopBar` shell; the `apex-quick-preset-window`
  label must remain in the shared Tauri capability so its event listeners and
  title-bar window APIs can initialize. Controls are grouped by their write
  target: launcher config (including FPS caps), `videoconfig.txt` (including
  graphics presets), `profile.cfg`, and `settings.cfg` settings/bindings. The
  quick-preset settings group can optionally write the existing
  `mouse_sensitivity` field (0.1–20, step 0.01); its input is manually editable,
  supports horizontal drag adjustment in step increments with a hidden pointer.
  In the Windows Tauri runtime, drag start/end use native GetCursorPos and
  SetCursorPos to capture and restore the original desktop position; Pointer
  Lock is only an input helper. Editing selects the field, while an unchecked
  field is left unchanged. Unchecked binding
  rows keep their action labels normal while dimming only the shortcut text;
  resolution/aspect and graphics bodies use a single conditional expand
  transition whose padding stays inside the animated content. All quick-preset
  checkbox wrappers share the section's 14px content baseline; option and
  binding wrappers must not add a second left offset.
  The shared resolution/aspect control explicitly identifies both launcher and
  video files.
  Minimal sprint view shake selects `sprint_view_shake_style=1`; the game reset
  remains Normal (`0`). The right-mouse hold-aim preset matches only `+zoom`
  and replaces `+toggle_zoom` on that input instead of preserving toggle mode.
  Reset keeps the game's original right-mouse `+toggle_zoom` binding, so both
  quick-preset options are unchecked after resetting to game defaults.
  Quick-preset video writes are limited to the fields selected in that session.
  Successful native writes adopt the returned disk state before verification;
  readback or read-only protection failures keep the window open and notify
  other windows of changed scopes without a success notification. Failed
  refreshes cannot reuse cached game settings, and duplicate submissions are
  rejected. Focused workflow tests cover Steam/EA and post-write failures.
  Like the video config page, a quick preset locks `videoconfig.txt` only when
  the final video config matches an `outOfPreset` option
  (`has_out_of_preset_selection`); otherwise it unlocks an existing lock so
  in-game quality, brightness and volume edits persist, and a failed unlock
  fails the apply like a failed lock. Launch options re-force resolution and
  aspect every start. Resolution/aspect readback checks the launcher plus
  `setting.defaultres`/`setting.defaultresheight` only, because in-game saves
  rewrite `setting.last_display_*` to the desktop's physical size.
  Video writes and read-only locking require `setting.configversion >=10`
  within positive signed int32. Versions 7-9 use legacy map-detail/SSAO fields;
  a positive version alone is insufficient.
  This checks field compatibility, not completeness. Reset followed by
  an immediate preset previously created and locked an incomplete video file,
  which passed key-value readback despite the user's EA menu retaining defaults.
  Missing/versionless and legacy-format files remain pending on reopening.
  The explicit `prepare_apex_video_config_regeneration` action backs up and
  removes only an incomplete or legacy-format video file under the history mutex.
  Its UI states that regeneration resets video preferences. It rejects a
  running game or a file already regenerated, and leaves launch options,
  settings and profile alone. This optional game-regeneration action still
  requires launching Apex. Full reset instead initializes all three files
  immediately, so presets can be applied without an intervening game launch.
  Both platforms share this machine-wide rule.
  Native video integration tests run frontend selection through the production
  Rust reader/writer in child processes with isolated USERPROFILE directories;
  they cover all ten video toggles individually and together on Steam/EA with
  two fresh-store reads. Fixtures contain all 42 current serialized fields plus
  an unknown field and verify preservation of every unedited key. A second
  integration suite runs real reset transactions, video/profile/binding writes,
  two fresh-store reads, and another reset; only launcher storage is a fixture.
  Its all-selected case checks platform option recognition; the reopen suite
  separately checks exact reticle/FOV spelling. These tests do not replace
  user-controlled in-game acceptance. Product format and reset requirements are
  in `docs/APEX_VIDEO_CONFIG_FORMAT.md`. Hardware-dependent defaults cannot be
  replaced by a universal mid-quality template.
- Master volume (`setting.sound_volume`, 0-1) lives in `videoconfig.txt` but is
  shown first in the game-settings Audio section (`ApexGameSettings.vue`, range
  from the video-config catalog). It edits the shared `video_config_values`, so
  the video page sees the same staged value. `is_game_settings_modified`
  includes it via `isApexMasterVolumeModified`; settings reloads use
  `is_game_settings_files_modified` so a staged volume does not block them.
  `apply_apex_game_settings` writes changed cfg files first, then only that key
  through `setApexVideoConfig` in the same history transaction, and updates
  `original_video_config` for it on success. `start_game_settings` also starts
  the video config load. Covered by
  `tests/src/stores/game/apex/master_volume.test.ts`.
- When `settings.cfg` is missing, contains no bindings, or contains only the
  three bindings created by the old incomplete bootstrap path, the Rust
  mutation boundary initializes the document from the embedded current-build
  default template (`src-tauri/src/game/apex_defaults.rs`, verified against the
  current game build) before applying binding mutations, so a
  partial or absent file gains the complete default binding set; the
  initialization is recorded in the same history transaction. Mutations that
  were drafted against an empty or legacy three-binding document are rebased
  onto the new template by action/held-command identity. If the template has
  only the opposite aim mode, rebasing creates the requested command explicitly;
  hold and toggle modes remain distinct. With a valid baseline, bindings apply
  in two explicit phases: remove selected target inputs, duplicate physical inputs, and
  duplicate action/context slots, then create the new bindings from an
  existing template or an allowlisted direct command. Mutation order
  therefore contains all deletes before creates.
  Manual binding edits take over an occupied editable input across both slots:
  the previous binding is cleared in the draft and deleted in the same apply
  request. Non-editable bindings remain protected from reassignment.
  The editor warns after taking over an editable input, naming the old/new actions
  and clarifying that the draft still needs Apply to save.
  The first binding-button click starts recording; the next left click on that
  button records MOUSE1 on click, preventing its trailing click from restarting
  capture. Clicking another interactive control exits capture without binding it.
- `src/components/common/AppContextMenu.vue`, mounted once in `App.vue`,
  replaces the WebView's native right-click menu with a single reload entry.
  It skips events a component already handled (`defaultPrevented`) and text
  fields, which keep the native copy/paste menu.
- Apex startup repair is a stable (non-Beta) tool and runs in the independent
  `/repair-apex-launch` WebView; `src-tauri/src/game/apex_launch_repair.rs`
  owns install discovery, log classification, the action allowlist, the repair
  mutex, and one-UAC administrator batching. Configuration reset reuses Apex
  history transactions and verified rollback. The anti-cheat check picks EA
  Javelin when `EAAntiCheat.Installer.exe`, `EAAntiCheat.cfg` or
  `EAAntiCheat.GameServiceLauncher.exe` exist in the install root (Steam),
  otherwise EAC (`EasyAntiCheat/Settings.json`, EA App J57). Javelin checks
  `EAAntiCheatService` plus `%ProgramFiles%\EA\AC\EAAntiCheat.GameService.exe`;
  its `repair_ea_anticheat` admin action reruns the Steam install-script command
  `EAAntiCheat.Installer.exe --noui --install --read-cfg` from the install root.
  EAC logs and the 30005 driver action apply only to EAC installs. Crash records
  count only files from the last 14 days in the real Documents known folder.
  `src/utils/apex-launch-repair-actions.ts` merges same-id batch actions from
  several checks (keeping any recommendation) and formats `*Bytes` params.
  The configuration check warns about read-only VideoConfig/Settings/Profile
  files (in-game changes would be lost) and offers the non-admin batch action
  `clear_config_readonly`. After a scan the window lists issues first, folds
  healthy checks (`isApexLaunchRepairResultHealthy`) behind a "{count} checks
  passed" toggle, and preselects recommended batch actions automatically.
  The window leads with a progress-ring hero that owns the primary action
  (start / cancel / rescan / repair selected) above a thin progress track and a
  three-column check table (title, detail, status). Cancel waits for the
  in-flight check to return because the native lock rejects overlapping
  diagnoses; a cancelled refresh keeps the previous report.
  Layout contract: `tests/src/pages/game/apex-launch-repair-layout.test.ts`.
  Power repairs (`APEX_LAUNCH_REPAIR_POWER_ACTION_IDS` in
  `src/utils/apex-launch-repair-actions.ts`: closing Apex/launchers, Apex PSO and
  assets caches, DirectX/NVIDIA shader caches, DISM → SFC) are maintenance, not
  faults: they are reachable only from a separate "强力修复" hero button that
  opens its own dialog and selection, are never preselected, and an `info`
  check whose batch actions are all power repairs folds into the healthy group.
  A running Apex reports `processes` as `info`. The `launch_options` check reads
  the account launch options; a `+miles_language <lang>` voice pack whose
  `general_<lang>.mstr`/`_patch_1.mstr` is missing, or whose patch is more than
  12 h older than `general_english_patch_1.mstr`, is an `error` because a stale
  voice pack stops Apex from starting after a game update (diagnosis only; no
  automatic launch-option rewrite). The Apex toolbar repair icon beats like a
  heart and stops under `prefers-reduced-motion`.
  Focused native coverage: `tests/rust/src-tauri/game/apex_launch_repair_anti_cheat.rs`.
- The Apex game-setting catalog mirrors the in-game Gameplay, HUD,
  Accessibility, and Privacy groups alongside the aiming, binding, controller,
  and audio groups. Runtime-observed encodings and confirmed numeric ranges are
  recorded in `docs/APEX_GAME_SETTINGS_RUNTIME_MAPPING.md`.
  The catalog supports weapon dialogue as a single 0/1 profile key,
  and accessible-chat navigation as the four values 0/1/2/3 (Off / Hint Text /
  Voice Narration / Text and Voice); the latter is visible under the game's
  English-language condition. Rust must accept all four values, not treat it
  as a boolean. `ps5_force_enable_adth` is a consumed initialization flag,
  separate from the editable vibration and trigger preferences, and is excluded
  from Review later. The other 18 unowned keys remain read-only with localized,
  searchable compatibility notes. Unknown keys and same-name keys in other files
  remain visible. Writes to cl_safearea and hudchat_visibility accept canonical
  0/1; reading or editing another key preserves noncanonical existing values.
  See `docs/APEX_SETTINGS_REVIEW_AUDIT.md` for the product handling rules.
- Apex history and configuration transactions are implemented by
  `src-tauri/src/game/apex_history.rs`, exposed through typed wrappers in
  `src/ipc/commands.ts`, and adopted by `src/stores/game/apex/actions_history.ts`.
  Internal history is separate from the public snapshot format.
- Remote Desktop coordination lives in `src/pages/windows/RemoteDesktopPage.vue`
  and `src/stores/rdp.ts` / `src/stores/windows_user.ts`. Windows repair tools
  live in `src/pages/windows/AppRepairPage.vue` and
  `src-tauri/src/app_repair.rs`; the Store target also detects a loopback
  user proxy (for example a local Clash port) without AppContainer loopback
  exemptions and repairs it with elevated `CheckNetIsolation` commands.
  The Edge sign-in target (`/repair-edge`, fixes WAM errors such as
  0x80190001) checks TokenBroker/wlidsvc, AAD broker and AccountsControl
  registration, loopback exemptions for those two plus
  CloudExperienceHost (hosts the MSA sign-in page), and user TLS 1.2; its deep repair
  clears `%LOCALAPPDATA%\Microsoft\TokenBroker\Cache`.
  Network repair lives in
  `src/pages/windows/NetworkRepairPage.vue` and
  `src-tauri/src/network_repair.rs`.
  App and Apex launch repairs run elevated actions through one UAC prompt in
  `src-tauri/src/elevated_batch.rs`, which records per-action success in a
  temporary status file so one failed action does not hide the others.
  Network repair reads WinHTTP proxy state from the registry
  `WinHttpSettings` blob, and broadcasts environment changes after proxy edits.
  Saved RDP connections live in the Tauri app-data directory as
  `rdp_connections.json` (legacy `%APPDATA%/mxtools` copies are migrated);
  native RDP work runs off the async runtime. Windows-user command errors map
  to `rdp.errors.*`, and the RDP, account, input-method and network-repair
  destructive actions use the shared app confirmation dialog instead of
  `window.confirm`.
- Close-to-tray is synchronized through `tray_set_close_to_tray`
  (`src-tauri/src/tray.rs`) from `src/utils/window_behavior.ts`.
- `settings.betaFeaturesEnabled` is the persisted, default-off feature gate for
  in-development UI. Game Checkup, LAN sharing,
  Remote Desktop, Input Method, and Explorer context-menu management are
  currently behind this gate; gated tools are removed from navigation,
  dashboard, command search, category indexes, shortcuts, tray entries, and
  direct main-window routes as applicable.
- Razer polling is available without Beta, including its native automatic worker.
  The built-in exact USB model preset `1532:00e6` uses the locally saved verified
  125/250/500/1000/2000/4000/8000 Hz ladder; explicit local model verification
  takes precedence. This does not waive device GET/readback and recovery guards.
  Apex discovery includes both `r5apex.exe` and `r5apex_dx12.exe` in every
  installation; scan again to refresh previously incomplete automatic profiles.
  Matching remains by full executable path, so Steam and EA paths are distinct.
  Automatic results use `razer-polling-status-changed` Tauri events to update
  the page without polling. Equal desktop/game rates are explicitly labeled.
  A configured game's rate applies while its process runs, not only while it
  is foreground: the coordinator wakes on foreground/device events and every
  2 s rescans configured executables (sysinfo), acting only when the running
  set changes. Priority is foreground game, then the first running game in
  profile order, then the desktop rate.
  Page configuration saves are serialized; failed saves restore the last
  accepted configuration, and older save or device-probe responses cannot
  overwrite newer events. The probe/event guard lives in
  `src/utils/razer_status_refresh.ts` with deferred-response regression coverage.
  Game rows read existing local EXE icons with `read_game_executable_icon`;
  plain absolute drive paths must resolve through local drives without reparse
  points, and manifest-style `/` separators are normalized before traversal.
  The background thread initializes COM before calling the Shell API. Icons
  retry bounded executable candidates to cover transient Shell failures and
  are transient PNG data URLs with a generic fallback, never executed.
  Games can be removed after confirmation; a removed scanned game is recorded
  in `dismissedGameIds` so later scans list it under Other Games instead of
  re-adding it, and adding it again clears the dismissal. A device connected
  after games were added gets its verified maximum for each game, idle rates are
  clamped to the verified set, a failed restore re-reads devices, and the worker
  re-enumerates devices only on `WM_DEVICECHANGE`.
- GitHub Actions release gates are defined in `.github/workflows/ci.yml`. The
  0.0.7 release pins windows_tool revision
  `63be28c24cc093a8d160d902cb983331dc9c9e2e`, including EA installation validation.
  Both the local dependency and the published GitHub mirror contain this fix.
  The
  Rust job pins the GitHub mirror revision of the external `windows_tool` path
  dependency because `Cargo.lock` does not record a Git revision for path
  packages; dependency upgrades must sync that mirror and advance the pin. The
  job restores Cargo registry and dependency build artifacts from a
  toolchain/manifest-aware cache for `src-tauri/target`; only `master` saves
  entries, including warmed artifacts from failed runs.
  CI, signed releases and Gitee mirroring use checkout/setup-node/upload-artifact
  v6 where applicable, with Node.js 24 action runtimes on GitHub-hosted runners.
  The application build and sync scripts still explicitly use Node.js 22.
- Release mirroring uses `.github/workflows/sync-gitee-release.yml` and
  `scripts/sync-gitee-release.mjs`: stable GitHub Release publication or manual
  tag backfill copies releases to `mengxin_code/mxtools` using `GITEE_TOKEN`.
  It pushes only the release tag (no force or branch mirror), verifies attachment
  SHA-256 on both sides, reuses identical uploads on retry, and links files above
  the default 100 MB limit back to GitHub. See `docs/GITEE_RELEASE_SYNC.md`.
  Multipart uploads use `scripts/gitee-upload.mjs` with curl HTTP/1.1 and
  credentials on stdin after native fetch uploads timed out against Gitee.
  Gitee can return HTTP 200 with an empty array for an absent contents/ref;
  the feed publisher treats that response as missing, while rejecting malformed file objects.
  Signed releases also publish `updates/latest.json` on Gitee after verifying the
  installer/portable files and their separate `.sig` attachments. Old-release
  backfills never downgrade that feed; installer-only 0.0.8 manifests remain supported.
  `scripts/updater-manifest.mjs` fills manifest `notes` from the `## 本次更新`
  `- 【tag】text` lines of `docs/releases/{version}.md` (`MXTOOLS_UPDATE_NOTES`
  overrides); `app_update.rs` also returns the release date.
- Online updates are implemented in `src-tauri/src/app_update.rs` and
  `src/stores/app_update.ts`: Gitee checks precede GitHub; failed Gitee downloads
  retry GitHub only for the exact confirmed version and signature. The public
  key is committed in `tauri.conf.json`; private keys stay outside Git and in
  GitHub Secrets. The main window runs the persisted startup check at most once
  per day, and `components/common/AppUpdateDialog.vue` opens a modal when a
  signed update is found; manual checks reuse the same dialog and installation
  guard. New portable launchers pass their original EXE path and PID to the
  cached payload. `portable_update.rs` verifies the live parent image, selects
  `windows-x86_64-portable`, stages the signed SFX beside the original launcher,
  and runs the cached payload as a pre-Tauri helper. The helper re-verifies the
  signature, acquires both process handles before the exit handshake, waits for
  the app and launcher to exit, preserves the original file on replacement/start
  failure, and restarts the original user filename. Renames retry transient
  sharing/access failures a bounded number of times. A pending signed update is
  retained until installation succeeds, so a failed install can be retried. No installer or registry
  installation is used. Legacy portable launchers/development builds remain
  manual; packaged Store apps use Store updates. Portable autostart targets the
  quoted original launcher path; updating migrates an already-enabled entry only
  when it points to the current cached payload, preserving unrelated installations.
  `auto-launch` and `minisign-verify` directly reuse versions already in the lockfile.
- Microsoft Store MSIX: `npm run "build window msix"` (`scripts/build-msix.mjs`)
  builds the release exe, renders `AppxManifest.xml` via `scripts/msix-manifest.mjs`
  (Partner Center identity by default, `MXTOOLS_MSIX_*` env overrides; the only
  restricted capability is `runFullTrust`, because Store policy 10.6.3 rejected
  `allowElevation` and `unvirtualizedResources`) and packs an unsigned `.msix`
  with the SDK makeappx. Admin features still relaunch through the user-initiated
  UAC `runas` path. Because HKCU writes are virtualized inside the package,
  `package_breakaway::run_unvirtualized` sends allowlisted HKCU writes (input
  method changes, Explorer context-menu changes, user/WinINet proxy cleanup) to
  a copy of the exe started with the desktop-app breakaway policy
  (`--unvirtualized-registry-helper <hex JSON>`, result on stdout); unpackaged
  builds run them in-process. New HKCU writes that other programs must see
  belong in that allowlist.
  `app_info::is_packaged_app()` (package identity) reports distribution `store`,
  turns the updater to Store availability and disables Run-key autostart.
  Store builds still read the signed manifest to announce a release but never
  download it: `check_app_update` skips `PENDING` and asks
  `StoreContext::GetAppAndOptionalStorePackageUpdatesAsync` (15 s timeout) for
  `storeReady` (false = still in Store certification, null = unknown). The
  dialog and settings section then open the Store page
  (`MICROSOFT_STORE_MXTOOLS_URL`, productid 9NDHMB34JM9X) and explain that
  Store review can delay the release.
  The frontend reads it through `isStoreBuild()` / `useIsStoreBuild()` in
  `src/utils/app_info.ts` (cached, `null` until known). The Store build hides
  the autostart switches (settings and Razer page) and the GitHub install path;
  every other feature, including sponsor QR, EAC driver removal, and automatic
  voice-pack downloads, matches the desktop build. Store listing copy, IARC notes, and
  WACK checks live in `docs/MICROSOFT_STORE_MSIX.md` (plain text, no Markdown).
  `scripts/make-store-art.py` renders poster/hero/boxart plus seven captioned
  1920×1080 Store screenshots (one plain headline over a large real capture);
  backdrop is the in-app Apex firing-range capture (`fov_120.jpg`), lightly blurred.
- `components/common/AppReleaseCard.vue` is the shared update card (version,
  date, tagged notes from `utils/release_notes.ts`, grouped 上新→优化→修复)
  used by `AppUpdateDialog.vue` and the settings update section. Its hero has
  rolling digits, tilted comet orbits and sparkle stars with pointer parallax;
  nothing radiates from the centre, and reduced motion disables it.
  `components/common/AppUpdateProgress.vue` shows download → signature check →
  install steps from the store phase. `app_update.rs` reports downloaded ==
  total when the plugin finishes downloading and emits `app-update-verifying`
  to the main window; the store switches to `verifying` (back to `downloading`
  if a mirror fallback restarts). The settings install button starts the update
  directly (no confirmation dialog); the update dialog stays open and
  persistent while busy.
  The Windows
  before-exit hook restores background hardware state and retains Tauri cleanup.
  `Publish signed Windows release` runs on a pushed `vX.Y.Z` tag (which must
  equal the app version and be an ancestor of `origin/master`) or a manual
  master dispatch. It builds, verifies tamper rejection, upgrades
  an actual 0.0.8 installation on a disposable Windows runner, then publishes
  and explicitly calls Gitee mirroring. After publishing it packs the Store
  MSIX (`continue-on-error`) as the `microsoft-store-msix` run artifact; the
  MSIX is never attached to the GitHub Release. See `docs/ONLINE_UPDATE_RELEASE.md`.
  `scripts/test-portable-update.ps1` builds signed isolated NSIS fixtures and
  checks parent identity, exit ordering, original-path replacement, restart and
  subsequent launch. It is also a release gate; it does not claim real app UI coverage.
  Debug/test executables embed the Common Controls v6 manifest dependency in
  `build.rs`; otherwise Windows 10 cannot resolve the native dialog import.
  The linker alone owns the Windows debug manifest: Tauri's resource manifest
  is disabled for that profile to avoid duplicate manifest #1 in binary tests.
  Release builds retain Tauri's default manifest. CI and the signed release gate
  run full `cargo test`, including the binary test harness, not only library tests.
- Licensing scope is defined by root `LICENSE`, `NOTICE`, and
  `THIRD_PARTY_NOTICES.md`.

## Important Workflows

- Huorong investigation (2026-09-08): before the native EA launch fix, the debug build in
  `E:/tauri/mxtools` repeatedly triggers `Trojan/Lakaboy`, ID
  `02B902CA0B023F8A`, during linking. A zero Cargo exit code is not a scan pass:
  Huorong can delete `target/debug/deps/mxtools.exe` after Cargo succeeds.
  Removing the EA native launch group stopped new realtime alerts, but EA
  alone and EA plus either of the other native groups also did not reproduce.
  EA plus preset writes without the updater hook passed a targeted Huorong
  scan. Both an app-only clean rebuild and a completely fresh dependency
  build from the original workspace reproduced the detection. The same full
  source built from an isolated worktree passed a targeted scan, including
  when that exact binary was copied to the original flagged output path.
  The pre-change `d0bcfab` worktree build also passed a targeted scan. Thus
  neither stale build caches nor the executable's current location alone
  explains the result. Binary layout or embedded build-path differences
  remain hypotheses; the vendor's exact detection signature is not known.
  After replacing the PowerShell launch with native COM, the original
  `npm run "tauri dev"` workflow opened the app and kept running. Targeted
  Huorong scan 16663 (23:46:35, same virus database) reported 1 file / 14 objects
  / 0 threats for the new original-directory EXE. The user confirmed real EA
  start/exit, and a second normal dev startup kept the app running without
  another detection. These results validate this local build. See
  `docs/RELEASE_CHECKLIST_0.0.6.md` before release.
- During the 2026-09-12 source review, Huorong quarantined an intermediate
  library test EXE with the same detection despite Cargo completing compilation.
  An isolated source copy could execute tests. After the review fixes, the
  original-directory build passed all 251 enabled Rust tests. This does not
  establish the detector's cause or general antivirus clearance.
- Vite aliases resolve against `import.meta.dirname`; do not reintroduce
  `__dirname`, which the native config loader does not support.
- Quick-preset reopen derives FPS, graphics level, and resolution enablement
  from current configuration. Resolution requires launcher and all four video
  fields to agree; lock axis is inferred from dimensions (width wins ties).
  Refresh is blocked throughout launcher wait and apply. Missing/empty profiles
  gain the embedded defaults inside the existing transaction, and the seven
  allowlisted optimizations can insert missing bare profile keys, including
  language-owned subtitles, without replacing partial personal profiles.
- The September 2026 dependency audit fixes are pinned by `package-lock.json`
  (Vite 8.2.2, PostCSS 8.5.28, nanoid 3.3.18, immutable 5.1.9 and development
  parser fixes). Vitest is upgraded to the patched 4.1.11 line for
  GHSA-82fw-gwwq-j7x9; full npm audit reports zero findings. The Node test
  environment and frontend/native integration runner remain unchanged.

- Closing the main window to the background checks the in-memory Apex and PUBG
  editors first. The shared confirmation can keep the window open and navigate
  back to the currently visible dirty editor; otherwise it selects the first
  dirty Apex launch, video, or game-settings tab, then PUBG.
- Long-lived UI preferences are stored in the persisted `settings` Pinia store
  (`@tauri-store/pinia`). Web Storage (`localStorage`/`sessionStorage`) is
  prohibited throughout production code; persist frontend state through Pinia
  stores backed by `@tauri-store/pinia`, and send transient cross-window
  updates through Tauri events or native IPC rather than a persistence layer.
- Apex launch, video, and game-setting writes record their pre-change state
  under the global history mutex. Quick presets and snapshot imports use one
  `mutate_apex_config` transaction so their scopes share a transaction ID and
  any failed file write rolls the affected files back. Rollback is verified;
  when it cannot be proven complete, the recovery history is retained instead
  of being discarded. Repeated writes to one scope in the same transaction do
  not delete the transaction's original undo state.
- Editable Apex keyboard/mouse actions render as two binding slots. Frontend
  slots map to the real config contexts `0` and `1`, and drafts become explicit
  create/update/delete mutations. The Rust writer keeps adjacent held bindings
  paired, rejects duplicate or third slots, and validates global input
  uniqueness before writing. The observed Apex settings file also contains
  lowercase `+weaponcycle`, spectator utility commands, and numbered controller
  `+ability`/`+ability_held` pairs; keyboard/mouse commands are editable while
  canonical engine names `[[` and `SEMICOLON` are kept for serialization while
  the UI displays their physical punctuation. Untouched binding lines are preserved.
  Controller-button inputs remain read-only. Keyboard capture accepts the
  observed `KP_INS`, `KP_ENTER`, `NUMLOCK`, and `SCROLLLOCK` names.
- The shared input catalog `src/data/apex_binding_inputs.ts` contains only the
  supported browser-to-game input mapping. Reset/default initialization includes the game's MOUSE4 tactical
  and MOUSE5 ultimate secondary slots alongside q/z primary slots.
- DVS uses integer frame-time truncation; disabling it preserves stored min/max.
  The supported 1 FPS endpoint needs up to 1,000,000 microseconds. Mouse
  sensitivity starts at 0.1 and fadeDistScale at 1. Legacy supersampling,
  depth-feather, and the game-owned shadow migration flag are excluded from
  managed edits and snapshots.
- Apex configuration snapshots use the version-1 JSON shape while export and
  import controls classify backend-supported keys into other game settings,
  keyboard/mouse aiming and sensitivity, controller settings and sensitivity,
  and bindings. Export loads only selected sources; import starts from the last
  clean disk report rather than an unsaved draft, and binding import reconciles
  the complete selected two-slot topology with create/update/delete mutations,
  including an explicit empty binding list that clears all editable bindings.
  Snapshot value validation includes the documented packed RGB range
  `0..16777215`, so a valid persisted laser-sight color does not reject the
  whole export. Snapshot parsing rejects launch-option control characters and
  invalid values for known game-setting keys before calling native mutation
  APIs.
  Profile reticle_color accepts empty/default, ordinary RGB channels 0-255,
  and the exact simplified-reticle value `2147483648 2147483648 2147483648`.
  Frontend and native validators share acceptance/rejection fixtures; arbitrary
  oversized RGB triples and EA launch-option hyphen syntax are not profile values.
  Import and export use dedicated Tauri windows with normal
  ApexConfigImportPage / ApexConfigExportPage components, without dialog mode.
  ApexConfigWindow owns account initialization, load/error states, fixed title
  and action bars, and scrolling content. Both window labels belong to the
  shared capability. Window-ready events request transient file/account/snapshot
  payloads from the opener; repeated opens and reloads use the same handshake.
  Export takes the opener's current draft and writes that exact preview, so
  unsaved edits are included without rereading the disk in the new window.
  Both pages use ApexSnapshotSection: initially collapsed native details,
  full-row summaries with right-side chevrons and independent selection boxes.
  Expanded tables show every value, file, binding context, and occurrence.
  Loading failures show an error and retry; native close is blocked during writes.
  The Apex toolbar order is quick preset, online presets, repair, then a
  hover "more" `v-menu` holding import, export and "sync current settings to
  other users" (`ApexSyncAccountsDialog`, `sync_launch_options_to_accounts`).
  The sync dialog lists each source launch option as a checkbox
  (`apex_launch_sync.ts`); all checked writes the whole string, a partial
  selection reads each target's string and replaces/appends only the checked
  options (window-mode flags count as one). Video and game settings need no
  sync: one `Saved Games/Respawn/Apex` copy serves every launcher account.
  A red icon left of "Start Apex" warns while
  `videoconfig.txt` is read-only; its hover card has a quick unlock button.
  The quick preset dialog can apply to every launcher account at once and
  warns (icon left of Cancel) when the predicted result
  (`predictQuickPresetVideoValues` + `hasOutOfPresetVideoValues`, the same
  rule as the store's `has_out_of_preset_selection`) will lock video settings
  read-only. In a
  plain browser dev server (`usePreviewFixtures`: no Tauri, DEV, not vitest)
  the online presets panel shows sample fixtures from
  `src/utils/game/apex_online_preset_preview.ts` for UI review.
  Online presets use the same import page. They live in their own window:
  the Apex toolbar cloud button calls `openApexOnlinePresetsWindow(accountKey)`
  (route `/apex-online-presets`, label `apex-online-presets-window` in the
  shared capability, redirected out of the main window and excluded from route
  restore). `ApexOnlinePresetsWindowView` hosts `ApexOnlinePresetsPanel` plus its
  own `OnlineLoginDialog` (HomeView is not mounted there); the Apex account key
  arrives via `?account=` and `mx-apex-online-presets-account` without
  rebuilding the panel. Sign-in state follows `useOnlineAccount`
  (`mx-online-account-changed`). The panel has Browse (search/sort) and Mine
  (`online_my_presets`, includes removed presets) views in a dense grid of
  cards: the cover carries usage/like/comment stats bottom-left and icon-only
  scope marks (type in the hover title) plus a two-digit-year date bottom-right, share/more actions top-right and a faint version badge
  top-left (both shown on hover/focus); the body shows title, scopes and a
  two-line plain-text summary (`markdownToPlainText`). Clicking a card opens a
  detail dialog (cover, author, stats, actions, Markdown description, config
  details, paged comments and replies) that reuses `expanded_id` for comment loading. Config details read the
  public `online_preset_detail` payload (no use count) and list the changed
  items per block with read-only `ApexSnapshotSection` rows.
  Optimistic preset and comment likes (`online_preset_like`) roll back on
  failure. Descriptions are Markdown rendered by `src/utils/markdown_lite.ts`
  (escape-first, whitelisted tags, http(s) links only, global `.md-markdown`
  typography); link clicks go through the opener and fall back to copying
  when the URL is outside the opener capability. Publish and edit dialogs use
  `src/components/common/MarkdownEditor.vue` (toolbar, write/preview toggle,
  full-screen split editor, Ctrl+B/I/K). Covers are cropped to 640x360 and
  encoded WebP (JPEG fallback) from quality 0.78 down until under the 36 KB
  soft target (`pickCoverEncoding`, hard cap 190 KB). Presets without a cover
  show one of the pre-blurred game scenes in
  `src/assets/images/apex/cover_fallback/` (picked by `coverFallbackHue(id)`),
  dimmed, with a centred Apex logo and no text. Cards keep a one-line
  description and reveal the use/revise button only on hover or focus. Cover
  boxes accept a click or a dropped image; the presets window is opened with
  `dragDropEnabled: false` so WebView2 delivers HTML5 file drops. The detail
  author opens the same hover card and filters by that author. Authors can edit title/description
  (`online_preset_update_info`), publish a new version from the current config
  with a note (`online_preset_revise`, original scopes preselected), take a
  preset down / restore it (`online_preset_remove` / `online_preset_restore`;
  moderator removals cannot be restored) and browse versions
  (`online_preset_versions`). Browse cards of the signed-in author's own
  presets show the same manage actions plus a revise shortcut, so the author
  need not switch to Mine. Mine also toggles reply e-mails
  (`online_preset_profile` / `online_preset_set_reply_mail`; disabled without an
  account e-mail). Server errors map through `onlinePresetErrorText`. The panel
  lists the service's raw CUID-paginated results, lets anonymous users fetch a
  snapshot for review, and gates publishing, comments, likes, one-level replies
  and reports on the 0w0 account. List and comment generations
  discard late responses when filters, expanded rows, or the view change.
  Comment submission captures its target and invalidates stale editor updates;
  an old completion cannot clear a newer draft or loading state;
  the Rust boundary rejects unsafe preset path segments and trims comments to
  the service's 1000 UTF-16-code-unit limit before sending them.
  Publishing (`apex_publish_payload.ts`) loads the current draft and the game
  defaults (`loadApexSnapshotBaseline`) in parallel and uploads only changed
  values (`changedSnapshot`, v2 `bindingsMode: 'patch'` when bindings differ).
  It strips monitor geometry, machine-local devices, and Apex-managed keys,
  and removes launch option groups containing paths or e-mail addresses. The
  dialog previews exactly those rows per block via ApexSnapshotSection with
  per-block opt-out and lists what was removed; title/description are cleaned
  of control characters and capped at 80/2000 (the description keeps line
  breaks via `cleanPublishMultiline`). `online_preset_publish` then
  revalidates title, description, kind, and a 256 KiB payload cap natively
  (`online_presets.invalid_publish`); the service schema repeats all checks.
  Successful import sends snapshotImported through the existing config-changed
  event before closing its window. The main-window listener displays the success
  toast independently of the active route or configuration refresh outcome.
  Export uses the same channel with snapshotExported and empty changed scopes,
  notifying only after the file write succeeds and before closing its window.
  Export defaults to comparing against game defaults (including saved custom
  values), with an inline opt-out at the end of the hint. The read-only
  get_apex_snapshot_defaults IPC reuses hardware/language default generation in
  memory and parses the embedded binding template; it never resets game files.
  Unknown defaults remain included. Preview counts and serialization share the
  filtered snapshot. Sparse binding exports use version 2 with bindingsMode=patch
  and empty inputs for explicit removals; imports merge these into the destination
  instead of clearing unrelated bindings. Version 1 remains full binding replacement.
  Older readers reject version 2 rather than misinterpreting a partial binding list.
- Snapshot import/export always excludes machine-local audio endpoint IDs
  `miles_output_device` and `voice_input_device`, and excludes the Apex-managed
  video keys `setting.configversion` and `setting.new_shadow_settings` in both directions.
- Snapshot Vitest automation covers timestamped export-to-import round trips,
  version rejection, serialized export filtering, keyboard/mouse versus
  controller import isolation, and an actual temporary-directory file write
  followed by disk read and snapshot parsing. All standalone tests live under
  the root `tests/` directory: Vitest files use mirrored `tests/src/...` and
  `tests/scripts/...` paths, while external Rust unit modules live under
  `tests/rust/src-tauri/...` and are mounted by minimal test-only `include!`
  blocks placed after every other item in their owning modules so clippy
  `items_after_test_module` stays clean.
- Apex history is stored under Tauri `app_data_dir/apex-history/v1` with raw
  bytes, missing-file state, read-only attributes, SHA-256 checksums,
  versioned metadata, and 30 entries per stream. Launch history is isolated
  per Steam/EA account; video and game-setting history is machine-wide.
  Users can save a `manual` snapshot of the selected scopes
  (`create_apex_config_snapshot`) and name any entry
  (`rename_apex_config_history`; optional `alias`, whitespace-collapsed, max
  40 chars, blank clears). Manual and named entries skip the 30-per-stream
  rotation and have a separate cap of 50; clearing a name returns an
  automatic entry to rotation. `alias` is `serde(default)`, so schema 1
  files without it still load.
  Existing `.mxtools.bak` game-setting files are fingerprinted and imported
  once without being removed; a migration marker is written before internal
  backups can be mistaken for later legacy imports.
- Apex video mutations accept only the keys owned by
  `src/data/apex_video_config.ts`, with key-specific enum, integer, and finite
  numeric ranges enforced in Rust. Unknown `setting.*`, including
  `setting.configversion`, and quoted or control-character keys and values are
  rejected before no-op detection. Steam, EA, and unified launch-option writes
  reject control characters before history is mutated. Laser custom colors use
  `R + (G << 8) + (B << 16)`.
- Apex-only reset first generates current defaults in memory using the rules
  in `game/apex_defaults/{environment,video}.rs`. It discovers the
  selected Steam/EA installation, reads its `bin/dxsupport.cfg`, and rejects
  unexpected optional PC tier overlays before any write, but does not inspect
  build identity or executable/resource fingerprints to authorize reset.
  Native DXGI adapter 0/output 0, GPU memory (including Intel UMA), total
  memory, primary desktop size, and rational display modes drive the 42-field
  video config. Windows DXGI/Direct3D12 and sysinfoapi feature flags support
  this read-only probe; there is no shell child or game-process interaction.
  Steam game language comes from account settings with appmanifest fallback;
  EA uses the matching Respawn installation registry Locale. Reset adds the
  corresponding closecaption value to the default profile and writes all 108
  raw default binding lines. It saves history, clears the selected account's
  launch options, and immediately writes/reads back all three writable files.
  Failure triggers verified rollback. Completely absent files are initialized;
  identical writable defaults return fresh state without creating history.
  The reset IPC returns verified video and settings reports with empty pending
  scopes; frontend adoption invalidates older reads and notifies other windows.
  Every history restore records current state first so the restore is undoable.
- `npm.cmd run "tauri dev"` uses `scripts/tauri-dev.mjs` as a Windows
  single-instance development launcher: it removes only process trees proven to
  belong to this worktree, refuses to terminate an unknown owner of fixed Vite
  port 14200, and then invokes the repository-local Tauri CLI with the explicit
  Cargo `devtools` feature. Default and release builds do not contain DevTools.
- Route pages are lazily imported. `vite.config.ts` warms the entry, views,
  pages, and shared navigation chrome at dev startup to keep that work off the
  interaction path. `css.preprocessorOptions` is a top-level option and has no
  effect nested under `server`.
  The confirmation dialog loads on first use and remains mounted thereafter;
  hiding it during an asynchronous action must not settle its pending promise.
- Production frontend builds emit a Vite manifest and
  `dist/bundle-report.json`. The default `npm run build` records startup,
  per-asset, and aggregate raw/gzip sizes without failing on budget overruns;
  `npm run bundle:check` is mandatory in CI and Tauri builds. Deferred startup
  services and the confirmation dialog remain outside the initial static graph.
  `vite.config.ts` pins the startup vendors into `vue` (Vue, Pinia,
  tauri-store), `vue-i18n` (vue-i18n, Intlify) and `tauri-api` (Tauri API,
  toastification) chunks via `output.codeSplitting.groups`, because Vite 8.4 /
  rolldown 1.3 otherwise folds them into the entry and breaks the 185 KiB
  per-chunk budget. Only add packages the entry already loads to these groups.
- `npm.cmd run "build window release"` is the single Windows release entry
  point. It verifies package/Cargo/Tauri version parity plus the pinned, clean
  `windows_tool` path dependency before building. The default release path
  generates only the portable and normal installer, each strictly below
  5,000,000 bytes. The optional Microsoft Store offline-WebView2 path is
  enabled only with `MXTOOLS_INCLUDE_STORE=true` (or the matching manual
  workflow input); `scripts/cache-webview2-installer.mjs` stores and reuses the
  official x64 bootstrap under `src-tauri/target/webview2`, and Actions caches
  that directory between opt-in runs. Per-release evidence and remaining manual
  checks are recorded under
  `docs/RELEASE_CHECKLIST_<version>.md`. With no Authenticode
  budget, external EXE/NSIS artifacts remain explicitly unsigned and must not
  be presented as a trusted publisher build; the release notes state that and
  carry SHA-256 values. The local PowerShell signing wrapper reads the UTF-8
  Tauri config explicitly so Windows PowerShell 5.1 can validate the Chinese
  window title before invoking the signed build.
  The isolated `scripts/test-portable-update.ps1` fixture uses a process-local
  random non-empty signer password because Windows PowerShell drops an empty
  argument and the current Tauri CLI rejects `--password` without a value; it
  never reads or changes the production signing key.
- The signed-release publisher uploads assets sequentially in display order:
  portable executable, installer executable, then signatures, updater manifest,
  and other auxiliary files. This keeps the Chinese download choices first on
  the GitHub Release page; do not collapse these uploads into one concurrent
  `gh release upload` invocation.

## Constraints

- Keep this repository limited to product implementation, configuration contracts,
  compatibility limits, tests, and required third-party notices. External analysis
  materials and their working paths belong in their own project.

- The worktree has extensive unrelated user changes. Never reset, revert, or
  broadly reformat it.
- Tauri runtime APIs are not available in browser-only tests; keep core
  placement and preference behavior testable with mocks.
- New or changed standalone frontend, script, and Rust test code belongs under
  the root `tests/` directory. Frontend and script tests mirror production
  paths; external Rust unit modules live under `tests/rust/` and are included
  from the end of their owning modules when private access is required. Feature
  coverage uses a focused test file instead of expanding an omnibus test;
  existing broad tests are migrated when their covered behavior changes, not
  through unrelated bulk churn.
- Keep user-facing data labels as locale keys rather than embedding Chinese or
  English strings in configuration arrays. Numeric values, units, and product
  names may remain literal.
- Reset and internal configuration history are Apex-only. Do not extend them to
  PUBG or other tools without a separate product decision.
- Only expose an Apex game-setting enum when its config key, complete value
  mapping, and labels have been verified. Unconfirmed in-game controls remain
  visible under the read-only unknown-key section until that evidence exists.
- Do not run reset or restore smoke tests against a user's real Steam/EA Apex
  configuration without explicit authorization; backend tests must use isolated
  temporary files.
- Do not automate, control, or navigate the live Apex client for runtime
  mapping. Any future in-game selection must be performed manually by the user;
  tooling may only take read-only before/after config copies and compare them.
- Do not run Microsoft Store reset/re-registration, OneDrive reset/install, or
  service-changing Application Repair smoke tests on the host without explicit
  authorization. Browser visual QA must use deterministic mocked IPC; source
  tests cover action validation without changing the machine.
- Do not run Apex/EAC process termination, cache deletion, driver handling,
  EAC repair, or DISM/SFC through the repair IPC on a development machine.
  Native tests use path fixtures and action validation; Steam/EA acceptance is
  a separate controlled Windows run.
- Keep root `package-lock.json` and `src-tauri/Cargo.lock` versioned so CI and
  release builds use reproducible dependency resolution.
- Bundle size budgets remain visible in `dist/bundle-report.json`. The default
  browser-only build reports them, while CI and all Tauri builds enforce the
  strict `npm run bundle:check` gate.
- Mirrors and modified releases are allowed only for noncommercial purposes and
  must preserve the complete MxTools license plus all `Required Notice:` lines.
  Third-party software, game, platform, and brand icons remain under their
  respective owners' copyright, trademark, and other intellectual-property
  rights; their display identifies the corresponding product or service and
  does not imply affiliation or endorsement.

## Verification

- Frontend lint: `npm.cmd run lint`
- Published updater checks: set `MXTOOLS_UPDATE_FROM_VERSION` and
  `MXTOOLS_EXPECT_PUBLISHED_VERSION`, then explicitly run the ignored
  `app_update::tests::published_update` tests. They use the real updater to
  check and download signed installer/portable packages from both public
  sources without installing or starting them. Real installation/restart
  checks remain restricted to disposable GitHub Windows runners.
- Frontend tests: `npm.cmd test`
- Apex video frontend/native integration: `npm.cmd run test:apex-video-native`;
  builds the Rust test helper before running the 47 catalog and Steam/EA cases. CI's
  Windows Rust job runs this gate after cargo test. Ordinary frontend runs skip
  these cases unless the helper executable is supplied by the runner.
- Frontend types/build and bundle report: `npm.cmd run build`
- Strict bundle gate: `npm.cmd run bundle:check` (required by CI and Tauri builds)
- Rust formatting: run `cargo fmt --check` from `src-tauri/`
- Rust type/build check: run `cargo check` from `src-tauri/`
- Rust lint: run `cargo clippy --all-targets -- -D warnings` from `src-tauri/`
- Rust tests: run `cargo test` from `src-tauri/`
- Windows release artifacts: `npm.cmd run "build window release"`
- Release input verification: `npm.cmd run release:inputs:check`
- Release artifact size gate: `npm.cmd run release:size:check`
- Whitespace/conflicts: `git diff --check`
- Razer pure protocol tests: `cargo test razer_polling` from `src-tauri/`.
  The ignored `hardware_probe_reads_the_current_rate_without_writing` test is
  an explicit read-only device gate; it must not be used as evidence of a
  completed frequency change. The separately ignored
  `hardware_switches_1000_to_500_and_restores_1000` test is the explicit
  reversible device gate: it requires a 1000 Hz baseline and validates GET
  readback after both the switch and restoration.

## Current Risks

- A real Razer SET/restore gate remains a separately authorized hardware test;
  this source verification did not execute it. Keep feature-report selection
  constrained to the verified `MI_03` interface and retain the
  no-SET-after-failed-GET latch for unplugged, sleeping, or nonresponsive
  receivers. The read-only discovery path and reversible fixture tests are the
  current evidence for the protocol layer.
- OCR and overlay flows span multiple WebViews and native windows, so stale
  async requests, hotplugged monitors, and preference races need explicit
  guards.
- The borderless Tauri window cannot be reliably pixel-captured by the current
  Windows automation stack (`SetIsBorderRequired` may return `0x80004002`).
  Release UI checks should include the real desktop app at 100% and 125%
  display scaling, especially search controls, segmented buttons, loading
  states, and icon-only buttons.
- Steam account switching, input-method installation, RDP/firewall changes,
  Microsoft-account source detection, dedicated RDP account creation/rollback,
  and SMB integration still require controlled
  Windows machine smoke tests before a public release.
- Microsoft Store package registration/reset, UAC-batched service recovery,
  OneDrive reset/restart, and post-reboot `CldFlt` verification still require a
  controlled Windows machine smoke test before release.
- Reset/default generation and preset files pass isolated Rust/Vitest coverage,
  and the installed Steam/EA language/hardware discovery passes a read-only
  host probe. Actual in-game acceptance of the generated defaults, hybrid GPU
  driver routing, launcher-running rejection and the 31st-entry retention
  boundary still require controlled Steam/EA smoke tests.
- Steam and EA install discovery, real EAC repair/UAC behavior, driver
  recovery, restart messaging, and the Apex repair window at 100%/125% scaling
  still need controlled Windows acceptance before release.
- Portable payload caches are version-scoped and intentionally not auto-pruned,
  so an old `%LOCALAPPDATA%/mxtools/portable-cache/<version>` directory remains
  until the user removes it; this avoids breaking an older portable build that
  may still be in use.
- Microsoft Store offline-WebView2 packaging remains opt-in. The default release
  workflow does not download or publish it; selecting the workflow's
  `include_store` input enables the cache/download, Store bundle, and labeled
  offline asset while leaving the compact portable/setup budgets unchanged.

```mermaid
graph TD
  IPC["ipcInvoke / IpcCommandError"] --> Contract["Rust IpcError domain.reason"]
  LocaleLoader["Async Locale Loader"] --> LocaleChunks["Domain Locale Chunks"]
  LocaleChunks --> LocaleParity["Locale and Apex Preset Parity Tests"]
  UITokens["Compact 28 / Dialog 32 / Form 40 px"] --> ApexUI["Apex Toolbars, Filters and Editors"]
  ApexUI --> NarrowFilters["Launch / Video Filters Wrap at 560 px"]
  UITokens --> GameActions["Game Bottom Actions Stack at 560 px"]
  GameActions --> HistoryAria["History / Reset ARIA Labels"]
  ContextMenu["Context Menu Manager"] --> ContextMenuControls["Compact Search / Scope / Refresh"]
  UITokens --> ContextMenuControls
  UITokens --> TopBar["Title-bar Search Trigger"]
  Themes["Accent Palettes / APEX Red Default"] --> Vuetify["Accessible Light and Dark Colors"]
  Themes --> StartupChrome["Splash and Tray Tooltip Fallbacks"]
  Settings["Persisted Settings"] --> BetaGate["Beta Features Gate"]
  BetaGate --> BetaEntries["Untested Tool Entries"]
  ApexPage["Apex Page Coordinator"] --> ApexStore["Cached Load State Machines"]
  PubgPage["PUBG Launch Page"] --> PubgOptions["Launch Options / Compact Account Toolbar"]
  PubgOptions --> IPC
  ApexStore --> IPC
  ApexStore --> HistoryUI["History and Reset Dialogs"]
  HistoryUI --> HistoryIPC["Mutation, List, Restore and Reset IPC"]
  HistoryIPC --> HistoryEngine["Rust History Mutex and Rollback"]
  HistoryEngine --> HistoryDisk["app_data_dir/apex-history/v1"]
  HistoryEngine --> ApexFiles["Launch Options and Apex Config Files"]
  RDPPage["Remote Desktop Host / Client Workspace"] --> RDPStore["RDP Store / One Page Refresh"]
  RDPPage --> RDPAccounts["SID-backed Account Source / Access Setup"]
  RDPAccounts --> UserStore["Windows User Store / Latest Request Wins"]
  RDPStore --> IPC
  UserStore --> IPC
  RepairCatalog["Repair Tools Catalog"] --> AppRepairPage["Store / OneDrive / Edge Independent Windows"]
  RepairCatalog --> IconRepairWindow["Blank Icon Independent Window"]
  RepairCatalog --> ApexLaunchRepairPage["Apex Launch Repair Window"]
  ApexPage --> ApexLaunchRepairPage
  ApexLaunchRepairPage --> ApexLaunchRepairNative["Ten Diagnostics / Allowlisted Repair Batch"]
  ApexLaunchRepairNative --> HistoryEngine
  ApexLaunchRepairNative --> UACBatch
  IconRepairWindow --> WindowsShell["Current-session Icon Cache Repair"]
  AppRepairPage --> AppRepairIPC["Per-check Diagnostics and Whitelisted Repairs"]
  AppRepairIPC --> AppRepairNative["Package, Service, Policy and Process Checks"]
  AppRepairNative --> UACBatch["Single UAC Batch for Administrator Repairs"]
  NetworkRepairPage["Network Repair Page"] --> NetworkRepairNative["Proxy / WinINET / WinHTTP / DNS / Adapter Diagnostics"]
  NetworkRepairNative --> NetworkRepairActions["Allowlisted repair actions with confirmation"]
  Build["Vite Build"] --> Budget["Bundle Budget Report"]
  Build --> ReleaseOrchestrator["Two-artifact Windows Release"]
  ReleaseOrchestrator --> CompactInstaller["Compact NSIS < 5 MB"]
  ReleaseOrchestrator --> CachedPortable["Cached Portable < 5 MB"]
  Prefs --> Overlay["Overlay Window"]
  Prefs --> Hotkey["Global Hotkey"]
  Tray["Rust Tray Menu"] --> Main["main.ts event listeners"]
  Main --> Workbench
  RazerPollingPage["Razer Polling Page"] --> RazerPollingControl["Manual / Running-Game Auto Control"]
  RazerPollingControl --> IPC
  IPC --> RazerPollingNative["Verified Protocol 2.5 HID Transactions"]
  Rust --> IPC
  BrowserPreview["Non-Tauri Vite Preview"] --> PreviewGuards["Runtime Guards / Truthful Empty States"]
  PreviewGuards --> Router["Hash Router"]
  PreviewGuards --> TopBar
  PreviewGuards --> GameCheckup["Game Checkup Preview"]
  PreviewGuards --> RazerPollingPage
  PreviewGuards --> WindowsOverview["Windows Overview Preview"]
```
- About is a Settings tab section (`components/settings/AboutSection.vue`); the
  separate `about-window` and `AboutView` were removed and `/about` redirects
  to `/settings`.
