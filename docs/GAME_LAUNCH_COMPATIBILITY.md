# Game launch behavior

## Apex

- The FPS launch option and quick-preset `show_fps` share one catalog identifier
  and emit `+net_netGraph2 1` for Steam and EA.
- Unchecking it removes the launch override; it does not change an already saved
  Performance Display preference in `profile.cfg`.
- Existing `+cl_showfps` text and unsupported/partial options remain custom text.
  Custom user text is preserved, not treated as an old-version compatibility mode.
- Managed Miles channel choices are 2/6/8; the former channel-4 choice is removed.
- Default generation follows the current-only policy in `APEX_SETTINGS_COMPATIBILITY.md`.
  The version footer is advisory and does not gate reset operations.

### September 30, 2026 review

The installed Steam J44 / `v3.0.2.44` / Build `25522636` uses
`EAAntiCheat.GameServiceLauncher.exe -steam`; Steam metadata still enables custom
launch arguments. The 17 managed groups cover 22 parameter names. All names remain
present, and the 12 managed ConVars retain their J28 registration defaults, flags,
help and declared bounds. This does not verify every parameter's in-game effect.
`-high` still lacks a confirmed consumer, and `mat_letterbox_aspect_goal` retains
its existing development-only flag; neither is a newly established J44 regression.

`reticle_color` is still registered. On 2026-10-01 the user confirmed on the
current Steam client that the hyphenated launch value produces a usable
transparent reticle. This confirms the Steam launch/effect path only; it does
not verify EA or other Apex settings. The current color callback converts floats to int32 before its final RGB bounds handling;
those bounds alone do not prove that the oversized legacy value is newly rejected.
Do not claim that Javelin blocked the option, remove it, or substitute another
oversized value without reproducing the behavior. Serialization/readback tests do
not establish compatibility for other settings. The exact Steam J44 build is
labeled as statically reviewed in the launch footer; configuration footers remain unverified.
The current real-device experiment emits the hyphenated RGB syntax: Steam uses
quotes around the value, while EA keeps the historical unquoted form. The
space-separated spelling remains readable for comparison and rollback.

A deeper check of the current equal-channel path found no upper clamp in its
HSV helper. An independent SSE reproduction, after successful RGB parsing and
under default masked-exception/rounding conditions, produces RGB zero from the
legacy oversized input; ordinary zero is raised to 128. A traced palette reader
normalizes that zero without raising it again. The palette's fourth integer is
an override-enabled flag, not alpha. Old J57 menu scripts already imposed input
and brightness limits, but no comparable old native callback body was retained.
These findings do not establish a newly added clamp or the final transparency.

Startup repair now detects the anti-cheat generation per install: Javelin
installations are checked through `EAAntiCheatService` and repaired with the
bundled `EAAntiCheat.Installer.exe --noui --install --read-cfg` (the Steam
install-script command), while EAC checks, logs and driver handling apply only to
EAC installations. This is not a diagnosis of the reported reticle issue. The local EA installation remains J57, so this review
does not establish EA J44 compatibility.

### October 4, 2026 J58 launch check

The local Steam installation is now Build `25666084` / `v3.0.2.58`, exact build
`R5pc_r5-301_J58_CL11595978_FSv30_1_EX_2026_10_01_16_15`. A read-only binary
token check found all 22 currently managed launch parameter names, including the
hyphenated `reticle_color` form, letterbox pair, FPS/display options, Miles
options, and window/input flags. The old retired flags remain absent as expected.
This promotes J58 to the launch-only static-review label; it does not verify
every video/game setting or the in-game effect of every launch parameter.

### October 6, 2026 Apex status policy

Apex version status is build-level across the launch options, video
configuration, and game settings pages. After Apex exited, the complete
configuration catalog, settings catalog, and Steam/EA fixture read/write,
reopen, and reset gate passed 47/47 tests for Steam J58. The exact J58 build is
now in the runtime verified-build list, so all three Apex pages show the same
“verified” status. This is static/catalog and file-round-trip evidence, not a
claim that every in-game effect has been manually confirmed; EA J57 is not
promoted by this result. PUBG retains its separate launch-partial label.

### November 3, 2026 J65 launch check

The local Steam installation is now Build `25682878` / `v3.0.3.65`, exact build
`R5pc_r5-301_J65_CL11630615_FSv30_1_2026_10_02_09_54`. A read-only catalog and
binary check found the same 18 declared launch parameters and current
hyphenated `reticle_color` form; all managed ConVar-backed values are still
registered, and the managed engine flags remain launcher/parser strings without
ConVar registrations. The catalog-only mouse-sensitivity constants in the
product source already match the implementation. This is a launch/static
review; it does not promote J65 to the build-level verified list because the
current evidence has not yet repeated the complete J58 write/readback gate.

### November 4, 2026 J24 launch check

The local Steam installation is now Build `26174491` / `v3.0.4.24` on the
FSv31_0 branch (a main-branch jump from J65's FSv30_1). A read-only catalog
and binary check found the same 18 declared launch parameters, the current
hyphenated `reticle_color` form, and all managed ConVar-backed values still
registered. The managed engine flags remain launcher/parser strings without
ConVar registrations. Product data and the verified-build list remain
unchanged; J58 is still the latest fully gated build.

### November 30, 2026 J40 launch check

The local Steam installation is now `v3.0.2.40`, exact
`R5pc_r5-310_J40_CL11775409_FSv31_0_2026_11_18_15_07` on the FSv31_0 branch.
The 18 declared launch parameters are unchanged from J24 and none of the four
new or five changed ConVar registrations is a managed launch value. The complete
`npm run test:apex-video-native` gate passed (47/47), so J40 joins the
build-level verified list.

## PUBG

- Graphics aliases serialize to one canonical token; conflicting graphics or
  window selections remain custom rather than assuming precedence.
- Windowed mode emits `-windowed`; existing `-window` and
  `-force-feature-level-11-0` text remain custom.
- Incomplete resolution/mouse groups, quoted values and unknown arguments survive
  the read/apply round trip. A refresh-rate request is not an FPS cap.
- Skip-intro behavior renames the Movies folder without consuming user-supplied
  `-nosplash` or `+noIntroCinematics` launch text.
- Saving a value does not establish its in-game effect; the UI keeps that warning.
- The October 8, 2026 read-only recheck covers installed Steam Build `25744443`,
  `TslGame.exe` SHA-256
  `246a5ccffe33775e410fed7ebc4c5b868c4081aa8a703426cfb32eb909b2b9f5`. Help text
  still names `-fullscreen`, the DX12 fallback, and the RHI/SM mutual-exclusion
  diagnostics. It does not recover the Shipping parser, value conversion,
  precedence, or any in-game effect. Build `25449918` evidence is historical.

## Tests and project boundary

Product regression tests cover catalog identity, serialization, custom-text
preservation and fresh-store readback. External analysis materials and detailed
reports belong to their own projects, not this repository. Historical parameter
changes are documentation only.
