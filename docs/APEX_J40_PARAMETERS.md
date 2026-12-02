# Apex J40 参数与变更

## 版本

- 构建：`R5pc_r5-310_J40_CL11775409_FSv31_0_2026_11_18_15_07`
- 版本：`v3.0.2.40`
- SHA-256：`b2c51486de6e05f0a55ac9882e1db9ef14b60468ab1aa5055552938caa30a5a0`
- 对照：J24 / `v3.0.4.24` / `903b3244ea8e022e5a320f5bf4b1fffb1de871f8b2c301d608d39e3832ed661e`

## 统计

| 项目 | J24 | J40 |
|---|---:|---:|
| ConVar 注册 | 3772 | 3776 |
| 有下限/上限 | 72 / 79 | 72 / 79 |
| 模板默认值 | 148 / 35 | 148 / 35 |
| mxtools 控件 / 存储键 | 133 / 136 | 133 / 136 |
| 启动参数 / 画面字段 / 键位 | 18 / 42 / 108 | 18 / 42 / 108 |

## 相对 J24 的变化

新增 4 条，移除 0 条，字段变化 5 条。

| 变化 | 参数 | 默认值 | 范围 | flags |
|---|---|---:|---|---:|
| 新增 | `paks_allow_async_inserts_on_allowed_states` | 1 |  | 0x2 |
| 新增 | `reassert_akimbo_state_on_activate` | 1 |  | 0x2 |
| 新增 | `sv_aimassist_exp` | 0 |  | 0x2002 |
| 新增 | `valve_relay_id_max_size` | 4096 |  | 0x2 |
| flags | `mtx_recommendations_cache_max_age_seconds` | 604800 |  | 0x2 → 0x2002 |
| flags | `mtx_recommendations_enabled` | 0 |  | 0x2 → 0x2002 |
| flags | `mtx_recommendations_retries` | 1 |  | 0x2 → 0x2002 |
| flags | `mtx_recommendations_shop_ordering_cache_enabled` | 1 |  | 0x2 → 0x2002 |
| 默认值 | `net_protocol_increment` | 71 → 73 |  | 0x2 |

mxtools 校对：以上 9 条均不在现有 136 个存储键中；现有 136 条已恢复键的默认值、范围、flags 未变化。无需修改 mxtools。

## 全量参数

以下为 J40 注册的 3776 个 ConVar；空值表示静态注册中没有该项。

| 参数 | 默认值 | 下限 | 上限 | flags | help |
|---|---:|---:|---:|---:|---|
| `use_no_interp_frames` | 1 |  |  | 2 |  |
| `nointerp_subframe_debug` | 0 |  |  | 2 |  |
| `coll_use_bolt_size` | 1 |  |  | 8194 |  |
| `studiobonecache_unlimited` | 1 |  |  | 8194 |  |
| `BlendBonesMode` | 2 |  |  | 8194 |  |
| `r_visambient` | 0 |  |  | 2 |  |
| `r_visambient_point` | 0 |  |  | 2 |  |
| `r_visambient_orig` | 0 |  |  | 2 |  |
| `r_vissky_cone` | 0 |  |  | 2 |  |
| `r_vissun_transitions` | 0 |  |  | 2 | bool |
| `r_drawstaticlight` | 0 |  |  | 16384 |  |
| `r_drawdlights` | 0 |  |  | 16384 |  |
| `r_drawlightinfo` | 0 |  |  | 16384 |  |
| `r_drawlightdist` | 4000 |  |  | 16384 |  |
| `r_drawlight_simple` | 0 |  |  | 16384 | bool |
| `r_drawlight_ztest` | 1 |  |  | 16384 | bool |
| `r_brushmodel_create_all_render_batches` | 1 |  |  | 2 |  |
| `translucent_brushmodel_colors` | 1 |  |  | 8194 |  |
| `brushmodel_colors` | 0 |  |  | 24576 |  |
| `building_cubemaps` | 0 |  |  | 16384 |  |
| `mat_envmap_capture_res` | 512 |  |  | 2 |  |
| `mat_envmap_output_res` | 256 |  |  | 2 |  |
| `buildcubemaps_pvs_start_early` | 1 |  |  | 16384 |  |
| `buildcubemaps_async` | 1 |  |  | 16384 |  |
| `buildcubemaps_first_pass_behavior` | 1 |  |  | 16384 |  |
| `buildcubemaps_default_cubemap` | engine/default_cubemap |  |  | 16384 |  |
| `buildcubemaps_single_step` | 0 |  |  | 16384 |  |
| `buildcubemaps_index` | -1 |  |  | 16384 |  |
| `buildcubemaps_preconvolve` | 1 |  |  | 16384 |  |
| `ui_loadingscreen_fadeout_time` | 1.0 |  |  | 2 |  |
| `mat_colorcorrection` | 1 |  |  | 16386 |  |
| `mat_colcorrection_disableentities` | 0 |  |  | 2 |  |
| `mat_colcorrection_editor` | 0 |  |  | 2 |  |
| `enable_debug_overlays` | 1 |  |  | 16388 |  |
| `debug_debug_overlay` | 0 |  |  | 16388 |  |
| `r_decal_drawclipped` | 0 |  |  | 16384 |  |
| `r_decal_cull_stretch_limit` | 0.707 |  |  | 16384 |  |
| `budget_animationOverlayEntities` | 260 |  |  | 2 |  |
| `budget_animatingEntities` | 6000 |  |  | 2 |  |
| `budget_combatCharEntities` | 200 |  |  | 2 |  |
| `budget_weaponEntities` | 1500 |  |  | 2 |  |
| `budget_ziplineInitialEntities` | 100 |  |  | 2 |  |
| `budget_ziplineGrowCount` | 100 |  |  | 2 |  |
| `budget_ziplineMaxEntitiesEver` | 1000 |  |  | 2 |  |
| `cl_mute_toggle_to_default` | 1 |  |  | 2 |  |
| `dlight_early_clear` | 1 |  |  | 2 |  |
| `dlight_default_falloff` | 0.3 |  |  | 2 |  |
| `debug_map_crc` | 0 |  |  | 2 |  |
| `cl_clock_correction_ahead_correct_interval` | 20 |  |  | 16384 |  |
| `cl_clock_correction_behind_correct_interval` | 200 |  |  | 16384 |  |
| `clock_showdebuginfo` | 0 |  |  | 2 |  |
| `clock_showcorrections` | 0 |  |  | 2 |  |
| `clock_bias_mp` | -18.0 |  |  | 2 |  |
| `clock_bias_sp` | -2.0 |  |  | 2 |  |
| `server_concommands_allways_network` | 1 |  |  | 2 |  |
| `concommands_exec_sanitize` | 0 |  |  | 2 |  |
| `timeout` | 30 |  |  | 2 |  |
| `timeout_during_load` | 120 |  |  | 2 |  |
| `timeout_waiting_for_fully_connected` | 60 |  |  | 2 |  |
| `reconnect_timeout` | 300 |  |  | 2 |  |
| `usercmd_frametime_min` | 0.002857 |  |  | 8194 |  |
| `usercmd_frametime_max` | 0.100 |  |  | 8194 |  |
| `usercmd_frametime_min_observer` | 0.05 |  |  | 8194 |  |
| `usercmd_frametime_min_lobby` | 0.0166 |  |  | 8194 |  |
| `con_timestamp` | 0 |  |  | 2 |  |
| `slowconsolelog_old_logic` | 0 |  |  | 2 |  |
| `dtwatchent` | -1 |  |  | 2 |  |
| `dtwatchvar` |  |  |  | 2 |  |
| `dtwatchclass` |  |  |  | 2 |  |
| `dtwatchencode` | 1 |  |  | 2 |  |
| `dtwatchdecode` | 1 |  |  | 2 |  |
| `net_sendFloatDeltas` | 1 |  |  | 2 |  |
| `net_recv_watchEnt` | -1 |  |  | 2 |  |
| `net_recv_watchField1` |  |  |  | 2 |  |
| `net_recv_watchField2` |  |  |  | 2 |  |
| `net_recv_dumpNetworkedChangesOnEntCreate` | 0 |  |  | 2 |  |
| `net_skipUnnecessaryDeltas` | 1 |  |  | 2 |  |
| `net_createUndoDeltas` | 1 |  |  | 2 |  |
| `net_showUndoDeltas` | 0 |  |  | 2 |  |
| `net_printUnnecessaryDeltas` | 0 |  |  | 2 |  |
| `net_forceUnnecessaryUndoDeltas` | 0 |  |  | 2 |  |
| `net_dumpChangesPrecise` | 0 |  |  | 2 |  |
| `sv_compressTimeVals` | 1 |  |  | 2 |  |
| `sv_compressTimeValEpsilon` | 0.0005 |  |  | 2 |  |
| `r_aspectratio` | 0 |  |  | 2 |  |
| `cl_loadStaticPropsInJob` | 0 |  |  | 2 |  |
| `mat_new_sky_ambient_adjustment` | 0.65 |  |  | 16384 |  |
| `vgui_simulate_during_bone_setup` | 1 |  |  | 2 |  |
| `r_drawworld` | 3 |  |  | 1073758208 |  |
| `r_cullshadowworldmeshes` | 1 |  |  | 2 |  |
| `r_drawworld_color_bindless` | 1 |  |  | 1073741824 |  |
| `r_drawworld_depth_bindless` | 1 |  |  | 1073741824 |  |
| `mat_surfaceid` | 0 |  |  | 16384 |  |
| `mat_surfacemat` | 0 |  |  | 16384 |  |
| `mat_surfacefilter` |  |  |  | 16384 |  |
| `mat_skipid` | -1 |  |  | 16384 |  |
| `r_cull_world_meshes_by_distance` | 1 |  |  | 2 |  |
| `r_cull_decal_distance_factor` | 1.0 |  |  | 2 |  |
| `shader_lod_world_mesh_scaled_dist` | 4000 |  |  | 2 |  |
| `hostname` |  |  |  | 524288 |  |
| `host_map` |  |  |  | 524288 |  |
| `voice_recordtofile` | 0 |  |  | 524288 |  |
| `sv_loadMapModelEarly` | 0 |  |  | 2 |  |
| `unload_server_temp_pak` | 1 |  |  | 2 |  |
| `host_hasIrreversibleShutdown` | 1 |  |  | 2 |  |
| `sv_watchdogTimer` | 20 |  |  | 2 |  |
| `sv_writePersistenceOnShutdown` | 1 |  |  | 2 |  |
| `input_only_allow_client` | 0 |  |  | 16384 |  |
| `bind_exec_sanitize` | 1 |  |  | 2 |  |
| `rprof_no_devnet` | 0 |  |  | 1073741824 |  |
| `cheaptrack_button_combo` | 0 |  |  | 1073741824 |  |
| `r_lod` | -1 |  |  | 2 |  |
| `r_lightprobe_force_trans_dist` | 2000 |  |  | 2 |  |
| `r_rootlod` | 0 | 0 | 2 | 75497474 |  |
| `r_skip_baked_lights_if_strict_realtime` | 1 |  |  | 2 |  |
| `r_drawentities` | 1 |  |  | 16384 |  |
| `multiplay_serverid` |  |  |  | 8194 |  |
| `match_jip` | 0 |  |  | 8194 |  |
| `serverFilter` |  |  |  | 524288 |  |
| `match_dir` |  |  |  | 2 |  |
| `match_enabled` | 1 |  |  | 2 |  |
| `match_updateRate` | 30 |  |  | 2 |  |
| `match_updateNotableRate` | 5 |  |  | 2 |  |
| `match_emptyUpdateRate` | 30 |  |  | 2 |  |
| `match_allowMapRotationPreloading` | 1 |  |  | 524288 |  |
| `match_fakePort` | -1 |  |  | 2 |  |
| `match_fakeS2SPort` | -1 |  |  | 2 |  |
| `match_forcePostMatchSurvey` | 0 |  |  | 8194 |  |
| `match_defaultMap_party` | mp_lobby |  |  | 2 |  |
| `match_ezlaunch` | 0 |  |  | 512 |  |
| `match_connect` | 1 |  |  | 2 |  |
| `match_rankedMaxPing` | 200 |  |  | 8194 |  |
| `match_displayDatacenter` | 0 |  |  | 2 |  |
| `match_datacenter` | west us |  |  | 532480 |  |
| `match_myDatacenter` |  |  |  | 2148008448 |  |
| `match_myRankedDatacenter` |  |  |  | 524800 |  |
| `match_myBestDatacenter` |  |  |  | 524800 |  |
| `match_searchInterval` | 2 |  |  | 524288 |  |
| `match_verbosePrintsInterval` | 60 |  |  | 2 |  |
| `match_teamNoFill` | 0 |  |  | 524800 |  |
| `match_playlist` |  |  |  | 524800 |  |
| `match_roleToken` |  |  |  | 524800 |  |
| `match_goodReputation` | 1 |  |  | 514 |  |
| `net_minimumPacketLossDC` | 100 |  |  | 512 |  |
| `match_skipRedundantServerResets` | 1 |  |  | 2 |  |
| `match_resetPlaylistBetweenMatches` | 1 |  |  | 2 |  |
| `match_visiblePlaylists` |  |  |  | 8194 |  |
| `match_precachemap` | 1 |  |  | 8194 |  |
| `match_precachemapOnMismatch` | 1 |  |  | 524288 |  |
| `matchmake_from_match_enabled` | 1 |  |  | 8194 |  |
| `matchSquadRequeue_enabled` | 1 |  |  | 8194 |  |
| `matchSquadRequeue_timeLimit` | 20.0 |  |  | 8194 |  |
| `matchRequeue_leaveGraceTime` | 5.0 |  |  | 2 |  |
| `matchRequeue_check_chat_rule` | 1 |  |  | 8194 |  |
| `match_checkSearchPlaylistChanged` | 1 |  |  | 2 |  |
| `match_trackMMR` | 1 |  |  | 524288 |  |
| `match_searching` | 0 |  |  | 524800 |  |
| `match_partySub` |  |  |  | 512 |  |
| `match_partySize` |  |  |  | 512 |  |
| `match_partyChangeNum` |  |  |  | 512 |  |
| `ping_qos_units` | 32 |  |  | 2 |  |
| `ping_minSentForChoice` | 10 |  |  | 2 |  |
| `ping_usePacketLoss` | 1 |  |  | 2 |  |
| `match_dumpSearchResults` | 0 |  |  | 2 |  |
| `match_backoutslow` | 0 |  |  | 2 |  |
| `rppMatchMaking_disablePlaylistOverride` | 0 |  |  | 34 |  |
| `newPlayerMatchMaking_disablePlaylistOverride` | 0 |  |  | 34 |  |
| `persistence_hostname` |  |  |  | 524320 |  |
| `persistenceDef_hostname` |  |  |  | 524320 |  |
| `matchmaking_hostname` |  |  |  | 524320 |  |
| `skill_hostname` |  |  |  | 524320 |  |
| `stats_hostname` |  |  |  | 524320 |  |
| `staticfile_hostname` |  |  |  | 524320 |  |
| `botprofile_hostname` |  |  |  | 524320 |  |
| `users_hostname` |  |  |  | 524320 |  |
| `speechtotexttoken_hostname` |  |  |  | 524320 |  |
| `pil_hostname` |  |  |  | 524320 |  |
| `anticheat_hostname` |  |  |  | 524320 |  |
| `eadpAuth_hostname` |  |  |  | 524320 |  |
| `eadpFriends_hostname` |  |  |  | 524320 |  |
| `eadpRtm_hostname` |  |  |  | 524320 |  |
| `eadpGroups_hostname` |  |  |  | 524320 |  |
| `eadpSearch_hostname` |  |  |  | 524320 |  |
| `eadpCodeRedemption_hostname` |  |  |  | 524320 |  |
| `eadpUM_hostname` |  |  |  | 524320 |  |
| `customMatchPub_hostname` |  |  |  | 524320 |  |
| `cupsPub_hostname` |  |  |  | 524320 |  |
| `match_publicIp` |  |  |  | 2 |  |
| `match_maxPingsSent` | 50 |  |  | 2 |  |
| `match_pingWaveInterval` | 0.2 |  |  | 2 |  |
| `match_backingOutMaxTimeToWait` | 60 |  |  | 2 |  |
| `mp_allowed` | -1 |  |  | 2 |  |
| `mp_permission_requestInterval` | 30 |  |  | 2 |  |
| `mp_permission_rerequestInterval` | 21600 |  |  | 2 |  |
| `mp_accountLink_requestInterval` | 3 |  |  | 2 |  |
| `mp_disconnect_multipleLoginLobby` | 1 |  |  | 2 |  |
| `rspn_motd` |  |  |  | 2 |  |
| `ping_sendToStryderInterval` | 3600 |  |  | 2 |  |
| `ping_drmMaxPing` | 250 |  |  | 2 |  |
| `match_privateMatchListWithStryder` | 1 |  |  | 2 |  |
| `sv_partyFiringRangeJIPAllowed` | 1 |  |  | 8194 |  |
| `match_forceVerboseSearches` | 0 |  |  | 2 |  |
| `StryderUseClientJwt` | 1 |  |  | 2 |  |
| `match_myTeam` | 0 |  |  | 512 |  |
| `allow_gamemode_dvs_adjustment_on_pc` | 0 |  |  | 16384 |  |
| `allow_gamemode_dvs_adjustment_without_aa` | 0 |  |  | 16384 |  |
| `r_norefresh` | 0 |  |  | 2 |  |
| `r_decals` | 256 | 0 | 256 | 1073741824 |  |
| `r_lightmap` | -1 |  |  | 8404992 |  |
| `r_lightstyle` | -1 |  |  | 8404992 |  |
| `r_dynamic` | 1 |  |  | 524288 |  |
| `mat_norendering` | 0 |  |  | 16384 |  |
| `mat_fastspecular` | 1 |  |  | 2 |  |
| `mat_fullbright` | 0 |  |  | 16384 |  |
| `r_drawbrushmodels` | 1 |  |  | 16384 |  |
| `shadow_enable` | 1 |  |  | 1073741824 |  |
| `shadow_capable` | 1 |  |  | 2 |  |
| `light_maxcone` | 85 |  |  | 2 |  |
| `mod_irradiance_volume_quality` | 0 |  |  | 1073741824 |  |
| `sv_use_real_model_always` | 0 |  |  | 2 |  |
| `sv_dumpstringtables` | 0 |  |  | 16384 |  |
| `stringtable_compress` | 1 |  |  | 2 |  |
| `netchan_stats_window_time` | 3 |  |  | 2 |  |
| `net_recentWindowTime` | 4.0 |  |  | 2 |  |
| `net_trackEnt_bandwidthFrame` | 0 |  |  | 2 |  |
| `net_showudp` | 0 |  |  | 524288 |  |
| `net_showudp_oob` | 0 |  |  | 524288 |  |
| `net_showudp_remoteonly` | 0 |  |  | 524288 |  |
| `net_showmsg` | 0 |  |  | 2 |  |
| `net_blockmsg` | 0 |  |  | 16384 |  |
| `net_showfragments` | 0 |  |  | 2 |  |
| `net_showdrop` | 0 |  |  | 2 |  |
| `net_chokeloop` | 1 |  |  | 2 |  |
| `net_maxcleartime` | 4.0 |  |  | 2 |  |
| `net_timeoutUsesLastReadTime` | 1 |  |  | 2 |  |
| `net_clearReliableDataOnReset` | 0 |  |  | 2 |  |
| `net_warnGapTime` | 0.4 |  |  | 2 |  |
| `net_maxAccumulatedClearTimeBalance` | 0.5 |  |  | 2 |  |
| `net_showpacketflagerrors` | 1 |  |  | 524288 |  |
| `net_trackerWarningInterval` | 5 |  |  | 2 |  |
| `net_forcetimeout` | 0 |  |  | 16384 |  |
| `net_minConnectionTimeForSpam` | 10 |  |  | 2 |  |
| `net_recentNetworkGapWindow` | 2.0 |  |  | 2 |  |
| `net_recentNetworkGapsNeeded` | 2 |  |  | 2 |  |
| `net_datablock_debugSender` | 0 |  |  | 2 |  |
| `net_datablock_debugReceiver` | 0 |  |  | 2 |  |
| `net_datablock_dumpBlocks` | 0 |  |  | 2 |  |
| `net_datablock_printSummaries` | 1 |  |  | 2 |  |
| `net_datablock_longSendTime` | 10 |  |  | 2 |  |
| `net_datablock_qos_enabled` | 1 |  |  | 2 |  |
| `net_datablock_qos_rateMin` | 20480 |  |  | 2 |  |
| `net_datablock_qos_rateMax` | 1048576 |  |  | 2 |  |
| `net_datablock_qos_budgetRollover` | 0 |  |  | 2 |  |
| `net_datablock_minResendInterval` | 0.1 |  |  | 2 |  |
| `net_datablock_slowRate` | 64000 |  |  | 2 |  |
| `net_datablock_fastRate` | 128000 |  |  | 2 |  |
| `net_datablock_networkLossForSlowSpeed` | 0.1 |  |  | 2 |  |
| `net_datablock_resendRateForSlowSpeed` | 3 |  |  | 2 |  |
| `net_compressDataBlock` | 1 |  |  | 2 |  |
| `net_printCompression` | 1 |  |  | 2 |  |
| `net_encrypt_dtls` | 1 |  |  | 34 |  |
| `net_encrypt_dtls_hkdf` | 1 |  |  | 34 |  |
| `net_encrypt_dtls_time` | 3 |  |  | 34 |  |
| `net_encrypt_multiKey` | 1 |  |  | 34 |  |
| `net_encrypt_debug` | 0 |  |  | 34 |  |
| `net_encrypt_copyCtx` | 1 |  |  | 34 |  |
| `net_async_sendto` | 0 |  |  | 2 |  |
| `net_showsplits` | 0 |  |  | 524288 |  |
| `net_splitrateDefaultSP` | 10000 |  |  | 524288 |  |
| `net_splitrateDefaultMP` | 3 |  |  | 524288 |  |
| `net_splitrate` | 3 |  |  | 524288 |  |
| `net_showsendrecv` | 0 |  |  | 2 |  |
| `net_queuedPackets_debug` | 0 |  |  | 2 |  |
| `net_queuedPackets_force` | 0 |  |  | 2 |  |
| `net_queuedPackets_printThreshold` | 5 |  |  | 2 |  |
| `net_warnAboutSocketReadGaps` | 0.200 |  |  | 2 |  |
| `net_portTryMax` | 64 |  |  | 2 |  |
| `ip` | localhost |  |  | 524288 |  |
| `multiplay_ip` |  |  |  | 34 |  |
| `net_wifi` | -1 |  |  | 524800 |  |
| `clientport` | 0 |  |  | 524288 |  |
| `clientQoSport` | -1 |  |  | 524288 |  |
| `net_showFailedAuth` | 1 |  |  | 2 |  |
| `net_usesocketsforloopback` | 0 |  |  | 2 |  |
| `voice_xsend_debug` | 0 |  |  | 2 |  |
| `net_bindToSpecificAddress` | 0 |  |  | 524288 |  |
| `net_autoUnthrottle` | 0 |  |  | 2 |  |
| `net_verifyEncryption` | 0 |  |  | 2 |  |
| `net_tamperPackets` | 0 |  |  | 2 |  |
| `net_maxRecvCall` | 1000 |  |  | 524288 |  |
| `net_maxRecvPacket` | 10000 |  |  | 524288 |  |
| `net_recvBufferSizeOverride` | 0 |  |  | 524288 |  |
| `net_processSocketStats_trigger` | -1 |  |  | 2 |  |
| `net_compressAlgorithm` | 9 |  |  | 2 |  |
| `net_compressAlgorithmOptim` | 4 |  |  | 2 |  |
| `net_sendtoInJob` | 1 |  |  | 2 |  |
| `net_queuedPackets_SkipSmallSleeps` | 2 |  |  | 2 |  |
| `net_queuedPackets_PrintOversleeps` | 0 |  |  | 2 |  |
| `net_queuedPackets_emptyQueueSleep` | 10 |  |  | 524288 |  |
| `paused` | 0 |  |  | 8194 |  |
| `pause_ui` | 0 |  |  | 8194 |  |
| `miles_server_sounds_print` | 0 |  |  | 2 |  |
| `VoiceDataFromCommunityOnlyInLobby` | 1 |  |  | 2 |  |
| `voice_enabled` | 1 |  |  | 16777216 |  |
| `VoiceNeedsReset` | 0 |  |  | 2 |  |
| `voice_input_device` |  |  |  | 128 |  |
| `voice_wasapi` | 1 |  |  | 2 |  |
| `VoiceChatMode` | 0 |  |  | 128 |  |
| `StreamMicDisabled` | 0 |  |  | 2 |  |
| `voice_always_monitored` | 1 |  |  | 2 |  |
| `voice_vox` | 1 |  | 1 | 128 |  |
| `voice_peak_amplitude` | 0 |  |  | 2 |  |
| `voice_quiet_threshold` | 1300 |  |  | 16777216 |  |
| `voice_quiet_window` | 40 |  |  | 2 |  |
| `voice_threshold_delay` | 0.3 |  |  | 2 |  |
| `voice_scale` | 1 |  |  | 128 |  |
| `voice_loopback` | 0 |  |  | 512 |  |
| `voice_profile` | 0 |  |  | 2 |  |
| `voice_showchannels` | 0 |  |  | 2 |  |
| `voice_showincoming` | 0 |  |  | 2 |  |
| `speechtotext_audioenabled` | 0 |  |  | 2 |  |
| `cl_voice_lvl_blocks` | 30 |  |  | 2 | int 1 200 |
| `cl_voice_lvl_samples_per_block` | 500 |  |  | 2 | int 1 10000 |
| `cl_voiceout_normalize` | 1 |  |  | 2 | bool |
| `cl_voiceout_normalize_target` | -3 |  |  | 2 | float -96 0 |
| `cl_voiceout_normalize_db_increase_per_sec` | 18 |  |  | 2 | float 0 1000 |
| `cl_voiceout_normalize_db_decrease_per_sec` | 240 |  |  | 2 | float 0 1000 |
| `cl_voiceout_normalize_min_gain` | -28 |  |  | 2 | float -96 0 |
| `cl_voiceout_normalize_min_boost` | 0 |  |  | 2 | float -96 96 |
| `cl_voiceout_normalize_max_boost` | 24 |  |  | 2 | float 0 96 |
| `cl_voiceout_normalize_rms_tweak` | 0.2 |  |  | 2 | float 0 1 |
| `cl_voiceout_normalize_attack` | 900 |  |  | 2 | float 0 1000 |
| `cl_voiceout_normalize_release` | 6 |  |  | 2 | float 0 1000 |
| `cl_voiceout_normalize_attenuate_on_clip` | 0 |  |  | 2 | float 0 60 |
| `cl_voicein_normalize` | 0 |  |  | 2 | bool |
| `cl_voicein_normalize_target` | -3 |  |  | 2 | float -96 0 |
| `cl_voicein_normalize_db_increase_per_sec` | 18 |  |  | 2 | float 0 1000 |
| `cl_voicein_normalize_db_decrease_per_sec` | 240 |  |  | 2 | float 0 1000 |
| `cl_voicein_normalize_min_gain` | -28 |  |  | 2 | float -96 0 |
| `cl_voicein_normalize_min_boost` | 0 |  |  | 2 | float -96 96 |
| `cl_voicein_normalize_max_boost` | 24 |  |  | 2 | float 0 96 |
| `cl_voicein_normalize_rms_tweak` | 0.2 |  |  | 2 | float 0 1 |
| `cl_voicein_normalize_attack` | 900 |  |  | 2 | float 0 1000 |
| `cl_voicein_normalize_release` | 6 |  |  | 2 | float 0 1000 |
| `cl_voicein_normalize_attenuate_on_clip` | 6 |  |  | 2 | float 0 60 |
| `opus_bitrate` | 32000 |  |  | 2 |  |
| `opus_vbr` | 1 |  |  | 2 |  |
| `opus_complexity` | 0 |  |  | 2 |  |
| `cups_enabled` | 1 |  |  | 8194 |  |
| `cups_has_post_match` | 1 |  |  | 8194 |  |
| `cups_has_match_history` | 1 |  |  | 8194 |  |
| `cups_leaderboardRequestCacheTimeout` | 1800.0 |  |  | 8194 |  |
| `cups_leaderboardRequestCacheLimit` | 128 |  |  | 8194 |  |
| `cups_debug` | 0 |  |  | 2 |  |
| `ranked_event_enabled` | 1 |  |  | 8194 |  |
| `ranked_event_trail_reward_enabled` | 1 |  |  | 8194 |  |
| `cups_check_activation_from_reveal` | 1 |  |  | 8194 |  |
| `ranked_event_leaderboard_hard_pick_duration` | 43200 |  |  | 8194 |  |
| `ranked_event_entry_cost_disabled` | 1 |  |  | 8194 |  |
| `ranked_event_loss_forgiveness_disabled` | 1 |  |  | 8194 |  |
| `micro_event_enabled` | 0 |  |  | 8194 |  |
| `customMatch_enabled` | 1 |  |  | 8194 |  |
| `customMatch_public_enabled` | 1 |  |  | 8194 |  |
| `customMatch_forceSpecialAccess` | 0 |  |  | 8194 |  |
| `customMatch_forceHiddenPlaylistAccess` | 0 |  |  | 8194 |  |
| `customMatch_channel` |  |  |  | 2 |  |
| `customMatchChannel_hostname` |  |  |  | 34 |  |
| `customMatch_playerToken` |  |  |  | 2 |  |
| `customMatch_liveapi` | 1 |  |  | 8194 |  |
| `customMatch_fastStart` | 1 |  |  | 8194 |  |
| `customMatch_fillBotsMode` | 0 |  |  | 524288 |  |
| `customMatch_allowBanningLegends` | 1 |  |  | 524288 |  |
| `customMatch_bannedLegends` |  |  |  | 532480 |  |
| `customMatch_startMatchmakingDelay` | 5 |  |  | 2 |  |
| `customMatch_hasMultiplePlayers` | 0 |  |  | 512 |  |
| `kepler_isEnabled` | 1 |  |  | 8194 |  |
| `kepler_hostname` |  |  |  | 524288 |  |
| `mtx_log_level` | 2 |  |  | 8194 |  |
| `mtx_digital_garments_enabled` | 1 |  |  | 8194 |  |
| `mtx_deathbox_aura_enabled` | 0 |  |  | 8194 |  |
| `mtx_wishlist_seeding_debug_enabled` | 0 |  |  | 2 |  |
| `mtx_old_twitch_drops_flow_enabled` | 1 |  |  | 2 |  |
| `mtx_svEdition` | 3100 |  |  | 8194 |  |
| `mtx_giftingEnabled` | 1 |  |  | 8194 |  |
| `mtx_battlepassGiftingEnabled` | 1 |  |  | 8194 |  |
| `mtx_giftingLimit` | 5 |  |  | 8194 |  |
| `mtx_giftingMinFriendshipInDays` | 14 |  |  | 8194 |  |
| `mtx_giftingMinAccountLevel` | 50 |  |  | 8194 |  |
| `mtx_giftingForce2FA` | 0 |  |  | 8194 |  |
| `mtx_purchaseBPLevelsWithLegendTokensEnabled` | 0 |  |  | 8194 |  |
| `mtx_purchaseBPLevelsWithLegendTokensMinLevel` | 1 |  |  | 8194 |  |
| `mtx_purchaseBPLevelsWithLegendTokensLimit` | 20 |  |  | 8194 |  |
| `mtx_purchaseBPLevelsWithLegendTokensStartDaysOffset` | 10 |  |  | 8194 |  |
| `mtx_purchaseBPLevelsWithLegendTokensEndDaysOffset` | 10 |  |  | 8194 |  |
| `mtx_BPLevelDefaultPrice` | 150 |  |  | 8194 |  |
| `mtx_gifting_notifications_enabled` | 1 |  |  | 2 |  |
| `mtx_containerExpireAfterDays` | 30 |  |  | 8194 |  |
| `mtx_progression_modifier_dev_boosts_enabled` | 0 |  |  | 8194 |  |
| `mtx_allow_pending_grants_for_item_ownership` | 1 |  |  | 8194 |  |
| `mtx_userInfo_canQueue` | 1 |  |  | 2 |  |
| `mtx_userInfo_maxDelay` | 10 |  |  | 2 |  |
| `mtx_userInfo_sendInMatch` | 0 |  |  | 2 |  |
| `mtx_userInfo_matchDedisHaveUserInfo` | 0 |  |  | 8194 |  |
| `mtx_userInfo_assertOnMatchAccess` | 1 |  |  | 8194 |  |
| `mtx_get_smart_merchandising_data_enabled` | 1 |  |  | 2 |  |
| `mtx_mass_pack_opening_enabled` | 1 |  |  | 8194 |  |
| `mtx_mass_pack_opening_max_packs_to_open` | 50 |  |  | 8194 |  |
| `mtx_mass_pack_opening_max_wishlist_packs_to_open` | 25 |  |  | 8194 |  |
| `mtx_bonus_meter_enabled` | 1 |  |  | 8194 |  |
| `mtx_get_pack_preview_enabled` | 1 |  |  | 8194 |  |
| `mtx_first_time_ac_bonus_enabled` | 1 |  |  | 8194 |  |
| `mtx_useMarketplaceLocalization` | 1 |  |  | 2 |  |
| `mtx_allowPersistenceBadgeConversion` | 1 |  |  | 2 |  |
| `mtx_useClientContainersForEntitlementNotification` | 1 |  |  | 8194 |  |
| `mtx_get_user_segment_for_untrusted_players_enabled` | 1 |  |  | 2 |  |
| `mtx_untrusted_players_integration_segment_id` | 61031 |  |  | 8194 |  |
| `mtx_untrusted_players_production_segment_id` | 61030 |  |  | 8194 |  |
| `mtx_targeted_ads_production_segment_id` | 63726 |  |  | 2 |  |
| `mtx_targeted_ads_integration_segment_id` | 63723 |  |  | 2 |  |
| `mtx_segment_matching_int_endpoint` | segmentation-service-int.data.ea.com |  |  | 2 |  |
| `mtx_segment_matching_prod_endpoint` | segmentation-service-apex.data.ea.com |  |  | 2 |  |
| `mtx_get_user_segment_for_untrusted_players_max_retries` | 1 |  |  | 2 |  |
| `mtx_telem_OnDemandContainer` | 0 |  |  | 2 |  |
| `mtx_shopPersonalizationEnabled` | 1 |  |  | 8194 |  |
| `mtx_generatePartyDediConnectRprof` | 0 |  |  | 2 |  |
| `mtx_clawBackBattlePass` | 1 |  |  | 2 |  |
| `mtx_trackAutoOperationFailures` | 1 |  |  | 2 |  |
| `mtx_trackQueryGoalFailures` | 1 |  |  | 2 |  |
| `mtx_inventoryReadyCheckTimeSecondsForPin` | 30 |  |  | 2 |  |
| `mtx_offersReadyCheckTimeSecondsForPin` | 20 |  |  | 2 |  |
| `mtx_rewardSummarySequenceEnabled` | 1 |  |  | 2 |  |
| `mtx_rewardSummarySequenceDumpRProf` | 0 |  |  | 2 |  |
| `mtx_showEarnedRewards` | 1 |  |  | 2 |  |
| `mtx_showDebugTime` | 0 |  |  | 524288 |  |
| `mtx_wishlist_enabled` | 1 |  |  | 8194 |  |
| `mtx_pack_upgrade_enabled` | 1 |  |  | 8194 |  |
| `mtx_nx_end_of_service_warning` | 1 |  |  | 8194 |  |
| `mtx_writeContainersInUserInfo` | 1 |  |  | 8194 |  |
| `mtx_forceSendEntireInventoryDataBitfield` | 0 |  |  | 2 |  |
| `mtx_numInventoryItemsSendItemIndicesCutoff` | 750 |  |  | 2 |  |
| `mtx_sendInventoryOptimizationPinEventThreshold` | -1 |  |  | 2 |  |
| `mtx_getGlobalDiscountsMaxRetries` | 1 |  |  | 2 |  |
| `mtx_getGlobalDiscountsEnabled` | 1 |  |  | 2 |  |
| `mtx_dynamic_store_info_enabled` | 1 |  |  | 8194 |  |
| `mtx_dynamic_store_config_filename` |  |  |  | 8194 |  |
| `grx_hasUnknownItems` | 0 |  |  | 8194 |  |
| `mtx_scriptProcessNewOfferInIncrementalUpdate` | 1 |  |  | 2 |  |
| `mtx_recommendations_enabled` | 0 |  |  | 8194 |  |
| `mtx_recommendations_retries` | 1 |  |  | 8194 |  |
| `mtx_recommendations_shop_ordering_cache_enabled` | 1 |  |  | 8194 |  |
| `mtx_recommendations_cache_max_age_seconds` | 604800 |  |  | 8194 |  |
| `recommendations_hostname` |  |  |  | 2 |  |
| `mtx_trigger_message_enabled` | 0 |  |  | 8194 |  |
| `ranked_league_enabled` | 0 |  |  | 8194 |  |
| `ranked_league_deprecated_enabled` | 0 |  |  | 8194 |  |
| `bink_materials_enabled` | 1 |  |  | 2 |  |
| `chroma_enable` | 1 |  |  | 128 |  |
| `cl_flushentitypacket` | 0 |  |  | 16384 |  |
| `cl_doRecreateEnts` | 1 |  |  | 2 |  |
| `net_lerpFields` | 1 |  |  | 2 |  |
| `net_recv_dumpChanges` | 0 |  |  | 2 |  |
| `cl_postSnapshotTransitionBlockCount` | 20 |  |  | 2 |  |
| `cl_entCreateDeleteDebug` | 0 |  |  | 2 |  |
| `cl_disconnectOnTooManySnapshotFrames` | 0 |  |  | 2 |  |
| `net_ignoreAllSnapshots` | 0 |  |  | 2 |  |
| `net_pretendSnapshotArrayFull` | 0 |  |  | 2 |  |
| `net_showServerStruggle` | 1 |  |  | 2 |  |
| `net_recv_dumpNetworkedChangesOnNoDelta` | 0 |  |  | 2 |  |
| `recalculateOrigin_threaded_chunksize` | 50 |  |  | 2 |  |
| `sound_printloaderrors` | 1 |  |  | 2 |  |
| `cl_ignorepackets` | 0 |  |  | 16384 |  |
| `cl_playback_screenshots` | 0 |  |  | 2 |  |
| `cl_updaterate_mp` | 20 |  |  | 66050 |  |
| `cl_predict` | 1 |  |  | 512 |  |
| `cl_cmdbackup` | 2 |  |  | 2 |  |
| `cl_cmdFrametimes_print` | 0 |  |  | 2 |  |
| `cl_checkForFrametimeHitch` | 1 |  |  | 2 |  |
| `cl_checkForFrametimeHitch_thresh` | 3 |  |  | 2 |  |
| `locationInfo` |  |  |  | 528 |  |
| `locationInfo_nucleus` | ZZ |  |  | 528 |  |
| `twitch_prime_rewards` |  |  |  | 528 |  |
| `twitch_prime_fulfillmentToken` |  |  |  | 528 |  |
| `twitch_drops` |  |  |  | 528 |  |
| `twitch_drops_initialized` | 0 |  |  | 528 |  |
| `twitch_drops_simulate_failure` | 0 |  |  | 2 |  |
| `twitch_check_interval` | 3600 |  |  | 2 |  |
| `twitch_shouldQuery` | 1 |  |  | 2 |  |
| `dlight_overlay` | 0 |  |  | 16384 |  |
| `cl_noTimeoutLocalHost` | 1 |  |  | 2 |  |
| `net_showUserWarnings` | 1 |  |  | 2 |  |
| `net_highPacketLossThreshold` | 0.05 |  |  | 2 |  |
| `net_highPacketLatencyThreshold` | 0.200 |  |  | 2 |  |
| `net_netGraph2` | 0 |  |  | 1091043328 |  |
| `jpeg_quality` | 90 |  |  | 2 |  |
| `cl_retire_low_priority_lights` | 0 |  |  | 2 |  |
| `cl_ezlaunch_button` | 0 |  |  | 524304 |  |
| `cl_screenshotname` |  |  |  | 2 |  |
| `host_syncfps` | 0 |  |  | 2 |  |
| `dlight_enable` | 1 |  |  | 2 |  |
| `usercmd_byte_threshold` | 1024 |  |  | 2 |  |
| `cl_language` | english |  |  | 2 |  |
| `cl_is_softened_locale` | 0 |  |  | 524288 |  |
| `cl_useFutureSnapForEvents` | 0 |  |  | 2 |  |
| `cl_overrideEventTimes` | 0 |  |  | 2 |  |
| `entity_useNetworkFieldBuffer` | 1 |  |  | 4194306 |  |
| `deltaBuf_fullUpdateOnOverflow` | 0 |  |  | 2 |  |
| `deltaBuf_forceOverflow` | 0 |  |  | 2 |  |
| `deltaBuf_restrictSizePercent` | 100 |  |  | 2 |  |
| `deltaBuf_dump_includeFields` | 1 |  |  | 2 |  |
| `cl_replayDelayTolerance` | 4 |  |  | 2 |  |
| `client_script_compile_debug_dump_rprof` | 0 |  |  | 2 |  |
| `net_showLargeSnapshot` | 1 |  |  | 2 |  |
| `net_largeSnapshotThreshold` | 15000 |  |  | 2 |  |
| `cl_keepPersistentDataOnDisconnect` | 0 |  |  | 2 |  |
| `cl_forceAdjustTime` | 0 |  |  | 2 |  |
| `mp_countRRNobodyAsLobby` | 0 |  |  | 2 |  |
| `cl_resend` | 0.5 | 0.5 | 20 | 524288 |  |
| `cl_matchmaking_timeout` | 1 | 0.5 | 20000 | 524288 |  |
| `cl_ranked_reconnect_timeout` | 15 | 0.5 | 20000 | 524288 |  |
| `cl_resend_timeout` | 10 | 0.5 | 20000 | 524288 |  |
| `name` | unnamed |  |  | 1152 |  |
| `cl_ipgeo_country` |  |  |  | 512 |  |
| `autoConnect` | 0 |  |  | 524288 |  |
| `skipIntroVideos` | 0 |  |  | 2 |  |
| `platform_user_id` | 0 |  |  | 2 |  |
| `nucleus_id` | 0 |  |  | 512 |  |
| `nucleus_persona_id` | unknown |  |  | 512 |  |
| `player_tag` |  |  |  | 2 |  |
| `pin_plat_id` | 0 |  |  | 514 |  |
| `cl_interpolate` | 1.0f |  |  | 2 |  |
| `has_seasonal_video` | 0 |  |  | 524288 |  |
| `net_worldHitchSlopTime` | 0.031 |  |  | 2 |  |
| `net_printOutOfSnapshots` | 1 |  |  | 2 |  |
| `demo_autoRecord` | 1 |  |  | 2 |  |
| `demo_autoRecordName` | demo |  |  | 2 |  |
| `hasMic` | 0 |  |  | 512 |  |
| `inPartyChat` | 0 |  |  | 512 |  |
| `hasPartialInstall` | 0 |  |  | 512 |  |
| `hasAnyAssetsWithDiscardedStreamableData` | 0 |  |  | 512 |  |
| `net_noPostDataForDeletedEnts` | 1 |  |  | 2 |  |
| `net_predictedEntsUseFirstAvailableSnapshot` | 1 |  |  | 2 |  |
| `net_recreateScriptInstanceOnReplayTransition` | 1 |  |  | 2 |  |
| `net_dataRateCL` | 128000 |  |  | 2 |  |
| `net_threadedProcessPacket` | 1 |  |  | 2 |  |
| `net_threadedEntityDeltas` | 1 |  |  | 2 |  |
| `net_deltaFieldEntityBlockSize` | 5 |  |  | 2 |  |
| `net_predictionDebug` | 0 |  |  | 2 |  |
| `cl_adjustTimeEntsPerJob` | 10 |  |  | 2 |  |
| `net_transmission_events_enabled` | 1 |  |  | 2 |  |
| `comms_lobbytext` | 1 |  |  | 2 |  |
| `comms_deditext` | 0 |  |  | 2 |  |
| `comms_dedivoice` | 0 |  |  | 2 |  |
| `comms_use_cl_name` | 1 |  |  | 2 |  |
| `comms_connect_delay` | 1.0 |  |  | 2 |  |
| `comms_reconnect` | 10.0 |  |  | 2 |  |
| `comms_keepalive` | 60.0 |  |  | 2 |  |
| `comms_udpestablish` | 1.0 |  |  | 2 |  |
| `comms_udpestablish_early` | 0.0 |  |  | 2 |  |
| `comms_udp_keepalive` | 10.0 |  |  | 2 |  |
| `comms_udp_minactivity` | 10.0 |  |  | 2 |  |
| `discord_updatePresence` | 0 |  |  | 524288 |  |
| `discord_largeImage` | default |  |  | 2 |  |
| `discord_smallImage` | default_small |  |  | 2 |  |
| `ps5_haptics_imgui` | 0 |  |  | 2 |  |
| `ps5_haptics_controller_imgui` | 0 |  |  | 2 |  |
| `ps5_trig_incompatible` | 0 |  |  | 2 |  |
| `ps5_trig_start` | 2 | 2 | 7 | 2 |  |
| `ps5_trig_break` | 3 | 3 | 8 | 2 |  |
| `ps5_r_trig_mode` | 0 |  |  | 2 |  |
| `ps5_r_trig_strength` | 1 | 0 | 8 | 2 |  |
| `ps5_r_trig_v_freq` | 55 | 0 | 255 | 2 |  |
| `ps5_l_trig_mode` | 0 |  |  | 2 |  |
| `ps5_l_trig_strength` | 1 | 0 | 8 | 2 |  |
| `ps5_l_trig_v_freq` | 55 | 0 | 255 | 2 |  |
| `ps5_fullmap_visible` | 0 |  |  | 2 |  |
| `cl_liveapi_enabled` | 0 |  |  | 524288 |  |
| `cl_liveapi_session_name` |  |  |  | 524288 |  |
| `cl_liveapi_dir` | live_api |  |  | 2 |  |
| `cl_liveapi_config_file` | config.json |  |  | 2 |  |
| `cl_liveapi_use_websocket` | 1 |  |  | 524288 |  |
| `cl_liveapi_ws_lax_ssl` | 1 |  |  | 524288 |  |
| `cl_liveapi_ws_servers` |  |  |  | 524288 |  |
| `cl_liveapi_ws_keepalive` | 30 |  |  | 524288 |  |
| `cl_liveapi_ws_timeout` | 300 |  |  | 524288 |  |
| `cl_liveapi_ws_retry_count` | 5 |  |  | 524288 |  |
| `cl_liveapi_ws_retry_time` | 30 |  |  | 524288 |  |
| `cl_liveapi_ws_event_delay` |  |  |  | 524288 |  |
| `cl_liveapi_use_protobuf` | 1 |  |  | 524288 |  |
| `cl_liveapi_allow_requests` | 1 |  |  | 524288 |  |
| `cl_liveapi_pretty_print_log` | 0 |  |  | 524288 |  |
| `cl_liveapi_requests_psk` |  |  |  | 524288 |  |
| `cl_liveapi_requests_psk_tries` | 10 | 10 |  | 524288 |  |
| `cl_liveapi_allow_stdout` | 0 |  |  | 524288 |  |
| `cl_liveapi_stdout_prefix_filter` |  |  |  | 524288 |  |
| `sv_liveapi_hitch_notify_frequency_sec` | 3.0 |  |  | 2 |  |
| `StryderEaIdFetchEnabled` | 1 |  |  | 2 |  |
| `backtrace_disable` | 0 |  |  | 2 |  |
| `backtrace_reporting_error` | 1 |  |  | 2 |  |
| `backtrace_reporting_disconnect` | 0 |  |  | 2 |  |
| `r_terrainCollisionSkirts` | 1 |  |  | 524288 |  |
| `dev_telemetry_send_timeout_seconds` | 30 |  |  | 524288 |  |
| `dev_telemetry_logging` | 0 |  |  | 2 |  |
| `full_crash_dumps_enabled` | 0 |  |  | 524288 |  |
| `full_crash_dumps_backtrace_fingerprint` |  |  |  | 524288 |  |
| `full_crash_dumps_max_count` | 2 |  |  | 524288 |  |
| `full_crash_dumps_all_crashes` | 0 |  |  | 524288 |  |
| `full_crash_dumps_max_attachments` | 0 |  |  | 524288 |  |
| `full_crash_dumps_size` | 0 |  |  | 524288 |  |
| `full_crash_dumps_wait_for_debugger` | 0 |  |  | 524288 |  |
| `coll_spatial_optimize_prefetch` | 1 |  |  | 2 |  |
| `coll_spatial_entry_limit_client` | 140 |  |  | 2 |  |
| `rhi.memorypool.LargeAllocationFrac` | 0.99 |  |  | 10 |  |
| `resource_binder_validate_transition_state` | 1 |  |  | 2 |  |
| `rhi.hazards.useJobForReclaim` | 1 |  |  | 10 |  |
| `rhi_data_upload_ms_to_wait_before_helping` | 5 |  |  | 1073741824 |  |
| `rhi.dx12.roSubAllocatorInitialSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.roSubAllocatorGrowthSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.roSubAllocatorBlockIncrement` | 1024 |  |  | 10 |  |
| `rhi.dx12.rwSubAllocatorInitialSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.rwSubAllocatorGrowthSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.rwSubAllocatorBlockIncrement` | 1024 |  |  | 10 |  |
| `rhi.dx12.constantBufferAllocatorInitialSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.constantBufferAllocatorGrowthSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.constantBufferAllocatorBlockIncrement` | 1024 |  |  | 10 |  |
| `rhi.dx12.MemoryPoolDefaultHeapSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.MemoryPoolUploadHeapSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.MemoryPoolReadbackHeapSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.MemoryPoolGpuUploadHeapSizeInMBs` | 16 |  |  | 10 |  |
| `rhi.dx12.DefaultHeapAllocatorRecordStep` | 512 |  |  | 10 |  |
| `rhi.dx12.UploadHeapAllocatorRecordStep` | 512 |  |  | 10 |  |
| `rhi.dx12.ReadbackHeapAllocatorRecordStep` | 512 |  |  | 10 |  |
| `rhi.dx12.GpuUploadHeapAllocatorRecordStep` | 512 |  |  | 10 |  |
| `rhi.dx12.EnableUploadHeaps` | 1 |  |  | 1073741824 |  |
| `rhi.dx12.EnableGPUUploadHeaps` | 1 |  |  | 1073741824 |  |
| `rhi.dx12.SelectHigherPerfGpu` | 1 |  |  | 1073741824 |  |
| `rhi.dx12.ShutdownDevice` | 1 |  |  | 10 |  |
| `rhi_dx12_present_restart` | 0 |  |  | 2 |  |
| `rhi_dx12_present_do_not_wait` | 0 |  |  | 2 |  |
| `ui_image_enable_robust` | 1 |  |  | 524288 | bool |
| `ui_allow_free_loaded_parcel_without_delay` | 1 |  |  | 524288 |  |
| `rui_text_drawing_enabled` | 1 |  |  | 2 |  |
| `rui_script_call_optimization` | 1 |  |  | 2 |  |
| `rui_depth_write_prepass` | 0 |  |  | 2 |  |
| `rui_depth_write_enabled` | 1 |  |  | 2 |  |
| `rui_useWidgetDraws` | 0 |  |  | 2 |  |
| `ui_text_drawing_new` | 0 |  |  | 2 |  |
| `ui_layout_mode` | 0 |  |  | 1073741952 |  |
| `ui_brightness` | 1.0f |  | 1 | 2 |  |
| `hdr_ui_brightness` | 0.8f |  | 1 | 2 |  |
| `rui_safeAreaFrac` | 0.0 |  | 1 | 2 |  |
| `ui_culling_for_style_limit_stage_mask` | 64 |  |  | 2 |  |
| `ui_culling_for_style_limit_time_window` | 10 |  |  | 2 |  |
| `rui_padDist` | 0.7 |  |  | 2 |  |
| `ss_voice_hearpartner` | 0 |  |  | 2 |  |
| `sv_allowSendTableTransmitToClients` | 1 |  |  | 2 |  |
| `sv_maxupdaterate` | 60 |  |  | 2 |  |
| `sv_minupdaterate` | 1 |  |  | 2 |  |
| `sv_showLargeSnapshotSize` | 10000 |  |  | 2 |  |
| `sv_showClientTickCmds` | 0 |  |  | 2 |  |
| `sv_showUserCmds` | 0 |  |  | 2 |  |
| `sv_earlyPersistenceRead` | 0 |  |  | 524288 |  |
| `net_optimize_playlists` | 1 |  |  | 2 |  |
| `net_optimize_persistent_data` | 1 |  |  | 2 |  |
| `sv_compressPlaylists` | 1 |  |  | 2 |  |
| `sv_unnecessaryConnectDelay` | 60 |  |  | 2 |  |
| `sv_connectingClientDelay` | 3 |  |  | 2 |  |
| `sv_rejectClientConnects` | 0 |  |  | 2 |  |
| `sv_showSnapshots` | 0 |  |  | 2 |  |
| `sv_sendEarlyServerInfo` | 0 |  |  | 2 |  |
| `sv_scarySnapDeltaPrints` | 50 |  |  | 2 |  |
| `bot_lagOut` | 0 |  |  | 2 |  |
| `sv_sendReplayNetMessagesOnNoDeltaSnaps` | 0 |  |  | 2 |  |
| `sv_skipSendingUnnecessaryPersistence` | 0 |  |  | 2 |  |
| `sv_unreliableSnapMaxSize` | 10000 |  |  | 2 |  |
| `net_datablock_dumpMsg` |  |  |  | 2 |  |
| `net_datablock_dumpOnlyRealClients` | 1 |  |  | 2 |  |
| `sv_resendSignonData` | 0 |  |  | 2 |  |
| `sv_maxSetClientEntitlements` | -1 |  |  | 2 |  |
| `sv_playertag_checkInterval` | 2 |  |  | 2 |  |
| `sv_playertag_request_reset` | 1 |  |  | 2 |  |
| `sv_playertag_rspn_tag_allowed` | 1 |  |  | 2 |  |
| `net_dataRate` | 256000 |  |  | 2 |  |
| `net_dataRateDev` | 81920 |  |  | 2 |  |
| `net_dataRateDev_enabled` | 1 |  |  | 2 |  |
| `sv_netstrcmd_retail_enabled` | 1 |  |  | 524288 |  |
| `sv_netstrcmd_retail_track` | 1 |  |  | 524288 |  |
| `sv_rprofDumpDuringLoad` | 0 |  |  | 2 |  |
| `sv_rejectIconPuaUtf8ClientName` | 1 |  |  | 2 |  |
| `sv_rejectNonUtf8ClientName` | 1 |  |  | 2 |  |
| `sv_truncateNameToNotCrashKillFeedLocalization` | 1 |  |  | 2 |  |
| `sv_tempents_send_from_last_sent` | 1 |  |  | 2 |  |
| `sv_tempents_send_from_delta` | 0 |  |  | 2 |  |
| `sv_fixedUpdateRate` | 1 |  |  | 2 |  |
| `net_data_block_enabled` | 1 |  |  | 8194 |  |
| `sv_net_disconnect_track` | 0 |  |  | 2 |  |
| `sv_net_disconnect_normalize` | 1 |  |  | 2 |  |
| `bot_num_exclusive_teams` | 0 |  |  | 2 |  |
| `sv_voiceEcho` | 0 |  |  | 2 | bool |
| `voice_noxplat` | 0 |  |  | 2 |  |
| `sv_runSpatialOptimizeInJob` | 1 |  |  | 2 |  |
| `sv_runSnapshotDiffWorkInJobs` | 1 |  |  | 2 |  |
| `CrossPlay_user_optin` | 1 |  |  | 16777728 |  |
| `hud_setting_anonymousMode` | 0 |  |  | 16777728 |  |
| `crossPlay_Enabled` | 1 |  |  | 2 |  |
| `sv_cheats` | 0 |  |  | 532480 |  |
| `sv_voiceenable` | 1 |  |  | 524416 |  |
| `sv_updaterate_mp` | 20 |  |  | 2 |  |
| `sv_updaterate_sp` | 20 |  |  | 2 |  |
| `sv_snapshot_uniform_interval` | 1 |  |  | 2 |  |
| `sv_struggleCheck` | 1.050 |  |  | 2 |  |
| `sv_struggleSpam` | 1.4 |  |  | 2 |  |
| `sv_struggleSpamInterval` | 5 |  |  | 2 |  |
| `sv_printHighWaterMark` | 0 |  |  | 2 |  |
| `baselines_print` | 0 |  |  | 2 |  |
| `sv_snapshot_tempent_warn_threshold` | -1 |  |  | 2 |  |
| `sv_snapshot_tempent_warn_throttle` | 30 |  |  | 2 |  |
| `sv_snapshot_pps_mtrim_pad` | 0 |  |  | 2 |  |
| `sv_single_core_dedi` | 0 |  |  | 2 |  |
| `sv_strictReconnect` | 0 |  |  | 2 |  |
| `sv_rejectConnections` | 0 |  |  | 2 |  |
| `sv_rejectOnPeersFull` | 1 |  |  | 2 |  |
| `sv_useReputation` | 1 |  |  | 2 |  |
| `sv_stats` | 1 |  |  | 2 |  |
| `sv_stressbots` | 0 |  |  | 2 |  |
| `sv_instancebaselines` | 1 |  |  | 2 |  |
| `sv_pausable` | 0 |  |  | 16384 |  |
| `sv_transmitToAllPlayersMask_print` | 0 |  |  | 2 |  |
| `sv_transmitToAllPlayersMask_allBitsSet` | 0 |  |  | 2 |  |
| `sv_connectEnforceServerFilter` | 0 |  |  | 2 |  |
| `sv_enableSignonStateTimeOuts` | 1 |  |  | 2 |  |
| `sv_reconnectCheckFullConnectV2` | 1 |  |  | 2 |  |
| `sv_firstConnectCheckForMatchPhase` | 1 |  |  | 2 |  |
| `sv_fullsnap_stalls_allowed` | 1 |  |  | 2 |  |
| `sv_max_fullsnap_stalls` | 100 |  |  | 2 |  |
| `sv_fullsnap_stall_wait` | 5 |  |  | 2 |  |
| `sv_fullsnap_stall_replay_delay` | 0.35 |  |  | 2 |  |
| `sv_fullsnap_stall_timescale` | -1.0 |  |  | 2 |  |
| `sv_fullsnap_stall_updaterate` | 2 |  |  | 2 |  |
| `reconnect_debug` | 0 |  |  | 2 |  |
| `sv_asyncSendSnapshot` | 0 |  |  | 2 |  |
| `sv_requireOriginToken` | 1 |  |  | 2 |  |
| `sv_checkSpectatorType` | 1 |  |  | 2 |  |
| `sv_allowSpectatorClients` | 1 |  |  | 2 |  |
| `sv_ignoreAllNewConnections` | 0 |  |  | 2 |  |
| `sv_ignoreDuplicateConnectionRequests` | 1 |  |  | 2 |  |
| `sv_verifyNucleusIdByTokenResult` | 1 |  |  | 2 |  |
| `sv_sendReportOnClientConnect` | 1 |  |  | 2 |  |
| `sv_sendReportIncludeConVars` | 1 |  |  | 2 |  |
| `sv_includeProtInRejection` | 0 |  |  | 2 |  |
| `sv_waitForClientInfo` | 1 |  |  | 2 |  |
| `sv_parallel_sendsnapshot` | 1 |  |  | 2 |  |
| `sv_fakeClientBaseId` | 9990000 |  |  | 6 |  |
| `sv_max_snapshots_singleplayer` | 10 |  |  | 2 |  |
| `sv_max_snapshots_multiplayer` | 100 |  |  | 2 |  |
| `sv_max_snapshots_lobby` | 80 |  |  | 2 |  |
| `sv_max_props_singleplayer` | 300000 |  |  | 2 |  |
| `sv_max_props_multiplayer` | 1250000 |  |  | 2 |  |
| `sv_max_prop_data_dwords_singleplayer` | 400000 |  |  | 2 |  |
| `sv_max_prop_data_dwords_multiplayer` | 2500000 |  |  | 2 |  |
| `sv_max_props_lobby` | 600000 |  |  | 2 |  |
| `sv_max_prop_data_dwords_lobby` | 700000 |  |  | 2 |  |
| `svperf_query_packetloss_threshold` | 10 |  |  | 2 |  |
| `svperf_query_packetchoke_threshold` | 15 |  |  | 2 |  |
| `svperf_query_player_subset_size` | 5 |  |  | 2 |  |
| `svperf_query_slow_frametime_msec` | 50 |  |  | 2 |  |
| `svperf_query_slow_frametime_threshold` | 8 |  |  | 2 |  |
| `svperf_query_near_frametime_msec` | 45 |  |  | 2 |  |
| `svperf_querynear_frametime_threshold` | 8 |  |  | 2 |  |
| `svperf_query_hitch_frametime_msec` | 100 |  |  | 2 |  |
| `save_enable` | 0 |  |  | 2 |  |
| `sv_warnAboutCmdNumJumps` | 20 |  |  | 2 |  |
| `sv_disconnectOnScriptError` | 1 |  |  | 2 |  |
| `sv_gracefulDisconnectOnScriptError` | 0 |  |  | 2 |  |
| `assetdownloads_NeedsTempFileLogic` | 0 |  |  | 2 |  |
| `assetdownloads_log_level` | 2 |  |  | 2 |  |
| `assetdownloads_enabled` | 1 |  |  | 2 |  |
| `assetdownloads_desiredState` | 1 |  |  | 2 |  |
| `assetdownloads_hostname` | r5-assets.stryder.respawn.com |  |  | 2 |  |
| `assetdownloads_forceError` | 0 |  |  | 2 |  |
| `assetdownloads_trace_script_ui` | 0 |  |  | 2 |  |
| `assetdownloads_verify_after_file_received` | 1 |  |  | 2 |  |
| `assetdownloads_verify_after_file_write` | 1 |  |  | 2 |  |
| `assetdownloads_allow_outside_lobby` | 1 |  |  | 2 |  |
| `allow_comms_filter` | 1 |  |  | 2 |  |
| `cl_comms_filter` | -1 |  |  | 16777216 |  |
| `cl_mute_override_default` | 1 |  |  | 2 |  |
| `chat_rules_log_details` | 0 |  |  | 2 |  |
| `chat_rules_MuteIsMute` | 1 |  |  | 2 |  |
| `comms_restrict_forcevalue` | -1 |  |  | 2 |  |
| `comms_restrict_usenucloc` | 0 |  |  | 2 |  |
| `tracehull_height_error_check` | 0 |  |  | 8194 |  |
| `communicationBlock_enabled` | 1 |  |  | 2 |  |
| `communicationBlock_report_self` | 1 |  |  | 2 |  |
| `communicationBlock_warning_threshold` | 0 |  |  | 2 |  |
| `communicationBlock_block_threshold` | 3 |  |  | 2 |  |
| `communicationBlock_report_threshold` | 2 |  |  | 2 |  |
| `communicationBlock_block_num` | 0 |  |  | 18 |  |
| `communicationBlock_warning_num` | 0 |  |  | 18 |  |
| `communicationBlock_server_authoritative` | 1 |  |  | 2 |  |
| `communicationBlock_warning_sustain` | 120 |  |  | 2 |  |
| `communicationBlock_warning_fade` | 1 |  |  | 2 |  |
| `communicationBlock_time_to_unblock` | 0 |  |  | 16777728 |  |
| `infoblock_requestInterval` | 300 |  |  | 2 |  |
| `notification_displayTime` | 10 |  |  | 2 |  |
| `community` |  |  |  | 512 |  |
| `community_staleUserInfoTime` | 120 |  |  | 2 |  |
| `community_frame_run` | 1 |  |  | 2 |  |
| `debug_force_ugcRestriction` | -1 |  |  | 2 |  |
| `debug_force_commsRestriction` | -1 |  |  | 2 |  |
| `force_EAAccess` | -1 |  |  | 2 |  |
| `party_relyOnPartyForMemberUserInfo` | 1 |  |  | 2 |  |
| `party_userinfo_allowstale` | 1 |  |  | 1073741824 |  |
| `community_spam` | 0 |  |  | 2 |  |
| `party_keepAliveTime` | 60 |  |  | 2 |  |
| `party_forceMapLoadedCorrection` | 1 |  |  | 2 |  |
| `communities_hostname` |  |  |  | 524320 |  |
| `subscription_hostname` |  |  |  | 524320 |  |
| `publication_hostname` |  |  |  | 524320 |  |
| `party_hostname` |  |  |  | 524320 |  |
| `party_leaveMatchOnJoin` | 0 |  |  | 8194 |  |
| `serverReports_hostname` |  |  |  | 524320 |  |
| `party_anyone_can_join` | 0 |  |  | 2 |  |
| `party_nobody_can_join` | 0 |  |  | 2 |  |
| `stryder_security` |  |  |  | 2147484160 |  |
| `ea_qvt_ident` | 0 |  |  | 524288 |  |
| `steam_use_jwt` | 1 |  |  | 2 |  |
| `vtx_hostname` |  |  |  | 524288 |  |
| `EADP_code_redemption_enabled` | 1 |  |  | 2 |  |
| `EADP_code_redemption_hostname` | proxy/commerce_gateway/coderedemption/redeem |  |  | 2 |  |
| `eadp_ctId` | df6bea12-b33e-6797-2f39-2e3cf6cde3fa |  |  | 2 |  |
| `eadp_friend_use_ctid` | 1 |  |  | 2 |  |
| `eadp_friend_filter_invalid` | 1 |  |  | 2 |  |
| `EADP_friends_invite_has_platform` | 1 |  |  | 2 |  |
| `EADP_http_inbound_friend_invite_can_use_commentforname` | 1 |  |  | 2 |  |
| `eadp_do_pidinfo_fetch` | 1 |  |  | 2 |  |
| `eadp_force_nxNameDiscoverable` | 1 |  |  | 2 |  |
| `EADP_search_accountname_count` | 20 |  |  | 2 |  |
| `EADP_search_use_starts_with` | 1 |  |  | 2 |  |
| `EADP_SEARCH_Enabled` | 1 |  |  | 2 |  |
| `EADP_optin_datachange_throttle` | 2 | 0.100000001490116 | 5 | 2 |  |
| `EADP_um_enabled` | 1 |  |  | 2 |  |
| `EADP_um_path` | em/v4.5/action |  |  | 2 |  |
| `EADP_um_promo_id` | fetchpromo |  |  | 2 |  |
| `EADP_um_debug` | 0 |  |  | 2 |  |
| `EADP_um_forceError` | 0 |  |  | 2 |  |
| `EADP_um_inbox_message_enabled` | 1 |  |  | 2 |  |
| `EADP_um_inbox_message_trigger_id_int` | inbox_test |  |  | 2 |  |
| `EADP_um_inbox_message_trigger_id_prod` | inbox_prod |  |  | 2 |  |
| `EADP_um_trigger_message_api_hostname` | pin-um-network-ui-persistence.data.ea.com |  |  | 2 |  |
| `EADP_um_trigger_message_api_env_int` | inbox-int |  |  | 2 |  |
| `EADP_um_trigger_message_api_env_prod` | inbox-prod |  |  | 2 |  |
| `cl_isUnderAge` | 0 |  |  | 2147484160 |  |
| `pin_sid` | unknown |  |  | 512 |  |
| `pin_EntitlementSource` | unknown |  |  | 2 |  |
| `pin_telemetry_debug_name` |  |  |  | 2 |  |
| `pin_telemetry_debug_code` | 0 |  |  | 2 |  |
| `pin_telemetry_send_debug` | 0 |  |  | 2 |  |
| `pin_telemetry_hostname` |  |  |  | 34 |  |
| `pin_telemetry_actually_send` | 1 |  |  | 2 |  |
| `pin_telemetry_max_payload_size` | 30720 |  |  | 2 |  |
| `pin_telemetry_inactivity_send_time` | 300 |  |  | 2 |  |
| `pin_telemetry_dont_send_events` |  |  |  | 8194 |  |
| `pin_telemetry_report_date` | 0 |  |  | 16777216 |  |
| `pin_telemetry_report_interval` | 1814400 |  |  | 524288 |  |
| `pin_telemetry_anti_teaming_on` | 2 |  |  | 2 |  |
| `pin_automation_type` | null |  |  | 2 |  |
| `pin_opt_in` | 1 |  |  | 16777216 |  |
| `pin_spam_seconds` | 240 |  |  | 2 |  |
| `playlist_debug` | 0 |  |  | 2 |  |
| `playlist_debug_localization` | 0 |  |  | 2 |  |
| `playlist_dump` | 0 |  |  | 2 |  |
| `playlist_debug_varByName` |  |  |  | 2 |  |
| `playlist_changeGamemodeAutomatically` | 1 |  |  | 2 |  |
| `playlist_allowGameDediToPatch` | 1 |  |  | 2 |  |
| `playlist_mapRotationIgnoreFakeTime` | 1 |  |  | 8194 |  |
| `playlist_use_decorated_names` | 1 |  |  | 2 |  |
| `gamemode_select_show_undecorated_playlist` | 0 |  |  | 2 |  |
| `gamemode_select_show_decorated_playlist` | 0 |  |  | 2 |  |
| `enable_KVFileOverrides` | 1 |  |  | 2 |  |
| `enable_PlayerSettingOverrides` | 1 |  |  | 2 |  |
| `enable_rotationStartTimeContiguous` | 1 |  |  | 2 |  |
| `playlist_use_schedule_treatments` | 0 |  |  | 524288 |  |
| `playlist_schedule_treatment_config` |  |  |  | 524288 |  |
| `cull_entity_circle_replicated` | 0 |  |  | 8194 |  |
| `replay_enable` | 1 |  |  | 8194 |  |
| `replay_sendNetMessages` | 1 |  |  | 2 |  |
| `replay_prediction_smooth` | 1 |  |  | 2 |  |
| `r_decal_test_scale` | 1.0 |  |  | 2 |  |
| `r_decal_draw_basis` | 0 |  |  | 2 |  |
| `r_decal_overlap_count` | 3 |  |  | 2 |  |
| `r_decal_overlap_area` | 1.0 |  |  | 2 |  |
| `r_decal_cover_count` | 4 |  |  | 2 |  |
| `r_drawdecals` | 1 |  |  | 16384 |  |
| `r_drawvgui` | 1 |  |  | 16384 | bool |
| `startButtonCommand` | ingamemenu_activate |  |  | 2 |  |
| `mat_drawTitleSafe` | 0 |  |  | 2 |  |
| `mat_drawMenuGrid` | 0 |  |  | 2 |  |
| `vgui_drawfocus` | 0 |  |  | 2 |  |
| `vgui_printFocus` | 0 |  |  | 2 |  |
| `vgui_drawkeyfocus` | 0 |  |  | 2 |  |
| `r_brush_queue_mode` | 0 |  |  | 16384 |  |
| `cl_allowRemotePrintAsChat` | 1 |  |  | 2 |  |
| `cl_failremoteconnections` | 0 |  |  | 2 |  |
| `cl_loadBspFromServerInfo` | 0 |  |  | 2 |  |
| `cl_strict_transport_checks` | 1 |  |  | 2 |  |
| `voice_debugfeedback` | 0 |  |  | 2 |  |
| `model_defaultFadeDistScale` | 40 |  |  | 16384 |  |
| `model_defaultFadeDistMin` | 400 |  |  | 16384 |  |
| `model_animFadeStartScale` | 0.25 |  |  | 2 |  |
| `model_animFadeEndScale` | 0.6 |  |  | 2 |  |
| `model_animFadeMinDistSqBias` | 0.15 |  |  | 2 |  |
| `r_createmodeldecals` | 1 |  |  | 1073741824 |  |
| `pertrianglecollision` | 1 |  |  | 2 |  |
| `perTriangleCollisionForced` | 0 |  |  | 2 |  |
| `staticProp_earlyDepthPrepass` | 1 |  |  | 2 |  |
| `staticProp_budget` | 8192 | 100 | 8192 | 2 |  |
| `staticPropUseDepthSortBulkGrab` | 0 |  |  | 2 |  |
| `staticPropSkipEarlyDepthOnlyTranslucent` | 0 |  |  | 2 |  |
| `r_drawopaquestaticprops` | 1 |  |  | 16384 |  |
| `shader_lods_enable` | 0 |  |  | 1073741824 |  |
| `shader_lods_static_prop_scaled_dist` | 10 |  |  | 1073741824 |  |
| `staticprop_depth_use_bindless` | 1 |  |  | 1073741824 |  |
| `staticprop_color_use_bindless` | 1 |  |  | 1073741824 |  |
| `staticProp_gather_size_weight` | 5 |  |  | 2 |  |
| `staticProp_no_fade_scalar` | 0.7 |  |  | 2 |  |
| `r_vismodellighting_lightpos` | 0 |  |  | 16384 |  |
| `r_vismodellighting_offset_x` | 0 |  |  | 16384 |  |
| `r_vismodellighting_offset_y` | 0 |  |  | 16384 |  |
| `r_vismodellighting_offset_z` | 0 |  |  | 16384 |  |
| `staticProp_max_scaled_dist` | 2500 |  |  | 2 |  |
| `static_prop_dist_debug_draw` | 0 |  |  | 2 |  |
| `staticProp_debug_draw` | 0 |  |  | 2 |  |
| `depth_prepass_include_opaques` | 1 |  |  | 2 |  |
| `depth_prepass_dist_opaques` | 30 |  |  | 2 |  |
| `depth_prepass_dist_cutouts` | 100 |  |  | 2 |  |
| `staticProp_BucketSortMode` | 0 |  |  | 16384 |  |
| `ignore_fatal_errors` | 0 |  |  | 2 |  |
| `send_pin_on_error` | 1 |  |  | 2 |  |
| `error_save_message_for_crash_dump` | 1 |  |  | 2 |  |
| `sp_not_focus_pause` | 1 |  |  | 2 |  |
| `lobby_max_fps` | 60 |  |  | 1073741824 |  |
| `fps_max` | -1 |  |  | 524288 |  |
| `fps_max_vsync` | 0 |  |  | 2 |  |
| `fps_max_use_refresh` | 0 |  |  | 2 |  |
| `fps_absolute_max` | 300.0 |  |  | 8194 |  |
| `not_focus_sleep` | 50 |  |  | 524288 |  |
| `sleep_when_meeting_framerate` | 1 |  |  | 2 |  |
| `sleep_when_meeting_framerate_headroom_ms` | 2.25 |  |  | 2 |  |
| `async_serialize` | 0 |  |  | 2 |  |
| `joy_requireFocus` | 1 |  |  | 2 |  |
| `system_alt_f4_closes_window` | 1 |  |  | 2 |  |
| `in_syncRT` | 0 |  |  | 2 |  |
| `dev_telemetry_enabled` | 0 |  |  | 524288 |  |
| `enforce_entitlements_fingerprint_match` | 0 |  |  | 6 |  |
| `move_one_cmd_per_client_frame` | 1 |  |  | 8194 |  |
| `sv_everyThirdTick` | 0 |  |  | 2 |  |
| `script_slopTimeBeforeBudgetEnforcement` | 30 |  |  | 2 |  |
| `server_build_datenum` | 0 |  |  | 8194 |  |
| `server_is_playtest_build` | 0 |  |  | 8194 |  |
| `liveapi_session` | 0 |  |  | 8194 |  |
| `cl_jip_timeout` | 10 |  |  | 8210 |  |
| `cl_updaterate_mp_override` | 0 |  |  | 8210 |  |
| `violence_hblood` | 1 |  |  | 2 |  |
| `violence_hgibs` | 1 |  |  | 2 |  |
| `violence_ablood` | 1 |  |  | 2 |  |
| `violence_agibs` | 1 |  |  | 2 |  |
| `closecaption` | -1 |  |  | 16777216 |  |
| `sound_spectator_dialogue` | 1 |  |  | 2 |  |
| `mem_test_quiet` | 0 |  |  | 2 |  |
| `mem_test_each_frame` | 0 |  |  | 2 |  |
| `mem_incremental_compact_rate` | .1 |  |  | 16384 |  |
| `mem_test_every_n_seconds` | 0 |  |  | 2 |  |
| `singlestep` | 0 |  |  | 16384 |  |
| `next` | 0 |  |  | 16384 |  |
| `mem_dumpstats` | 0 |  |  | 2 |  |
| `host_ShowIPCCallCount` | 0 |  |  | 2 |  |
| `sv_allTicksFinal` | 0 |  |  | 2 |  |
| `host_thread_join_fast` | 0 |  |  | 2 |  |
| `host_thread_mode` | 1 |  |  | 1073741826 |  |
| `host_profile` | 0 |  |  | 2 |  |
| `host_timescale` | 1.0 |  |  | 24576 |  |
| `host_limitlocal` | 0 |  |  | 2 |  |
| `host_framerate` | 0 |  |  | 2 |  |
| `host_speeds` | 0 |  |  | 2 |  |
| `developer` | 0 |  |  | 524288 |  |
| `test_fakeTimeStamp` | 0 |  |  | 270338 |  |
| `test_fakeTimeStampShouldAddTimePassed` | 1 |  |  | 8194 |  |
| `test_fakeTimeDays` | 0 |  |  | 270338 |  |
| `test_faketimedays_limit` | 125 |  |  | 2 |  |
| `host_runframe_input_parcelremainder` | 1 |  |  | 2 |  |
| `fps_swings_tracking` | 1 |  |  | 10 |  |
| `host_sleep` | 0 |  |  | 16384 |  |
| `host_print_frame_times` | 0 |  |  | 2 |  |
| `telemetry_client_enable` | 1 |  |  | 2 |  |
| `telemetryevent_client_enable` | 1 |  |  | 2 |  |
| `telemetry_client_sendInterval` | 10.0 |  |  | 2 |  |
| `host_forceTakeHomeBuild` | 0 |  |  | 2 |  |
| `autohitch` | 0 |  |  | 2 |  |
| `sync_on_streaming_loads_before_hot_swap` | 1 |  |  | 2 |  |
| `sv_script_compile_during_map_load` | 1 |  |  | 2 |  |
| `rprof_dump_with_compression` | 1 |  |  | 2 |  |
| `rprof_dump_with_deltacompression` | 1 |  |  | 2 |  |
| `http_showQueries` | 0 |  |  | 2 |  |
| `http_showRequestInfo` | 0 |  |  | 2 |  |
| `http_debug` | 0 |  |  | 2 |  |
| `http_debug_forceFailRate` | 0 |  |  | 2 |  |
| `http_debug_forceFailStatus` | 429 |  |  | 2 |  |
| `http_debug_forceFailUrlMatch` |  |  |  | 2 |  |
| `http_failuresAsErrors` | 0 |  |  | 2 |  |
| `http_expoBackoff_Enabled` | 2 |  |  | 2 |  |
| `http_expoBackoff_Factor` | 4.0 |  |  | 2 |  |
| `http_expoBackoff_ScaleFactor` | 0.7142857 |  |  | 2 |  |
| `http_expoBackoff_FirstDelay` | 4.0 |  |  | 2 |  |
| `http_expoBackoff_LongScale` | 0.0 |  |  | 2 |  |
| `http_expoBackoff_MaxFailureWait` | 30 |  |  | 2 |  |
| `http_maxAllocateAttempts` | 10 |  |  | 2 |  |
| `http_StryderKey` | CFFpQM9Tz88YppZt2X8nVz8nhNuaakDd |  |  | 526368 |  |
| `announcement` |  |  |  | 18 |  |
| `user_tracking_enabled` | 0 |  |  | 18 |  |
| `EADP_server_environment` | INT |  |  | 2 |  |
| `http_sandbox` | EARW.50 |  |  | 2 |  |
| `plat_environment` |  |  |  | 2 |  |
| `ps5_activities_env` |  |  |  | 528 |  |
| `curl_spamAllQueryStates` | 0 |  |  | 2 |  |
| `origin_debug` | 0 |  |  | 2 |  |
| `Allow_auto_Party` | 0 |  |  | 2 |  |
| `origin_Errorlevel_Telemetry` | 1 |  |  | 2 |  |
| `origin_Errorlevel_OldBehaviour` | 1 |  |  | 2 |  |
| `origin_ignoreInvitesOnLoadScreen` | 0 |  |  | 2 |  |
| `origin_useGamePresence` | 1 |  |  | 2 |  |
| `Origin_VXS_Enabled` | 1 |  |  | 2 |  |
| `origin_use_jwt` | 1 |  |  | 2 |  |
| `origin_autoRefreshTokenServer` | 0 |  |  | 2 |  |
| `origin_autoRefreshTokenClient` | 1 |  |  | 2 |  |
| `origin_authCodeFailureMaxBackoffSeconds` | 10 |  |  | 2 |  |
| `origin_tokenFailureMaxBackoffSeconds` | 10 |  |  | 2 |  |
| `stryder_forceOriginUsersInvisible` | 0 |  |  | 2 |  |
| `origin_keepOldPresence` | 1 |  |  | 2 |  |
| `OriginRebootClientAuthTokens_Retryinterval` | 1 |  |  | 2 |  |
| `OriginAllowRebootClientAuthTokens` | 1 |  |  | 2 |  |
| `origin_presense_updateRate` | 1 |  |  | 2 |  |
| `origin_igo_mutes_sound_enabled` | 1 |  |  | 2 |  |
| `cl_precache_use_pso_threads` | 1 |  |  | 1073741824 |  |
| `cl_precache_root_lgnd_skins` | 1 |  |  | 18 |  |
| `openinvite_duration_default` | 10 |  |  | 2 |  |
| `chatroom_debug` | 0 |  |  | 2 |  |
| `party_minSize` | 3 |  |  | 2 |  |
| `disable_use_unspoofedid_social` | 0 |  |  | 2 |  |
| `friends_joinUsePresence` | 1 |  |  | 2 |  |
| `friends_invitePreferFirstParty` | 0 |  |  | 2 |  |
| `party_readyToSearch` | 0 |  |  | 2 |  |
| `party_requireConsensusForSearch` | 1 |  |  | 2 |  |
| `party_leaderReadyOnly` | 0 |  |  | 2 |  |
| `parties_alwaysReadSubs` | 1 |  |  | 2 |  |
| `party_bringParty_leadersOnly` | 1 |  |  | 2 |  |
| `party_autoCreatePartyAlways` | 1 |  |  | 2 |  |
| `party_autoCreatePartyDelay` | 3 |  |  | 2 |  |
| `party_httpHandleTimeout` | 10.0f |  |  | 2 |  |
| `party_noSlotsUsedTimeout` | 10.0f |  |  | 2 |  |
| `party_createPartyImmediately` | 0 |  |  | 2 |  |
| `party_nofill_selected` | 0 |  |  | 524800 |  |
| `party_migrateFromMatch` | 0 |  |  | 2 |  |
| `party_migrateWhenSearchStatusIsConnecting` | 1 |  |  | 2 |  |
| `party_join_requires_ack` | 1 |  |  | 2 |  |
| `party_join_retry_interval` | 10 |  |  | 2 |  |
| `party_join_timeout` | 20 |  |  | 2 |  |
| `migrate_attempt_max_retries` | 5 |  |  | 2 |  |
| `migrate_attempt_interval` | 2.5 |  |  | 2 |  |
| `client_boostCount` | 0 |  |  | 2 |  |
| `Stryder3PToken_debug` | 0 |  |  | 2 |  |
| `pin_hack_size_report` | 1 |  |  | 2 |  |
| `pin_telemetry_debug_http_requests` | 1 |  |  | 2 |  |
| `pin_telemetry_debug_payload` | 0 |  |  | 2 |  |
| `pin_telemetry_mqueue_max` | 10 |  |  | 2 |  |
| `pin_telemetry_mqueue_allow` | 1 |  |  | 2 |  |
| `pin_detail_statsd` | 1 |  |  | 2 |  |
| `presence_teamscores_percentage_step` | 5 |  |  | 2 | int 0 100 |
| `reconnect_enabled` | 1 |  |  | 2 |  |
| `reconnect_available_timespan` | 2400 |  |  | 2 |  |
| `reconnect_check_user_id` | 1 |  |  | 2 |  |
| `reconnect_delay` | 0 |  |  | 2 |  |
| `reconnect_party_enabled` | 1 |  |  | 2 |  |
| `reconnect_cache_delete` | 1 |  |  | 524288 |  |
| `snapshot_recipient_code_affects_tick_last_changed` | 1 |  |  | 2 |  |
| `snapshot_tlc_sorted_props_enabled` | 1 |  |  | 2 |  |
| `snapshot_force_local_client_player_transmit` | 1 |  |  | 2 |  |
| `snapshot_local_client_player_delete_assert` | 1 |  |  | 2 |  |
| `snapshot_shutdown_mtrim_pad` | 0 |  |  | 2 |  |
| `snapshot_diffs_fraction` | 0.0 |  |  | 22 |  |
| `snapshot_diffs_max_creation_time` | 0 |  |  | 22 |  |
| `snapshot_cache_max_snapshots_multiply_factor` | 0 |  |  | 6 |  |
| `snapshot_cache_force_use_clients_allow_list` | 0 |  |  | 6 |  |
| `snapshot_diffs_enabled` | 0 |  |  | 22 |  |
| `snapshot_diffs_force_enable` | 0 |  |  | 22 |  |
| `snapshot_historical_cache_enabled` | 0 |  |  | 6 |  |
| `snapshot_historical_cache_force_enable` | 0 |  |  | 22 |  |
| `speechtotext_quiettime` | 1.0 |  |  | 2 |  |
| `speechtotext_hostname` | api.us-east.speech-to-text.watson.cloud.ibm.com |  |  | 2 |  |
| `speechtotext_path` | instances/b7fc6d53-24c8-4594-978c-2e19bc484d00/v1/recognize?profanity_filter=true&smart_formatting=true&model=en-US_Multimedia |  |  | 2 |  |
| `speechtotext_stats_sendsuccess` | 1 |  |  | 2 |  |
| `speechtotext_stats_senderrors` | 1 |  |  | 2 |  |
| `speechtotext_stats_sendrequests` | 1 |  |  | 2 |  |
| `speechtotext_stats_errorspermin` | 5 |  |  | 2 |  |
| `speechtotext_stats_interval` | 60.0 |  |  | 2 |  |
| `speechtotext_msg_droptimeout` | 30.0 |  |  | 2 |  |
| `speechtotext_enabled` | 0 |  |  | 16777216 |  |
| `speechtotext_disable_time` | 0 |  |  | 16777216 |  |
| `speechtotext_new_userSetting` | 0 |  |  | 2 |  |
| `speechtotext_expire_duration` | 604800 |  |  | 524288 |  |
| `speechtotext_disable_expire_logic` | 0 |  |  | 524288 |  |
| `speechtotext_forcedisabled` | 0 |  |  | 2 |  |
| `speechtotext_gettokentime_interval` | 20 |  |  | 2 |  |
| `steamlink_hostname` |  |  |  | 2 |  |
| `steam_id` |  |  |  | 18 |  |
| `steam_name` |  |  |  | 18 |  |
| `mp_linkingAccountTime` | 0 |  |  | 2 |  |
| `mp_linkingAccountWindow` | 300 |  |  | 2 |  |
| `friends_onlineUpdateInterval` | 10 |  |  | 2 |  |
| `steam_debug` | 0 |  |  | 2 |  |
| `steam_presence_player_group_issession` | 0 |  |  | 2 |  |
| `steam_presence_updateRate` | 1 |  |  | 2 |  |
| `steam_environment` | production |  |  | 524288 |  |
| `engine_pump_messages_before_sleep` | 1 |  |  | 1073741824 |  |
| `con_logfile` |  |  |  | 2 |  |
| `tagfilter_enabled` | 1 |  |  | 2 |  |
| `TLS_trust_cert` | 0 |  |  | 2 |  |
| `DigiCertGlobalRoot_usable` | 1 |  |  | 2 |  |
| `eadp_rtm_spam_log` | 1 |  |  | 2 |  |
| `EADP_RTM_Productid` | r5 |  |  | 2 |  |
| `EADP_RTM_Enabled` | 1 |  |  | 2 |  |
| `rtm_force_disconnect_on_switch` | 1 |  |  | 2 |  |
| `cant_continue_on_switch` | 0 |  |  | 2 |  |
| `EADP_RTM_DELAY_QUERRY_SECONDS` | 2 |  |  | 2 |  |
| `AutoRejectInviteToPlay` | 0 |  |  | 524288 |  |
| `AutoRejectNewRules` | 1 |  |  | 2 |  |
| `eadp_presence_encode_presence_state` | 0 |  |  | 2 |  |
| `eadp_presence_encode_gamesessiondata` | 1 |  |  | 2 |  |
| `PresenceForFirstPartyFriends` | 1 |  |  | 2 |  |
| `use_presence_to_refresh_userInfoCache` | 1 |  |  | 2 |  |
| `net_protocol_base` | 0 |  |  | 2 |  |
| `net_protocol_increment` | 73 |  |  | 2 |  |
| `net_protocol_use_script_rpak` | 0 |  |  | 2 |  |
| `net_protocol_use_script_md5` | 0 |  |  | 2 |  |
| `net_traceroute` | 0 |  |  | 2 |  |
| `net_traceroute_max_hops` | 255 |  |  | 2 |  |
| `net_use_valve_relay` | 1 |  |  | 2 |  |
| `sv_testLargeDatablock` | 0 |  |  | 2 |  |
| `persistenceDef_queryMaxHttpRetries` | 4 |  |  | 6 |  |
| `persistenceDef_writeMaxHttpRetries` | 4 |  |  | 6 |  |
| `persistenceDef_readMaxHttpRetries` | 2 |  |  | 6 |  |
| `persistenceDef_retryReadAfterErrorTime` | 15 |  |  | 6 |  |
| `settings_field_lookup_doesnt_exist_is_fatal` | 1 |  |  | 8194 |  |
| `persistence_domain` | R5 |  |  | 8194 |  |
| `persistence_disableForBuildProcess` | 0 |  |  | 6 |  |
| `persistence_upload_def` | 1 |  |  | 6 |  |
| `persistence_upload_failure_is_error` | 1 |  |  | 6 |  |
| `persistence_enforce_manifest` | 1 |  |  | 2 | bool |
| `persistence_new_player_if_upgrade_fails` | 0 |  |  | 2 | bool |
| `persistence_use_rson_schema` | 0 |  |  | 2 |  |
| `persistence_stat_migration_enabled` | 1 |  |  | 2 | bool |
| `persistence_clForceNew` | 0 |  |  | 512 |  |
| `persistence_avoidWritingAfterError` | 1 |  |  | 2 |  |
| `cl_fovScale` | 1.27216005 | 1 | 1.70000004768372 | 1090519552 |  |
| `cl_ragdoll_maxcount` | 8 | 0 | 8 | 1073741824 |  |
| `cl_ragdoll_self_collision` | 1 |  |  | 1073741826 |  |
| `cl_gib_allow` | 1 |  |  | 1073741824 |  |
| `particle_cpu_level` | 0 | 0 | 2 | 1073741824 |  |
| `cl_particle_fallback_multiplier` | 1 |  |  | 1073741824 |  |
| `cl_particle_fallback_base` | 0 |  |  | 1073741824 |  |
| `mat_set_dress_level` | 2 |  |  | 1073741824 |  |
| `ssao_quality` | 3 | 0 | 4 | 1073741824 |  |
| `fs_intralevel_reads` | 0 |  |  | 2 |  |
| `fs_report_intra_level_readopens` | 0 |  |  | 2 |  |
| `fs_report_sync_opens` | 0 |  |  | 2 |  |
| `fs_report_sync_opens_fatal` | 0 |  |  | 1073741826 |  |
| `fs_report_sync_opens_callstack` | 0 |  |  | 2 |  |
| `fs_report_long_reads` | 0 |  |  | 2 |  |
| `fs_warning_mode` | 0 |  |  | 2 |  |
| `fs_showAllReads` | 0 |  |  | 2 |  |
| `filesystem_buffer_size` | 0 |  |  | 2 |  |
| `filesystem_unbuffered_io` | 1 |  |  | 2 |  |
| `filesystem_native` | 1 |  |  | 2 |  |
| `filesystem_max_stdio_read` | 16 |  |  | 2 |  |
| `filesystem_report_buffered_io` | 0 |  |  | 2 |  |
| `fs_fwrite_report_partial_writes` | 0 |  |  | 2 |  |
| `filesystem_use_overlapped_io` | 1 |  |  | 2 |  |
| `controller_fast_press_time_generic` | 100 |  |  | 2 |  |
| `controller_fast_duration_time_generic` | 4 |  |  | 2 |  |
| `controller_max_fast_presses_generic` | 10 |  |  | 2 |  |
| `controller_out_of_bounds_threshold_generic` | 40960 |  |  | 2 |  |
| `controller_report_freq_generic` | 300 |  |  | 2 |  |
| `controller_trigger_max_velocity_generic` | 150 |  |  | 2 |  |
| `controller_pattern_rec_error_generic` | 1024 |  |  | 2 |  |
| `debug_controller_menu_test_generic` | 0 |  |  | 2 |  |
| `controller_use_cheat_detection_generic` | 1 |  |  | 2 |  |
| `controller_debug_show_detection` | 0 |  |  | 2 |  |
| `ime_enabled` | 1 |  |  | 2 |  |
| `inputstack_debugger` | 0 |  |  | 2 |  |
| `showfps_mouse_latency` | 1 |  |  | 2 |  |
| `clip_mouse_to_letterbox` | 1 |  |  | 1073741824 |  |
| `gamepad_trigger_threshold` | 30 |  |  | 16777216 |  |
| `use_sony_pad_library` | 1 |  |  | 2 |  |
| `cdndownloads_hostname` | r5-build-cache.rspn.ad.ea.com |  |  | 2 |  |
| `mat_hdrcolorcorrection` | 1 |  |  | 2 |  |
| `mat_debugalttab` | 0 |  |  | 16384 |  |
| `gpu_level` | 3 |  |  | 2 |  |
| `dvs_enable` | 1 |  |  | 1073741824 |  |
| `dvs_scale_min` | 0.5f | 0.00999999977648258 | 1 | 2 |  |
| `dvs_gpuframetime_min` | 15000 |  |  | 2 |  |
| `dvs_gpuframetime_max` | 16500 |  |  | 2 |  |
| `r_enable_rendering_jobs` | 1 |  |  | 1073741824 |  |
| `mat_hdr_paper_white_nits` | 300 |  |  | 16386 |  |
| `r_s29_lighting_mode` | 1 |  |  | 1073741824 | bool |
| `csm_enabled` | 1 |  |  | 2 |  |
| `csm_coverage` | 2 |  |  | 2 |  |
| `csm_cascade_res` | 1024 |  |  | 2 |  |
| `static_shadow_res` | 4096 |  |  | 2 |  |
| `viewmodel_selfshadow` | 1 |  |  | 2 |  |
| `static_shadow` | 3 |  |  | 2 |  |
| `static_shadow_use_d16` | 0 |  |  | 2 |  |
| `mat_cloudmask` | 1 |  |  | 2 |  |
| `mat_sync_rt` | 0 |  |  | 16384 |  |
| `cpu_level` | 2 |  |  | 2 |  |
| `mem_level` | 2 |  |  | 2 |  |
| `gpu_mem_level` | 0 |  |  | 2 |  |
| `gpu_vram_size_mb` | 0 |  |  | 2 |  |
| `mat_picmip` | 0 | 0 | 4 | 1073741824 |  |
| `mat_forceaniso` | 2 | 0 | 16 | 1073741824 |  |
| `mat_filterlightmaps` | 1 |  |  | 2 |  |
| `mat_filtertextures` | 1 |  |  | 2 |  |
| `mat_mipmaptextures` | 1 |  |  | 2 |  |
| `mat_mip_linear` | 1 |  |  | 1073741824 |  |
| `mat_showmiplevels` | 0 |  |  | 16384 |  |
| `r_WaterDrawRefraction` | 1 |  |  | 2 |  |
| `r_ditherFade` | 1 |  |  | 16384 |  |
| `r_rimlight` | 0 |  |  | 2 |  |
| `cloak_enabled` | 1 |  |  | 16384 |  |
| `lightmap_realtimeshadows` | 1 |  |  | 2 |  |
| `lightmap_realtimelight` | 1 |  |  | 2 |  |
| `mat_diffuse` | 1 |  |  | 2 |  |
| `mat_showlowresimage` | 0 |  |  | 16384 |  |
| `mat_fastnobump` | 0 |  |  | 16384 |  |
| `shadow_maxdynamic` | 4 |  |  | 1073741824 |  |
| `mat_global_lighting` | 0 |  |  | 2 |  |
| `mat_disable_lightmaps` | 0 |  |  | 16384 |  |
| `mat_disable_model_ambient` | 0 |  |  | 16384 |  |
| `showfps_max_ms` | 32 |  |  | 524288 |  |
| `showmap_enabled` | 1 |  |  | 524288 |  |
| `showfps_enabled` | 0 |  |  | 524288 |  |
| `showfps_smoothtime` | 0.5 |  |  | 2 |  |
| `showfps_heightpercent` | 0.25 |  |  | 2 |  |
| `showinput_enabled` | 0 |  |  | 524288 |  |
| `showfps_spinner` | 0 |  |  | 2 |  |
| `shownet_enabled` | 0 |  |  | 524288 |  |
| `showmem_enabled` | 0 |  |  | 524288 |  |
| `showio_enabled` | 0 |  |  | 524288 |  |
| `showbot_enabled` | 0 |  |  | 524288 |  |
| `showassets_enabled` | 0 |  |  | 524288 |  |
| `showmem_cheaptrack_features` | 0 |  |  | 524288 |  |
| `showmem_cheaptrack_datatypes` | 0 |  |  | 524288 |  |
| `showmem_cheaptrack_sources` | 0 |  |  | 524288 |  |
| `showmem_sbh_stats` | 0 |  |  | 524288 |  |
| `showfs_async_file_handles` | 0 |  |  | 524288 |  |
| `showmem_mode_top` | 0 |  |  | 524288 |  |
| `showmem_mode_bottom` | 3 |  |  | 524288 |  |
| `cl_snapshot_draw` | 0 |  |  | 524288 |  |
| `mat_repeat_state_changes_after_submit` | 1 |  |  | 1073741824 |  |
| `mat_reset_contexts_after_deferred_submit` | 1 |  |  | 1073741824 |  |
| `mat_materialmip_other_0` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_world_0` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_model_0` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_cockpit_0` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_character_0` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_other_1` | 1 1 1 1 |  |  | 2 |  |
| `mat_materialmip_world_1` | 0 0 1 1 |  |  | 2 |  |
| `mat_materialmip_model_1` | 1 0 1 1 |  |  | 2 |  |
| `mat_materialmip_cockpit_1` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_character_1` | 0 0 1 1 |  |  | 2 |  |
| `mat_materialmip_other_2` | 1 1 1 1 |  |  | 2 |  |
| `mat_materialmip_world_2` | 0 1 1 1 |  |  | 2 |  |
| `mat_materialmip_model_2` | 1 1 1 1 |  |  | 2 |  |
| `mat_materialmip_cockpit_2` | 0 0 0 0 |  |  | 2 |  |
| `mat_materialmip_character_2` | 1 0 1 1 |  |  | 2 |  |
| `mat_materialmip_other_3` | 1 1 1 1 |  |  | 2 |  |
| `mat_materialmip_world_3` | 1 1 2 2 |  |  | 2 |  |
| `mat_materialmip_model_3` | 1 1 2 2 |  |  | 2 |  |
| `mat_materialmip_cockpit_3` | 1 0 0 1 |  |  | 2 |  |
| `mat_materialmip_character_3` | 1 1 2 2 |  |  | 2 |  |
| `mat_materialmip_other_4` | 3 3 3 3 |  |  | 2 |  |
| `mat_materialmip_world_4` | 3 3 3 3 |  |  | 2 |  |
| `mat_materialmip_model_4` | 3 3 3 3 |  |  | 2 |  |
| `mat_materialmip_cockpit_4` | 3 3 3 3 |  |  | 2 |  |
| `mat_materialmip_character_4` | 3 3 3 3 |  |  | 2 |  |
| `dof_overrideParams` | 0 |  |  | 2 |  |
| `dof_nearDepthStart` | 7.5 |  |  | 2 |  |
| `dof_nearDepthEnd` | 7.7 |  |  | 2 |  |
| `dof_farDepthStart` | 2000 |  |  | 2 |  |
| `dof_farDepthEnd` | 3000 |  |  | 2 |  |
| `dof_monitorNearDepthStart` | 0 |  |  | 2 |  |
| `dof_monitorNearDepthEnd` | 0 |  |  | 2 |  |
| `dof_monitorFarDepthStart` | 4000 |  |  | 2 |  |
| `dof_monitorFarDepthEnd` | 5000 |  |  | 2 |  |
| `mat_postprocess_enable` | 1 |  |  | 16384 |  |
| `mat_bloom_streak_amount` | 0.0 |  |  | 2 |  |
| `mat_bloom_streak_exponent_post` | 1.0 |  |  | 2 |  |
| `mat_sharpen_amount` | 1.0 |  |  | 2 |  |
| `mat_sharpen_width` | 1.0 |  |  | 2 |  |
| `mat_sharpen_threshold` | 0.5 |  |  | 2 |  |
| `monitor_mat_sharpen_amount` | 2.0 |  |  | 2 |  |
| `mat_debug_tonemapping` | 5 |  |  | 2 |  |
| `mat_debug_tonemapping_disable` | 0 |  |  | 2 |  |
| `mat_debug_tonemapping_fb_blend` | 0.5 | 0 |  | 2 |  |
| `mat_debug_tonemapping_linear_segment_end` | 0.35 | 0 |  | 2 |  |
| `mat_debug_tonemapping_toe` | 0.3 |  |  | 2 |  |
| `mat_debug_tonemapping_mid1` | 10.0 |  |  | 2 |  |
| `mat_debug_tonemapping_mid2` | 1.5 |  |  | 2 |  |
| `mat_debug_tonemapping_shoulder` | 0.5 |  |  | 2 |  |
| `mat_debug_tonemapping_always_use_lut` | 0 |  |  | 2 |  |
| `mat_debug_tonemapping_lut_w` | 33 |  |  | 2 |  |
| `mat_debug_tonemapping_lut_h` | 33 |  |  | 2 |  |
| `mat_debug_tonemapping_lut_d` | 33 |  |  | 2 |  |
| `mat_hdr_debug_heatmap` | 0 |  |  | 2 |  |
| `mat_hdr_debug_heatmap_min_nits` | 1 |  |  | 2 |  |
| `mat_hdr_debug_heatmap_max_nits` | 4096 |  |  | 2 |  |
| `mat_debug_luminance` | 0 |  |  | 2 |  |
| `mat_debug_luminance_min` | 0.0 |  |  | 2 |  |
| `mat_debug_luminance_max` | 1.0 |  |  | 2 |  |
| `mat_debug_grayscale` | 0 |  |  | 2 |  |
| `ssao_show` | 0 |  |  | 2 |  |
| `mat_debug_postprocess_allowed` | 0 |  |  | 2 | bool |
| `cloak_pilotNoiseFactor` | 0.25 |  |  | 8194 |  |
| `cloak_pilotTint1` | 0.35 |  |  | 8194 |  |
| `cloak_pilotTint2` | 0.5 |  |  | 8194 |  |
| `cloak_pilotTint3` | 0.65 |  |  | 8194 |  |
| `glitch_aberrationScale` | 10 |  |  | 8194 |  |
| `cloak_pilotBrightenAdd` | 0.0 |  |  | 8194 |  |
| `cloak_pilotAberrationScale` | 3.0 |  |  | 8194 |  |
| `noise_filter_scale` | 0.006 |  |  | 16777216 |  |
| `mat_enable_ssr` | 0 |  | 1 | 2 |  |
| `adjustableCharacterBoostIndirectDiffuse` | 1.5 |  |  | 2 |  |
| `mat_reset_tex_stream_when_unloading` | 1 |  |  | 1073741824 |  |
| `gfx_desaturate_force` | 0 |  |  | 2 |  |
| `rt_worker` | 1 |  |  | 524288 |  |
| `rt_sleep` | 1 |  |  | 524288 |  |
| `rt_forcewake` | 0 |  |  | 2 |  |
| `mat_sync_rt_flushes_gpu` | 0 |  |  | 2 |  |
| `stream_addnoise` | 0 |  |  | 2 |  |
| `stream_overlay` | 0 |  |  | 2 |  |
| `stream_memory` | 298000 |  |  | 1073741824 |  |
| `stream_memory_while_loading` | 0 |  |  | 2 |  |
| `stream_memory_ignore` | 0 |  |  | 1073741826 |  |
| `stream_enable` | 1 |  |  | 2 |  |
| `stream_pause` | 0 |  |  | 2 |  |
| `stream_mode` | default |  |  | 1073741826 |  |
| `stream_drop_unused` | 0 |  |  | 2 |  |
| `stream_overlay_mode` | short |  |  | 2 |  |
| `stream_picmip` | 2 |  |  | 2 |  |
| `stream_async_resource_creation_on_pc` | 1 |  |  | 1073741824 |  |
| `stream_memory_min` | 0 |  |  | 1073741824 |  |
| `stream_texture_bandwidth` | 1024 |  |  | 1073741824 |  |
| `stream_never_high_priority_frac` | 0.0125 |  |  | 2 |  |
| `stream_load_after_drop` | 0 |  |  | 2 |  |
| `inflight_stream_texture_max` | 8 | 1 | 8 | 2 |  |
| `texmgr_tsaa_format` | 0 |  |  | 2 |  |
| `r_delay_texture_destroy` | 1 |  |  | 2 |  |
| `stream_highest_quality_pc` | 0 |  |  | 2 | bool |
| `stream_low_mips_to_batch` | 2 |  |  | 2 | int |
| `stream_depth_prepass_material` | 1 |  |  | 2 |  |
| `mat_cubemap_dir_norm_enable` | 0 |  |  | 2 |  |
| `mat_cubemap_dir_norm_bias` | 0.0001 |  |  | 2 |  |
| `mat_cubemap_dir_norm_max_sh_directionality` | 0.7 |  |  | 2 |  |
| `mat_cubemap_dir_norm_sky_auto_intensity` | 1 |  |  | 2 |  |
| `mat_cubemap_dir_norm_sky_intensity_prior_weight` | 0.2 |  |  | 2 |  |
| `mat_cubemap_streaming_fade_duration` | 1 |  |  | 2 |  |
| `mat_cubemap_streaming_max_requests` | 4 |  |  | 2 |  |
| `mat_cubemap_streaming_continuous_streaming` | 0 |  |  | 16384 |  |
| `mat_cubemap_streaming_enabled` | 1 |  |  | 16384 |  |
| `mat_cubemap_streaming_max_samples` | 16 |  | 64 | 16384 |  |
| `mat_autoexposure_max_luminance` | 10.0 |  |  | 2 |  |
| `mat_use_alloc_for_tex_streaming` | 1 |  |  | 1073741824 |  |
| `mat_gpu_buffer_wait_for_fence` | 0 |  |  | 2 |  |
| `mat_gpu_buffer_min_commit_mb` | 4 |  |  | 1073741824 |  |
| `mat_gpu_buffer_usage_increase_factor` | 0.25 |  |  | 2 |  |
| `mat_gpu_buffer_usage_decrease_factor` | 0.005 |  |  | 2 |  |
| `gfx_growablebuffer_debug_force_decommit` | 0 |  |  | 2 |  |
| `gfx_growablebuffer_debug` | 0 |  |  | 2 |  |
| `gfx_amdUseLowLatency` | 1 |  |  | 524416 |  |
| `gfx_nvnUseLowLatency` | 1 |  |  | 524416 |  |
| `gfx_nvnUseLowLatencyBoost` | 0 |  |  | 524416 |  |
| `gfx_forceAllowedLowLatencyMode` | -1 |  |  | 2 |  |
| `gfx_vrs_enabled` | 1 |  |  | 2 |  |
| `gfx_vrs_override_baserate` | 0 |  |  | 2 |  |
| `gladcard_cache_enabled` | 1 |  |  | 2 |  |
| `gladcard_cache_debugging_enabled` | 0 |  |  | 2 |  |
| `gladcard_precache_concurrency` | 2 |  |  | 2 |  |
| `ignore_material_flags_for_decals` | 0 |  |  | 2 |  |
| `r_particle_low_res_indirect` | 0 |  |  | 2 |  |
| `r_heightmapRendererShadowStaticBias` | 5.0 |  |  | 2 | float 0 10 |
| `r_heightmapRendererShadowDynamicBias` | 0 |  |  | 2 | float 0 5 |
| `r_heightmapRendererShadowStaticLodErrorThres` | 5.0 |  |  | 2 | float 0 10 |
| `r_heightmapRendererLodPixelErrorThres` | 6 |  |  | 2 | float 0 10 |
| `highlight_draw` | 1 |  |  | 2 |  |
| `highlight_lazy_clear_buffers` | 0 |  |  | 2 |  |
| `highlight_object_max_count` | 255 |  |  | 2 |  |
| `highlight_enable_discard` | 1 |  |  | 2 |  |
| `directlighting_mode` | 1 |  |  | 2 |  |
| `directlighting_debug` | 0 |  |  | 2 |  |
| `directlighting_debugout` | 0 |  |  | 16384 |  |
| `directlighting_debug_clusters` | 0 |  |  | 2 |  |
| `directlighting_debug_freeze` | 0 |  |  | 16384 |  |
| `directlighting_debug_lightvolume` | 0 |  |  | 16384 |  |
| `directlighting_debug_lightidx` | -1 |  |  | 16384 |  |
| `directlighting_debugpick` | 0 |  |  | 16384 |  |
| `directlighting_debugpick_freeze` | 0 |  |  | 16384 | bool |
| `directlighting_debugpick_highlight` | 3 |  |  | 16384 |  |
| `directlighting_debugpick_drawmode` | 0 |  |  | 16384 |  |
| `directlighting_debugpick_ztest` | 0 |  |  | 16384 | bool |
| `clusteredlighting_pixels_per_cluster` | 32 |  |  | 16384 |  |
| `clusteredlighting_cluster_depth` | 16 |  |  | 16384 |  |
| `clusteredlighting_z_first_far` | 200 |  |  | 16384 |  |
| `clusteredlighting_z_last` | 20000 |  |  | 16384 |  |
| `clusteredlighting_veryfar_enabled` | 1 |  |  | 16384 |  |
| `clusteredlighting_veryfar_minsize` | 3000 |  |  | 16384 |  |
| `clusteredlighting_cluster_depth_lobby` | 12 |  |  | 16384 |  |
| `clusteredlighting_z_first_far_lobby` | 200 |  |  | 16384 |  |
| `clusteredlighting_z_last_lobby` | 1400 |  |  | 16384 |  |
| `clusteredlighting_skip_behind_depth` | 2 |  |  | 16384 |  |
| `clusteredlighting_rasterize` | 2 |  |  | 16384 |  |
| `clusteredlighting_2dbounds` | 3 |  |  | 16384 |  |
| `clusteredlighting_light_importance_threshold` | 0 |  |  | 2 |  |
| `clusteredlighting_enable_fulllights` | 1 |  |  | 16384 |  |
| `clusteredlighting_enable_shlights` | 0 |  |  | 16384 |  |
| `clusteredlighting_enable_quad_dist` | -1 |  |  | 2 |  |
| `clusteredlighting_no_realtime_check` | 0 |  |  | 16384 |  |
| `particle_lighting_single_pass` | 1 |  |  | 2 |  |
| `particle_lighting_allow_normal_maps` | 1 |  |  | 2 |  |
| `particle_lighting_size` | 32 |  |  | 2 |  |
| `particle_lighting_clear_enable` | 0 |  |  | 2 |  |
| `r_particle_low_res_tiled_clear` | 1 |  |  | 2 |  |
| `r_particle_low_res_predraw` | 0 |  |  | 1073741824 |  |
| `r_runtimeVirtualTextureDistanceStreamingScale` | 1.5 |  |  | 10 | float 1 10 |
| `r_runtimeVirtualTextureDistanceStreamingMipBiasLerp` | 0.05 |  |  | 10 | float 0 0.1 |
| `r_runtimeVirtualTextureAllowStreamRequests` | 1 |  |  | 10 | bool |
| `r_runtimeVirtualTextureCompositeStochasticTextureBlendExponent` | 4 |  |  | 10 | float |
| `r_runtimeVirtualTextureCompositeRequestMipDistMax` | 2.25 |  |  | 10 | float 0 10 |
| `r_runtimeVirtualTextureCompositeMipBiasMotionWeight` | 20.0 |  |  | 10 | float 0 100 |
| `r_runtimeVirtualTextureCompositeMipBiasMotionMax` | 0.1 |  |  | 10 | float 0 1 |
| `r_runtimeVirtualTextureDecalMinPixelWidth` | 4 |  |  | 10 | float |
| `r_runtimeVirtualTextureDecalBlockCullAlphaCutoff` | 0.008 |  |  | 10 | float |
| `r_runtimeVirtualTextureMipBiasBase` | 0.0 |  |  | 10 | float |
| `r_runtimeVirtualTextureMipBiasPerMissedAllocation` | 0.1 |  |  | 10 | float |
| `r_runtimeVirtualTextureMipBiasLerp` | 0.01 |  |  | 10 | float |
| `r_runtimeVirtualTextureWriteIdsAndWeightsOptimized` | 0 |  |  | 10 | bool |
| `spam_skinning_matrices_used` | 0 |  |  | 2 |  |
| `spam_skinning_matrices_used_detailed` | 0 |  |  | 2 |  |
| `ssao_upsample_ranged` | 1 |  |  | 2 |  |
| `ssao_upsample_ranged_midsize` | 2.0 |  |  | 2 |  |
| `ssao_allow_partial` | 0 |  |  | 2 |  |
| `ssao_downsample_scale` | 1.f | 0.25 | 1 | 1073741824 |  |
| `ssao_max_res` | 1080 |  |  | 2 |  |
| `ssao_max_res_threshold` | 1440 |  |  | 2 |  |
| `ssao_enabled` | 1 |  |  | 1073741824 |  |
| `ssao_tech` | 2 |  |  | 2 |  |
| `ssao_radius` | 118 |  |  | 2 |  |
| `ssao_radius_in_lobby` | 4 |  |  | 2 |  |
| `ssao_num_directions` | 8 |  |  | 2 |  |
| `ssao_num_steps` | 4 |  |  | 2 |  |
| `ssao_snap_uv` | 1 |  |  | 2 |  |
| `ssao_jitter_scale` | 0.5 |  |  | 2 |  |
| `ssao_blur` | 1 |  |  | 2 |  |
| `ssao_on_everything` | 0 |  |  | 2 |  |
| `ssao_blur_edge_sharpness` | 0 |  |  | 2 |  |
| `ssao_depth_max` | 10000 |  |  | 2 |  |
| `hbao_intensity` | 3 |  |  | 2 |  |
| `gtao_intensity` | 1.65 |  |  | 2 |  |
| `gtao_intensity_in_lobby` | 6 |  |  | 2 |  |
| `ssao_exponent` | 1.4 |  |  | 2 |  |
| `hbao_angle_bias` | 6 |  |  | 2 |  |
| `hbaobasic_tangent_bias` | 25 |  |  | 2 |  |
| `gtao_angle_bias` | 0 |  |  | 2 |  |
| `gtao_thickness_heuristic` | 0.2 |  |  | 2 |  |
| `hbao_stepsize_random` | 0.5 |  |  | 2 |  |
| `ssao_force_legacy` | 1 |  |  | 1073741824 |  |
| `ssao_blur_slope_threshold` | 0.0005 |  |  | 2 |  |
| `ssao_blur_4x4` | 0 |  |  | 2 |  |
| `ssao_blur_quality` | 1 |  |  | 2 |  |
| `ssao_temporal_noise` | 1 |  |  | 2 |  |
| `ssso_radius` | 50 |  |  | 2 |  |
| `ssso_num_steps` | 1 |  |  | 2 |  |
| `ssso_enabled` | 0 |  |  | 2 |  |
| `ssso_intensity` | 1.65 |  |  | 2 |  |
| `ssso_cone_angle` | 15.0 |  |  | 2 |  |
| `ssso_exponent` | 1.4 |  |  | 2 |  |
| `tsaa_curframeblendamount` | 0.05 |  |  | 2 |  |
| `tsaa_blendfactorincreasewhenunoccluded` | 5.0 |  |  | 2 |  |
| `tsaa_blendfactormaxesoutatvelocity` | 0.25 |  |  | 2 |  |
| `tsaa_blendfactorincreaseatmaxvelocity` | 4.0 |  |  | 2 |  |
| `tsaa_neighborhoodclamping` | 1 |  |  | 2 |  |
| `tsaa_neighborhoodclampingsoftened` | 1 |  |  | 2 |  |
| `tsaa_fixneighborhoodclamping` | 1 |  |  | 2 |  |
| `tsaa_blendfactoroverride` | -1 |  |  | 2 |  |
| `tsaa_blendfactormodulationonsparklesandunocclusion` | 1 |  |  | 2 |  |
| `tsaa_debugresponsiveflag` | 0 |  |  | 2 |  |
| `vfc_clusteredlighting_pixels_per_cluster` | 8 |  |  | 16384 |  |
| `vfc_clusteredlighting_skip_behind_depth` | 1 |  |  | 16384 |  |
| `vfc_clusteredlighting_rasterize` | 2 |  |  | 16384 |  |
| `vfc_clusteredlighting_2dbounds` | 3 |  |  | 16384 |  |
| `vfog_perf_level` | -1 |  |  | 16384 |  |
| `vfog_enable` | 1 |  |  | 16384 |  |
| `vfog_enable_taa` | 1 |  |  | 2 |  |
| `vfog_enable_apply_blur` | 1 |  |  | 2 |  |
| `vfog_debug_show_filled_clusters` | 0 |  |  | 2 |  |
| `vfog_out_of_frustrum_sample_count` | 4 |  |  | 2 |  |
| `vfog_znear` | 5 |  |  | 2 |  |
| `vfog_zfar` | 100000 |  |  | 2 |  |
| `vfog_thin_surface_factor` | 0 |  |  | 2 |  |
| `vfog_debug_freeze_cbuf` | 0 |  |  | 2 |  |
| `vfog_debug_freeze_volumebuf` | 0 |  |  | 2 |  |
| `vfog_debug_print_num_volumes_in_frame` | 0 |  |  | 2 |  |
| `vfog_fogbuffer_x` | 160 |  |  | 16384 |  |
| `vfog_fogbuffer_y` | 88 |  |  | 16384 |  |
| `vfog_fogbuffer_z` | 64 |  |  | 16384 |  |
| `r_volumetric_lighting_enabled` | 2 |  |  | 2 |  |
| `r_volumetric_lighting_defer_init` | 0 |  |  | 16384 |  |
| `r_volumetric_lighting_blur_type` | 1 |  |  | 2 |  |
| `r_volumetric_lighting_blur_count` | 2 |  |  | 2 |  |
| `r_volumetric_lighting_numSteps` | 10 |  |  | 2 |  |
| `r_volumetric_lighting_rotate_dither` | 0 |  |  | 2 |  |
| `r_volumetric_lighting_min_relative_contribution` | 0.02 |  |  | 2 |  |
| `r_water_rendering_enabled` | 1 |  |  | 2 |  |
| `r_water_wireframe` | 0 |  |  | 2 |  |
| `r_water_draw_mode` | 0 |  |  | 2 |  |
| `r_water_wave_debug` | 0 |  |  | 2 |  |
| `r_water_render_only_body` | -1 |  |  | 2 |  |
| `r_water_force_envmap` | -1 |  |  | 2 |  |
| `r_water_draw_env_volumes` | 0 |  |  | 2 |  |
| `r_water_use_irradiance_volume` | 0 |  |  | 2 |  |
| `r_watersim_enabled_override` | -1 |  |  | 2 |  |
| `r_watersim_debug` | 0 |  |  | 2 |  |
| `wind_enabled` | 1 |  |  | 2 |  |
| `wind_speed_multiplier` | 1 |  |  | 10 |  |
| `wind_speed_multiplier_fx` | 1 |  |  | 10 |  |
| `mat_slopescaledepthbias_decal` | -4 |  |  | 16386 |  |
| `mat_depthbias_decal` | -16 |  |  | 16386 |  |
| `mat_depthbiasclamp_decal` | -0.001 |  |  | 16386 |  |
| `mat_slopescaledepthbias_ui` | -1.7 |  |  | 16386 |  |
| `mat_depthbias_ui` | -50 |  |  | 16386 |  |
| `mat_depthbiasclamp_ui` | -0.001 |  |  | 16386 |  |
| `mat_slopescaledepthbias_normal` | 0.0f |  |  | 16386 |  |
| `mat_depthbias_normal` | 0 |  |  | 16386 |  |
| `mat_depthbiasclamp_normal` | 0 |  |  | 16386 |  |
| `mat_slopescaledepthbias_shadowmap` | 2 |  |  | 16386 |  |
| `mat_depthbias_shadowmap` | 0 |  |  | 16386 |  |
| `mat_depthbiasclamp_shadowmap` | 0 |  |  | 16386 |  |
| `mat_slopescaledepthbias_zfill` | 2 |  |  | 16386 |  |
| `mat_depthbias_zfill` | 16 |  |  | 16386 |  |
| `mat_depthbiasclamp_zfill` | 0 |  |  | 16386 |  |
| `mat_depthbias_tightshadowmap` | 10000 |  |  | 16386 |  |
| `gamma_scale` | 1.0 |  |  | 2 |  |
| `mat_vsyncMode` | 1 |  |  | 2 |  |
| `mat_letterbox_aspect_goal` | 1.6 |  |  | 2 |  |
| `mat_letterbox_aspect_min` | 1.59 | 1 | 2 | 1073741824 |  |
| `mat_no_stretching` | 0 |  |  | 1073741824 |  |
| `mat_wide_pillarbox` | 1 |  |  | 1073741824 |  |
| `mat_letterbox_aspect_max` | 100.0 |  |  | 2 |  |
| `mat_minimize_on_alt_tab` | 0 |  |  | 1073741824 |  |
| `mat_submit_multiple_contexts_at_once` | 1 |  |  | 1073741824 |  |
| `fullscreen_enabled` | 0 |  |  | 2 |  |
| `vram_ignore_driver_budget` | 0 |  |  | 2 |  |
| `mat_instancing` | 1 |  |  | 2 |  |
| `mat_envmap_scale` | 1.0 |  |  | 2 |  |
| `mat_autoexposure_force_value` | 0.0 |  |  | 1073758208 |  |
| `directlighting_falloff` | 1 |  |  | 2 |  |
| `directlighting_falloff_cap` | 0.3 |  |  | 2 |  |
| `directlighting_global_mul` | 1.0 |  |  | 2 |  |
| `mat_pbr_falloff_bias` | 20.0 |  |  | 2 |  |
| `directlighting_emissive_mul` | 1.0 |  |  | 2 |  |
| `dlight_lumen_conversion` | 71.8 |  |  | 16384 |  |
| `mat_hide_sun_in_last_cascade` | 0 |  |  | 2 |  |
| `mat_disable_lightmap_ambient` | 0 |  |  | 16384 |  |
| `mat_debug_alpha_mask_threshold` | 0.01 |  |  | 2 |  |
| `mat_exposure_counteraction_override` | -1 |  |  | 16384 |  |
| `mat_new_sky_ambient_weight` | 0 |  |  | 2 |  |
| `mat_force_r5ao_model` | 0 |  |  | 2 |  |
| `mat_dynamic_cubemap_blending` | 1 |  |  | 2 |  |
| `mat_enable_emissive_fade` | 1 |  |  | 16384 |  |
| `shadow_minvariance` | 0.00001 |  |  | 16384 |  |
| `shadow_bleedfudge` | 0.0 |  |  | 16384 |  |
| `shadow_pcf_bias` | 0.0 |  |  | 16384 |  |
| `shadow_pcf_kernel_width` | 2 | 0 | 3 | 16384 |  |
| `mat_force_irradiance_volume` | 0 |  |  | 16384 |  |
| `rprof_prune_path_from_draw_events` | 0 |  |  | 2 |  |
| `gfx_paranoid_flushing` | 0 |  |  | 2 |  |
| `gfx_dump_shaders` | 0 |  |  | 2 |  |
| `global_lighting_partial_buffer` | 1 |  |  | 2 |  |
| `pixvis_maxquads` | 256 |  |  | 16384 |  |
| `pso_max_cache_size_MB` | 1000 |  |  | 2 |  |
| `pso_use_threads_for_debug` | 1 |  |  | 2 |  |
| `pso_send_store_error_to_backtrace` | 0 |  |  | 1073741824 |  |
| `enable_non_fatal_error_reports` | 1 |  |  | 524288 |  |
| `non_fatal_error_report_period_seconds` | 3600 |  |  | 524288 |  |
| `cl_allow_small_display_size_detection_windows` | 1 |  |  | 2 |  |
| `cl_small_display_detection_size` | 241 |  |  | 2 |  |
| `raw_input_collection_disable` | 0 |  |  | 8194 |  |
| `raw_input_deadzone` | 0 |  |  | 8194 |  |
| `sv_player_input_experimental_framework` | 1 |  |  | 524288 |  |
| `raw_input_client_send_enable` | 0 |  |  | 524320 |  |
| `raw_input_fileoutput_cl` | 0 |  |  | 2 |  |
| `standardHandshake` | 0 |  |  | 8194 |  |
| `PATCH_allow` | 1 |  |  | 524288 |  |
| `PATCH_forceRunDirectory` |  |  |  | 524288 |  |
| `PATCH_want_version` |  |  |  | 2 |  |
| `PATCH_using_version` |  |  |  | 2 |  |
| `PATCH_installed_version` |  |  |  | 2 |  |
| `PATCH_installed_ui_rpak_version` |  |  |  | 2 |  |
| `PATCH_staged_version` |  |  |  | 2 |  |
| `PATCH_file_endpoint` | fastpatch-general.r5prod.stryder.respawn.com |  |  | 2 |  |
| `PATCH_rules_endpoint` | fastpatch-rules.r5prod.stryder.respawn.com |  |  | 2 |  |
| `PATCH_ingameui` | 1 |  |  | 524288 |  |
| `PATCH_ingameui_interval` | 3600 |  |  | 524288 |  |
| `PTCH_maxRetriesFiles` | 1 |  |  | 2 |  |
| `PTCH_maxRetriesRules` | 1 |  |  | 2 |  |
| `PTCH_blocking_maxduration` | 12.0 |  |  | 524288 |  |
| `PTCH_use_alt_endpoint` | 0 |  |  | 524288 |  |
| `PTCH_stage_timeout_file` | 200 |  |  | 524288 |  |
| `PTCH_stage_timeout_rules` | 200 |  |  | 524288 |  |
| `PTCH_allways_stage` | 0 |  |  | 524288 |  |
| `PTCH_allow_stage_logic` | 1 |  |  | 524288 |  |
| `PTCH_seconds_stage_polls` | 1800 |  |  | 2 |  |
| `PTCH_max_active_staged_filegets` | 2 |  |  | 524288 |  |
| `PTCH_stage_maxRetries` | 3 |  |  | 524288 |  |
| `r_modeldecal_maxtotal` | 75 |  |  | 2 |  |
| `r_modeldecal_transform_non_rigid` | 1 |  |  | 2 |  |
| `r_deferred_decals` | 1 |  |  | 2 |  |
| `r_fix_decal_mirroring` | 1 |  |  | 2 |  |
| `r_allow_unattached_skinned_decals` | 1 |  |  | 2 |  |
| `mat_filter_null_mesh_data` | 1 |  |  | 2 |  |
| `prop_front_to_back_opt` | 1 |  |  | 2 |  |
| `load_base_lods_synchronously` | 0 |  |  | 1073741824 |  |
| `r_skin_skip_invalid_materials` | 1 |  |  | 1073741824 |  |
| `rui_textcache_logstats_period` | 0 |  |  | 2 |  |
| `metrichttp_enabled` | 0 |  |  | 2 |  |
| `metrichttp_max_pending_http_requests` | 300 |  |  | 2 |  |
| `metrichttp_reset_on_level_shutdown` | 1 |  |  | 2 |  |
| `metric_update_interval` | 1 |  |  | 2 |  |
| `metric_recent_period` | 5 |  |  | 2 |  |
| `metricmanagernet_enabled` | 0 |  |  | 2 |  |
| `metricmanagernet_update_interval` | 0.25 |  |  | 2 |  |
| `metricmanagernet_reset_on_level_shutdown` | 1 |  |  | 2 |  |
| `perfcharts_killswitch` | 0 |  |  | 2 |  |
| `perfcharts_pin_enabled` | 1 |  |  | 2 |  |
| `perfcharts_json_builder` | 1 |  |  | 2 |  |
| `perfcharts_pin_print` | 0 |  |  | 2 |  |
| `perfcharts_cmetric_pin_verbosity` | 1 |  |  | 2 |  |
| `perfcharts_io_metrics_verbosity` | 0 |  |  | 2 |  |
| `perfcharts_send_unlockedFPS` | 1 |  |  | 2 |  |
| `perfcharts_SendDataBlock` | 0 |  |  | 2 |  |
| `perfcharts_heartbeat_enabled` | 1 |  |  | 2 |  |
| `perfcharts_heartbeat_debug` | 0 |  |  | 2 |  |
| `perfcharts_heartbeat_force` | 0 |  |  | 2 |  |
| `perfcharts_heartbeat_interval` | 900 |  |  | 2 |  |
| `status_tracker_enabled` | 1 |  |  | 2 |  |
| `status_tracker_log_events` | 0 |  |  | 524288 |  |
| `status_tracker_send_dev_telemetry` | 1 |  |  | 524288 |  |
| `status_tracker_sleep_time_ms` | 10000 |  |  | 524288 |  |
| `jt_help_with_anything_ignore_preference` | 0 |  |  | 2 |  |
| `watchdog_time_milliseconds` | 0 |  |  | 524288 |  |
| `watchdog_ignore_time_seconds` | 15 |  |  | 524288 |  |
| `watchdog_sleep_time_milliseconds` | 1000 |  |  | 524288 |  |
| `watchdog_low_fps_report_threshold` | 0 |  |  | 524288 |  |
| `watchdog_low_fps_report_time_seconds` | 0 |  |  | 524288 |  |
| `watchdog_dialog` | 1 |  |  | 524288 |  |
| `watchdog_noassert` | 0 |  |  | 2 |  |
| `watchdog_debug` | 0 |  |  | 2 |  |
| `watchdog_active_in_debugger` | 0 |  |  | 2 |  |
| `watchdog_active_during_assert_reporting` | 0 |  |  | 2 |  |
| `watchdog_log_thread_callstacks` | 1 |  |  | 2 |  |
| `mem_rolling_incremental_compaction` | 1 |  |  | 16384 |  |
| `jt_use_hyper_threads` | 0 |  |  | 2 |  |
| `jt_yield_spin` | 0 |  |  | 2 |  |
| `jt_batch_cnt` | 1 |  |  | 2 |  |
| `jt_cpu_counter_perf` | 0 |  |  | 2 |  |
| `print_timeprefix_utc` | 0 |  |  | 2 |  |
| `fatal_error_signal_abort` | 1 |  |  | 524288 |  |
| `sv_XLOG_telemetry_shortcircuit` | 0 |  |  | 8194 |  |
| `cheap_track_disabled` | 0 |  |  | 524288 |  |
| `cheap_track_dev_telemetry_period_seconds` | 20 |  |  | 524288 |  |
| `cheap_track_dev_telemetry_send_datatypes` | 0 |  |  | 524288 |  |
| `mem_saving_trigger_mb` | 10 |  |  | 524288 |  |
| `mem_saving_use_factor` | 10 |  |  | 524288 |  |
| `mem_saving_release_mb` | 40 |  |  | 524288 |  |
| `mem_saving_request_mb` | 20 |  |  | 524288 |  |
| `mem_saving_vram_trigger_mb` | 256 |  |  | 1073741824 |  |
| `mem_saving_vram_release_mb` | 512 |  |  | 1073741824 |  |
| `mem_saving_vram_request_mb` | 20 |  |  | 1073741824 |  |
| `cheap_track_report_non_fatal_errors` | 1 |  |  | 524288 |  |
| `valve_relay_use_config_cache` | 1 |  |  | 2 |  |
| `valve_relay_debug_log_level` | 3 | 0 | 8 | 2 |  |
| `valve_relay_config_refresh_time` | 60 | 1 | 1440 | 2 |  |
| `valve_relay_cert_refresh_threshold` | 2 | 1 | 12 | 2 |  |
| `valve_relay_log_identity_lifetime` | 0 |  |  | 2 |  |
| `valve_relay_timeout_jitter` | 1 |  |  | 2 |  |
| `valve_relay_encrypt_traffic` | 1 |  |  | 2 |  |
| `valve_relay_exclusive_transport` | 0 |  |  | 2 |  |
| `valve_relay_id_max_size` | 4096 |  |  | 2 |  |
| `mem_runheapchecks` | 0 |  |  | 2 |  |
| `disable_bone_lods` | 0 |  |  | 2 |  |
| `csm_frustum_draw` | 0 |  |  | 2 |  |
| `csm_frustum_draw_lock` | 0 |  |  | 2 |  |
| `unblock_risky_file_changes` | 0 |  |  | 524288 |  |
| `cl_jiggle_bone_debug` | 0 |  |  | 16384 |  |
| `cl_jiggle_bone_debug_yaw_constraints` | 0 |  |  | 16384 |  |
| `cl_jiggle_bone_debug_pitch_constraints` | 0 |  |  | 16384 |  |
| `cl_jiggle_bone_invert` | 0 |  |  | 16384 |  |
| `cl_jiggle_bone_sanity` | 0 |  |  | 2 |  |
| `voice_volume_saveinterval` | 2 |  |  | 2 |  |
| `voice_force_volume` | -1.0 |  |  | 2 |  |
| `ui_posedebug_fade_in_time` | 0.2 |  |  | 147456 |  |
| `ui_posedebug_fade_out_time` | 0.8 |  |  | 147456 |  |
| `tts_usejob` | 0 |  |  | 2 |  |
| `XLOG_TLS_hostname` |  |  |  | 2 |  |
| `XLOG_telemetry_streams` |  |  |  | 2 |  |
| `XLOG_telemetry_buffer_sends_per_second` | 60 |  |  | 2 |  |
| `XLOG_telemetry_socket_recv_freq` | 0.3 |  |  | 2 |  |
| `XLOG_telemetry_socket_send_freq` | 30 |  |  | 2 |  |
| `XLOG_telemetry_shortcircuit` | 0 |  |  | 524288 |  |
| `XLOG_DigiCertGlobalRoot_usable` | 1 |  |  | 2 |  |
| `XLOG_TLS_trust_cert` | 0 |  |  | 2 |  |
| `XLOG_TLS_secure_conn` | 1 |  |  | 2 |  |
| `player_movingDeathThreshold` | 50 |  |  | 24576 |  |
| `anim_showstate` | -1 |  |  | 24578 |  |
| `anim_showstatelog` | 0 |  |  | 24578 |  |
| `mp_showgestureslots` | -1 |  |  | 24578 |  |
| `mp_maxbodyyaw` | 60 |  |  | 8194 |  |
| `mp_bodyyawrate` | 400 |  |  | 8194 |  |
| `mp_scaleAnimationSpeeds` | 1 |  |  | 8194 |  |
| `anim_playerMovementAngleMargin` | 10 |  |  | 8194 |  |
| `movement_anim_playback_minrate` | 0.25 |  |  | 8194 |  |
| `movement_anim_playback_maxrate` | 10 |  |  | 8194 |  |
| `movement_anim_sprint_playback_maxrate` | 1.25 |  |  | 8194 |  |
| `movement_anim_downed_playback_maxrate` | 2.5 |  |  | 8194 |  |
| `anim_player_ragdoll_fix` | 1 |  |  | 8194 |  |
| `animStateGestureSlotTestPlayerSeq` | 1 |  |  | 8194 |  |
| `play_melee_gesture_on_anim_end` | 1 |  |  | 8194 |  |
| `use_ziprail_activity` | 1 |  |  | 8194 |  |
| `rodeoed_anims_enabled` | 0 |  |  | 2 |  |
| `multiplayer_animstate_duck_fraction_threshold` | 0.2 |  |  | 8194 |  |
| `hover_vehicle_passenger_left_attachment_name` | passenger1 |  |  | 8194 |  |
| `player_allow_scaled_scripted_anims_3p` | 1 |  |  | 8194 |  |
| `ui_gameui_modal` | 0 |  |  | 2 |  |
| `ui_gameui_ctrlr_title` | 0 |  |  | 2 |  |
| `ui_DpadNavigationDeActive` | 1 |  |  | 2 |  |
| `script_showErrorDialogs` | 1 |  |  | 2 |  |
| `ui_lobby_noautostart` | 0 |  |  | 2 |  |
| `ui_fadexui_time` | 0.5 |  |  | 2 |  |
| `loaderrorsCount` | 0 |  |  | 2 |  |
| `loaderrorsNeedShown` | 0 |  |  | 2 |  |
| `mainmenu_background_movie` | media/frontend.bik |  |  | 2 |  |
| `ListPanel_DestroyElementWhenInvisible` | 1 |  |  | 2 |  |
| `playerListPartyColorR` | 179 |  |  | 2 |  |
| `playerListPartyColorG` | 255 |  |  | 2 |  |
| `playerListPartyColorB` | 204 |  |  | 2 |  |
| `chatroom_nameLength` | -1 |  |  | 2 |  |
| `chatroom_nameWidth` | -1 |  |  | 2 |  |
| `chatroom_useSlopSpace` | 0 |  |  | 2 |  |
| `chatroom_namePaddingX` | 12 |  |  | 2 |  |
| `playerListUseFriendColor` | 1 |  |  | 2 |  |
| `vgui_drawPolyShapes` | 0 |  |  | 2 |  |
| `ruiPanel_resArgName` | actualRes |  |  | 2 |  |
| `demo_ui_enable` |  |  |  | 2 |  |
| `demo_connect_string` |  |  |  | 2 |  |
| `ui_virtualnav_render` | 0 |  |  | 2 |  |
| `localClientPlayerCachedLevel` | 1 |  |  | 16777232 |  |
| `ui_loadingscreen_fadein_time` | 1.0 |  |  | 2 |  |
| `progressbar_allow_wrap` | 1 |  |  | 2 |  |
| `progressbar_high_precision` | 0 |  |  | 2 |  |
| `progressbar_single_bar` | 1 |  |  | 2 |  |
| `portal_pointpush_think_rate` | 0.05f |  |  | 24576 |  |
| `portal_pointpush_debug` | 0 |  |  | 24576 |  |
| `miles_sitrep_thres_count` | 180 |  |  | 2 |  |
| `miles_sitrep_cadence` | 10000 |  |  | 2 |  |
| `miles_dumpuploadtime` | 0 |  |  | 128 |  |
| `miles_test_sitrep` | 0 |  |  | 2 |  |
| `miles_sitrep_pin` | 1 |  |  | 2 |  |
| `miles_sitrep_window_begin` | 61200 |  |  | 2 |  |
| `miles_sitrep_window_end` | 82800 |  |  | 2 |  |
| `miles_sitrep_forceupload` | 0 |  |  | 2 |  |
| `miles_sitrep_forceupload_uniquenames` | 1 |  |  | 2 |  |
| `miles_spatialize_on` | 1 |  |  | 2 | bool |
| `miles_spatialize_front_degrees` | 45.0 |  |  | 2 | float 0 180 |
| `miles_spatialize_rear_degrees` | 120.0 |  |  | 2 | float 0 180 |
| `miles_spatialize_height_front_degrees` | 20.0 |  |  | 2 | float 0 180 |
| `miles_spatialize_height_degrees` | 80.0 |  |  | 2 | float 0 180 |
| `miles_spatialize_offplane_strength` | 0.4 |  |  | 2 | float 0 1 |
| `miles_spatialize_spread_factor` | 1 |  |  | 2 | float 0 1 |
| `miles_spatialize_channelPan_factor` | 1 |  |  | 2 | float 0 1 |
| `miles_spatialize_front_use_view_fov` | 0 |  |  | 2 | bool |
| `miles_spatialize_fovscalefactor` | 1 |  |  | 2 | float 0 5 |
| `miles_lfe_lowpass_hz` | 120 |  |  | 2 |  |
| `miles_lfe_lowpass_iterations` | 4 |  |  | 2 | int 1 8 |
| `miles_mbcompress` | 1 |  |  | 2 |  |
| `miles_devnet_screenshot_attach_samples` | 0 |  |  | 2 |  |
| `miles_devnet_screenshot_attach_dump` | 0 |  |  | 2 |  |
| `miles_ignore_timescale_ignores_stop` | 1 |  |  | 2 |  |
| `miles_timescale_rate_factor` | 1.4 |  |  | 2 | float |
| `miles_render_dir` |  |  |  | 2 |  |
| `miles_language` |  |  |  | 524288 | string choice [ "" english french german italian japanese korean mandarin polish russian spanish ] |
| `miles_load_lang_sources` | 1 |  |  | 2 |  |
| `miles_language_statsd` | 1 |  |  | 2 |  |
| `miles_metrics_ftsp` | 1 |  |  | 2 | bool |
| `miles_metrics_ftsp_daywindow` | 4 |  |  | 2 |  |
| `miles_metrics_ftsp_radius` | 500 |  |  | 2 | float |
| `miles_sitrep` | 1 |  |  | 2 |  |
| `miles_evtnamesindumps` | 1 |  |  | 2 |  |
| `miles_importancevol` | -1 |  |  | 2 |  |
| `miles_importancevol_factor` | 1 |  |  | 2 |  |
| `miles_importancevol_pow` | 1 |  |  | 2 |  |
| `miles_flagset` |  |  |  | 2 | string |
| `miles_bankpaging` | 1 |  |  | 2 |  |
| `miles_force_min_rpm` | 0 |  |  | 2 |  |
| `miles_channels` | 0 |  |  | 128 | enum 0(default) 1(invalid) 2(stereo) 3(invalid) 4(invalid) 5(invalid) 6(5.1) 7(invalid) 8(7.1) |
| `miles_channels_menuoption` | 1 |  |  | 2 |  |
| `miles_channels_menuoption_headphones` | 0 |  |  | 2 |  |
| `miles_channels_menuoption_mono` | 1 |  |  | 2 |  |
| `miles_output_device` |  |  |  | 128 | string |
| `miles_samplerate` | 0 |  |  | 2 | int |
| `miles_driver_mix_mode` | 0 |  |  | 2 | int 0 3 |
| `miles_driver` |  |  |  | 524288 | string |
| `miles_recreate_on_default_changed` | 1 |  |  | 524288 |  |
| `miles_init_null_fallback` | 1 |  |  | 524288 |  |
| `miles_mix` | 1 |  |  | 16777216 | int 0 1 |
| `miles_mix_menuoption` | 1 |  |  | 2 |  |
| `miles_occlusion` | 1 |  |  | 2 | bool |
| `miles_occlusion_partial` | 1 |  |  | 2 | bool |
| `miles_occlusion_force` | -1 |  |  | 2 | int -1 100 |
| `miles_occlusion_floor_additive` | 0 |  |  | 2 | bool |
| `miles_solo_ents` |  |  |  | 2 | string |
| `miles_listener_freeze` | 0 |  |  | 2 | bool |
| `miles_scale_unadjusted_occlusion` | 1.0 |  |  | 2 | float 0.0 2.0 |
| `miles_scale_soundscape_occlusion` | 1.0 |  |  | 2 | float 0.0 2.0 |
| `miles_scale_floor_occlusion` | 1.0 |  |  | 2 | float 0.0 2.0 |
| `miles_advox_subtitles_angle` | 90 |  |  | 2 |  |
| `miles_advox_subtitles_maxdist` |  1000 |  |  | 2 |  |
| `xlog_tls_allow_vip_upload` | 1 |  |  | 16777216 |  |
| `miles_error_counter_display` | 1 |  |  | 2 | bool |
| `miles_force_emitter_environment` |  |  |  | 2 | string |
| `miles_force_listener_environment` |  |  |  | 2 | string |
| `miles_nopandist` | 10 |  |  | 2 | float min 0 |
| `miles_suffixes` | 1 |  |  | 2 | bool |
| `miles_occlusion_minendpenetration` | 8 |  |  | 2 | float min 0 |
| `miles_occlusion_minpenetration` | 0 |  |  | 2 | float min 0 |
| `miles_initial_occlusion_delay` | 0 |  |  | 2 | float min 0 |
| `miles_freeze` | 0 |  |  | 2 | bool |
| `miles_samples_dither` | 1 |  |  | 2 | bool |
| `miles_samples_noise_shape` | 0 |  |  | 2 | bool |
| `miles_samples_folddown` | 0 |  |  | 2 | bool |
| `miles_ui_sounds_survive_replay_transitions` | 1 |  |  | 2 |  |
| `miles_actor_update_min_facing` | 0.01 |  |  | 2 |  |
| `miles_adjust` |  |  |  | 2 | string |
| `miles_voicelimit_factor` | 1 |  |  | 2 | float 0 10 |
| `miles_link_transitionPoint_1pTailSwitch` | 0.2 |  |  | 2 | float 0 1 |
| `miles_link_transitionPoint_3pTailSwitch` | 0.2 |  |  | 2 | float 0 1 |
| `miles_link_transitionPoint_convolutionPreset` | 0.5 |  |  | 2 | float 0 1 |
| `miles_link_transitionPoint_suffix` | 0.45 |  |  | 2 | float 0 1 |
| `miles_occlusion_blocked_by_contents_playerclip` | 0 |  |  | 2 |  |
| `miles_listener_soundscape_roof_min_z_separation` | 15.0 |  |  | 2 | float |
| `miles_soundscape_floor_updates` | 1 |  |  | 2 | bool |
| `miles_voice_warning` | 0 |  |  | 2 |  |
| `miles_voice_warning_hipri` | 30 |  |  | 2 |  |
| `miles_voice_warning_icon_display_time` | 2.0 |  |  | 2 |  |
| `miles_threatviz` | 1 |  |  | 2 |  |
| `hud_setting_aind` | 0 |  |  | 16777216 |  |
| `miles_cache_size` | 32 | 1 | 64 | 2 |  |
| `miles_occlusion_endpoints_slim` | 1 |  |  | 2 |  |
| `miles_listener_update_always` | 0 |  |  | 2 |  |
| `miles_listener_update_min_angle` | .0005 |  |  | 2 |  |
| `miles_error_counter_starvation_error_threshold` | 0 |  |  | 2 |  |
| `miles_error_counter_data_error_threshold` | 0 |  |  | 2 |  |
| `miles_error_counter_limits_error_threshold` | -1 |  |  | 2 |  |
| `miles_send_csom_telemetry` | 1 |  |  | 2 |  |
| `miles_metrics_ftsp_perfcharts` | 1 |  |  | 2 |  |
| `miles_mixahead_wasapi` | 40 |  |  | 2 |  |
| `miles_mixahead` | 60 |  |  | 2 |  |
| `miles_mixahead_highpri` | 60 |  |  | 2 |  |
| `cockpit_screen_boot_delay_left` | 0.25 |  |  | 2 |  |
| `cockpit_screen_boot_delay_right` | 0.75 |  |  | 2 |  |
| `cockpit_screen_boot_delay_top` | 1.0 |  |  | 2 |  |
| `cockpit_screen_boot_delay_bottom` | 1.25 |  |  | 2 |  |
| `cockpit_screen_boot_delay_mid` | 0.5 |  |  | 2 |  |
| `cockpit_screen_boot_chroma_scale` | 0.0 |  |  | 2 |  |
| `cockpit_damage_chroma_scale` | 0.4 |  |  | 2 |  |
| `cockpit_hit_chroma_scale` | 0.2 |  |  | 2 |  |
| `cockpit_hit_chroma_max_time` | 0.6 |  |  | 2 |  |
| `cockpit_pitch_up_frac` | 1.0 |  |  | 2 |  |
| `cockpit_pitch_down_frac` | 1.0 |  |  | 2 |  |
| `cockpitShake_sourceRollRange` | 3 |  |  | 2 |  |
| `cockpitShake_translateRange` | 0.6 |  |  | 2 |  |
| `hud_setting_compactOverHeadNames` | 0 |  |  | 16777216 |  |
| `cull_target_info_offscreen_for_spectators` | 1 |  |  | 2 |  |
| `cull_target_info_offscreen_for_players` | 0 |  |  | 2 |  |
| `damageIndicatorReplayTimeOffset` | 0.0 |  |  | 2 |  |
| `cl_prevent_weapon_text_hints` | 1 |  |  | 2 |  |
| `player_use_prompt_enabled` | 1 |  |  | 16777216 |  |
| `voice_allow_mute_self` | 0 |  |  | 2 |  |
| `sound_only_warn_on_missing_sound_events_in_client_script` | 1 |  |  | 2 |  |
| `r_lod_switch_scale` | 1 |  |  | 1073741824 |  |
| `video_menu_uiscript_reset` | 1 |  |  | 2 |  |
| `miles_parallel_csom_cache` | 1 |  |  | 2 |  |
| `miles_voice_part_ms` | 10 |  |  | 2 |  |
| `miles_voice_buffer_ms` | 80 |  |  | 2 |  |
| `miles_voice_max_age_ms` | 160 |  |  | 2 |  |
| `first_person_proxy_debug` | 0 |  |  | 24576 |  |
| `traversal_viewLerpOut` | 1 |  |  | 2 |  |
| `traversal_viewLerpOutDebug` | 0 |  |  | 2 |  |
| `traversal_viewLerpOutAngle` | 1 |  |  | 2 |  |
| `traversal_viewLerpOutPos` | 1 |  |  | 2 |  |
| `traversal_viewLerpInDuration` | 0.15 |  |  | 8194 |  |
| `traversal_mantle_cap_camera_height` | 1 |  |  | 8194 |  |
| `window_hint_debug` | 0 |  |  | 8194 |  |
| `wallrun_curveEnable` | 1 |  |  | 8194 |  |
| `wallrun_curveDebug` | 0 |  |  | 8194 |  |
| `ai_titan_grapple_max_len` | 3000 |  |  | 8194 |  |
| `grapple_enabled_zipline_cooldown` | 0 |  |  | 8194 |  |
| `leech_npc_angle_cos` | -1 |  |  | 8194 |  |
| `object_placement_debug` | 0 |  |  | 16386 |  |
| `disable_object_placement_in_oob_trigger` | 1 |  |  | 8194 |  |
| `object_placement_special_allow_on_movers` | 1 |  |  | 8194 |  |
| `object_placement_special_allow_on_moving_movers` | 1 |  |  | 8194 |  |
| `portal_edge_correction_use_adjusted_pos` | 1 |  |  | 8194 |  |
| `object_placement_special_allow_over_tracing_client` | 1 |  |  | 10 |  |
| `object_placement_special_find_exit_max_loops` | 30 |  |  | 8194 |  |
| `object_placement_special_find_exit_max_tomb_checks` | 6 |  |  | 8194 |  |
| `object_placement_special_max_spl_traces` | 64 |  |  | 8194 |  |
| `object_placement_special_energy_shield_end_offset` | 3 |  |  | 8194 |  |
| `object_placement_special_energy_shield_trace_offset` | 20 |  |  | 8194 |  |
| `object_placement_special_energy_shield_trace_extents` | 4 |  |  | 8194 |  |
| `object_placement_special_energy_shield_trace_debug` | 0 |  |  | 8194 |  |
| `disallow_object_placement_special_in_oob_trigger` | 1 |  |  | 8194 |  |
| `disallow_object_placement_special_in_slip_trigger` | 0 |  |  | 8194 |  |
| `disallow_object_placement_special_in_slip_trigger_floor` | 1 |  |  | 8194 |  |
| `enable_object_placement_special_post_validation` | 1 |  |  | 8194 |  |
| `object_placement_special_mover_blocker_validation` | 0 |  |  | 8194 |  |
| `object_placement_special_verbose_logging` | 0 |  |  | 16386 |  |
| `melee_script_trace_player_movement_col_group` | 1 |  |  | 8194 |  |
| `melee_lunge_use_command_time` | 1 |  |  | 8194 |  |
| `melee_attack_trace_can_use_lunge_distance` | 0.5 |  |  | 8194 |  |
| `melee_aim_assist_can_lock_pitch` | 0 |  |  | 8194 |  |
| `melee_lunge_align_eye_position` | 1 |  |  | 8194 |  |
| `melee_lunge_adjust_trace_distance` | 0 |  |  | 8194 |  |
| `melee_lunge_dot_check` | 1 |  |  | 8194 |  |
| `melee_lunge_debugDraw` | 0 |  |  | 8194 |  |
| `melee_cone_trace_box_check` | 0.5 |  |  | 8194 |  |
| `melee_aim_assist_use_target_velocity` | 0 |  |  | 8194 |  |
| `vortex_damageimpulsescale` | 0.5 |  |  | 24576 |  |
| `report_legacy_attachment_errors` | 0 |  |  | 2 |  |
| `defer_weapon_effects` | 1 |  |  | 2 |  |
| `process_pending_vm_effects` | 1 |  |  | 2 |  |
| `cl_cull_weapon_fx` | 1 |  |  | 2 |  |
| `enable_debug_free_energize` | 0 |  |  | 8194 |  |
| `nextEnergizeCooldownTime` | 0.25 |  |  | 8194 |  |
| `sentinel_rapidfire_fix` | 1 |  |  | 8194 |  |
| `missile_default_speed` | 2500 |  |  | 8194 |  |
| `missile_homing_speed` | 150 |  |  | 8194 |  |
| `projectile_lagCompensationMissileTimeStepScalar` | 1.0 |  |  | 8194 |  |
| `projectile_fake_prediction_in_kill_replay` | 1 |  |  | 8194 |  |
| `cl_showfiredbullets` | 0 |  |  | 2 |  |
| `projectile_lagCompensationDebug` | 0 |  |  | 8194 |  |
| `projectile_lagCompensationDebugDrawTime` | 5.0 |  |  | 8194 |  |
| `projectile_lagCompensationDebugExtra` | 0 |  |  | 8194 |  |
| `projectile_lagCompensationDebugServerOffset` | 0 |  |  | 8194 |  |
| `projectile_lagCompensationDebugForceNoReg` | 0 |  |  | 8194 |  |
| `projectile_lagCompensationDebugDrawNoReg` | 1 |  |  | 8194 |  |
| `projectile_prediction` | 1 |  |  | 8194 |  |
| `projectile_predictionErrorCorrectTime` | 0.3 |  |  | 2 |  |
| `projectile_muzzleOffsetFirstPersonDecayDist` | 1000 |  |  | 2 |  |
| `projectile_muzzleOffsetFirstPersonDecayMaxTime` | 0.3 |  |  | 2 |  |
| `projectile_muzzleOffsetThirdPersonDecayDist` | 1000 |  |  | 2 |  |
| `projectile_muzzleOffsetThirdPersonDecayMaxTime` | 0.1 |  |  | 2 |  |
| `projectile_faketrails` | 1 |  |  | 2 |  |
| `projectile_filltrails` | 3 |  |  | 2 |  |
| `projectile_prediction_move_to_impact` | 1 |  |  | 2 |  |
| `zipline_disallow_in_oob_trigger` | 1 |  |  | 8194 |  |
| `projectile_debug_arc_client_offset` | 0 |  |  | 2 |  |
| `net_optimize_weapons` | 2 |  |  | 8194 |  |
| `net_client_side_weapon_animations` | 1 |  |  | 8194 |  |
| `weaponx_smartammo_data_optimization` | 0 |  |  | 8194 |  |
| `weaponx_predicting_client_only_optimization` | 1 |  |  | 8194 |  |
| `first_person_bullet_delay` | 0.1f |  |  | 8194 |  |
| `weaponSwitch3p_onHolster` | 1 |  |  | 8194 |  |
| `zipline_check_usable_before_deploy` | 1 |  |  | 8194 |  |
| `nemesis_use_looping_sound` | 0 |  |  | 8194 |  |
| `weaponFastHolsterScale` | 0.25 |  |  | 8194 |  |
| `reassignPendingVMFXHandlesOnUpdate` | 0 |  |  | 532480 |  |
| `weapon_activity_modifier_fully_charged_weapon_specific` | 1 |  |  | 8194 |  |
| `projectile_arcIndicatorAccountsForParentMoverVelocity` | 1 |  |  | 2 |  |
| `cl_deferredstop_customactchange` | 1 |  |  | 2 |  |
| `weapon_deferredstop_on_natural_inspect_stop` | 0 |  |  | 2 |  |
| `weapon_sprint_raise_delay` | 1 |  |  | 8194 |  |
| `allowOffhandToSkipSequenceResetOnModelChanged` | 1 |  |  | 532480 |  |
| `bulletPredictionDebug` | 0 |  |  | 8194 |  |
| `cl_doNetworkAsserts` | 0 |  |  | 2 |  |
| `weapon_debugScript` | 0 |  |  | 8194 |  |
| `weapon_hide_heirlooms_during_valk_ult` | 1 |  |  | 2 |  |
| `weapon_render_with_fastpath` | 1 |  |  | 2 |  |
| `lobatac_fix` | 0 |  |  | 8194 |  |
| `weapon_doIdleForSurvivalMelee` | 0 |  |  | 2 |  |
| `reassert_akimbo_state_on_activate` | 1 |  |  | 2 |  |
| `assert_on_activate_weapon_in_lobby` | 1 |  |  | 2 |  |
| `toggle_on_jump_to_deactivate_changed` | 0 |  |  | 16777216 |  |
| `toggle_on_jump_to_deactivate` | 1 |  |  | 16777728 |  |
| `weapon_holster_can_interrupt_lower` | 1 |  |  | 2 |  |
| `offhandTossOverheadPitchThreshold` | -1.0 |  |  | 8194 |  |
| `checkBreaksCloakOnWeaponToss` | 1.0 |  |  | 8194 |  |
| `force3PLaserAttachment` | HEADFOCUS |  |  | 8194 |  |
| `checkBreaksCloakOnChargeBegin` | 1.0 |  |  | 8194 |  |
| `muteWeaponSounds` | 0 |  |  | 8194 |  |
| `weapon_fxAlias_3pskins` | 1 |  |  | 8194 |  |
| `melee_lunge_scale_by_speed` | 2.0 |  |  | 8194 |  |
| `clPlayCustomActGesture` | 1 |  |  | 8194 |  |
| `ps5_enable_custom_haptics` | 1 |  |  | 2 |  |
| `cl_viewmodel_simulate_on_weapon_think` | 1 |  |  | 2 |  |
| `max_bounces_to_allow_extra_bounce` | 2 |  |  | 8194 |  |
| `overheat_uses_multiple_weapon_slots` | 0 |  |  | 8194 |  |
| `zipline_use_range` | 120.0 |  |  | 2 |  |
| `zipline_cooldown_time_0` | 0.1 |  |  | 2 |  |
| `zipline_cooldown_time_1` | 0.2 |  |  | 2 |  |
| `zipline_cooldown_time_2` | 1.0 |  |  | 2 |  |
| `zipline_cooldown_time_3` | 3.0 |  |  | 2 |  |
| `zipline_cooldown_time_4` | 5.0 |  |  | 2 |  |
| `curved_zipline_skip_cooldown_increase` | 0 |  |  | 2 |  |
| `zipline_cooldown_decay` | 0 |  |  | 2 |  |
| `zipline_cooldown_decay_rate` | 0.5 |  |  | 2 |  |
| `zipline_cooldown_debug` | 0 |  |  | 2 |  |
| `zipline_cooldown_apply_cooldown_across_ziplines` | 1 |  |  | 8194 |  |
| `zipline_ping_enabled` | 1 |  |  | 8194 |  |
| `zipline_fade_dist` | 6000 |  |  | 2 |  |
| `zipline_subdiv_slices_lod` | 4 | 0 | 12 | 2 |  |
| `ziprail_subdiv_stacks` | 16 | 0 | 24 | 2 |  |
| `ziprail_subdiv_stacks_lod` | 8 | 0 | 24 | 2 |  |
| `zipline_subdiv_lod_dist_base` | 150 |  |  | 2 |  |
| `ziprail_subdiv_lod_dist_base` | 600 |  |  | 2 |  |
| `ziprail_max_tolerance_distance` | 60000 |  |  | 2 |  |
| `ziprail_max_tolerance_value` | 5 |  |  | 2 |  |
| `rope_texels_per_world_unit` | 8 |  |  | 2 |  |
| `ziprail_mid_mount` | 1 |  |  | 2 |  |
| `ziprail_path_section_tolerance` | 10 |  |  | 2 |  |
| `ziprail_path_max_subSectionLen` | 600 |  |  | 2 |  |
| `ziprail_speed_debug` | 0 |  |  | 2 |  |
| `ziprail_speed_change` | 1 |  |  | 2 |  |
| `zipline_slope_offset_correction` | 0 |  |  | 2 |  |
| `zipline_slope_offset_correction_debug` | 0 |  |  | 2 |  |
| `ziprail_duck_detach` | 0 |  |  | 8194 |  |
| `ziprail_width` | 4.0 |  |  | 8194 |  |
| `ziprail_rope_render` | 1 |  |  | 2 |  |
| `ziprail_adaptive_stackSubdiv` | 1 |  |  | 2 |  |
| `ziprail_shape` | 0 |  |  | 2 |  |
| `zipline_path_mount_debug` | 0 |  |  | 2 |  |
| `zipline_path_mount_debug_crosshair_dist` | 0 |  |  | 2 |  |
| `zipline_path_drawAllExtents` | 0 |  |  | 2 |  |
| `ziprail_path_extends_fudge_factor` | 128.0 |  |  | 2 |  |
| `ziprail_grapple_disable` | 0 |  |  | 2 |  |
| `zipline_activate_debounce` | 0.2 |  |  | 532480 |  |
| `zipline_disable_weapons_during_mount` | 0 |  |  | 2 |  |
| `ziprail_3pBank` | 1 |  |  | 8194 |  |
| `ziprail_3pBank_Anim` | 1 |  |  | 8194 |  |
| `banktilt_maxvel` | 4 |  |  | 8194 |  |
| `banktilt_accel` | 14 |  |  | 8194 |  |
| `zipline_detection_player_in_front` | 1 |  |  | 524288 |  |
| `cl_SetupAllBones` | 0 |  |  | 2 |  |
| `r_jiggle_bones` | 1 |  |  | 2 |  |
| `z_ragdoll_impact_strength` | 500 |  |  | 2 |  |
| `cl_disable_ragdolls` | 0 |  |  | 16384 |  |
| `cl_ragdoll_force_fade_time` | 5 |  |  | 2 |  |
| `cl_ragdoll_force_fade_time_titan` | 5 |  |  | 2 |  |
| `cl_ragdoll_force_fade_time_local_view_player` | 20 |  |  | 2 |  |
| `cl_always_ragdoll_radius` | 500 |  |  | 2 |  |
| `cl_footstep_event_max_dist` | 4000 |  |  | 2 |  |
| `cl_footstep_event_max_dist_titan` | 4000 |  |  | 2 |  |
| `cl_anim_face_dist` | 250 |  |  | 2 |  |
| `cl_anim_detail_dist` | 1500 |  |  | 2 |  |
| `cl_anim_blend_transition_dist` | 2500 |  |  | 2 |  |
| `cl_anim_sounds_seek` | 1 |  |  | 10 |  |
| `cl_anim_attachment_sound_enabled` | 1 |  |  | 2 |  |
| `cl_anim_sequence_transition_full_weight_optimization` | 0 |  |  | 2 |  |
| `cl_anim_eventreset_mode` | 1 |  |  | 2 |  |
| `cl_anim_newfxclear` | 1 |  |  | 2 |  |
| `cl_anim_always_play_nonlobby_sfx` | 1 |  |  | 16777216 |  |
| `c_dropship_ground_fx_dist_interval` | 256 |  |  | 2 |  |
| `c_dropship_ground_fx_time_interval` | 0.25 |  |  | 2 |  |
| `c_hover_vehicle_ground_fx_dist_interval` | 768 |  |  | 2 |  |
| `c_hover_vehicle_ground_fx_time_interval` | 1.5 |  |  | 2 |  |
| `animEvent_debug_cl` | 0 |  |  | 2 |  |
| `cl_simulateAllModelsRegardless` | 0 |  |  | 2 |  |
| `sv_teststepsimulation` | 0 |  |  | 8194 |  |
| `cl_parallel_clientside_animations` | 1 |  |  | 2 |  |
| `ragdoll_debug` | 0 |  |  | 8194 |  |
| `enable_skeleton_draw` | 0 |  |  | 16384 |  |
| `enable_skeleton_draw_single_ent` | 0 |  |  | 16384 |  |
| `enable_skeleton_draw_name_filter` |  |  |  | 16384 |  |
| `c_threadedAnimPostData` | 1 |  |  | 2 |  |
| `g_ragdoll_fadespeed` | 600 |  |  | 2 |  |
| `g_ragdoll_lvfadespeed` | 100 |  |  | 2 |  |
| `cl_threaded_bone_setup` | 1 |  |  | 2 |  |
| `cl_bones_incremental_transform` | 1 |  |  | 2 |  |
| `cl_bones_oldhack` | 0 |  |  | 2 |  |
| `r_drawmodelsinzfill` | 1 |  |  | 16384 |  |
| `debugFootstepEffects` | 0 |  |  | 2 |  |
| `cl_approx_footstep_origin` | 1 |  |  | 2 |  |
| `footstep_voice_override` |  |  |  | 2 |  |
| `footstep_voice_override_onlygears` | 0 |  |  | 2 |  |
| `miles_wallRunIsSprint` | 1 |  |  | 2 |  |
| `miles_adsScaleSprint` | 1.1 |  |  | 2 |  |
| `soundtrigger_repeat_interval` | 0 |  |  | 2 |  |
| `cl_anim_deferredstop_onbecomepredictable` | 1 |  |  | 2 |  |
| `clearEffectsOnAnimChange` | 1 |  |  | 2 |  |
| `cl_requireAnimForAnimEventsHdr` | 1 |  |  | 2 |  |
| `cl_deferredstop_fromsv_whenpredicted` | 0 |  |  | 2 |  |
| `cl_skipAnimEventsOnProps` | 1 |  |  | 2 |  |
| `cl_debugClientEntities` | 0 |  |  | 2 |  |
| `cl_base_entity_link_with_locks` | 1 |  |  | 2 |  |
| `report_cliententitysim` | 0 |  |  | 16384 |  |
| `cl_interp_all` | 0 |  |  | 2 |  |
| `cl_preSnapshotTransitionBlockCount` | 10 |  |  | 2 |  |
| `cl_lerpIfChildrenLerp` | 1 |  |  | 2 |  |
| `push_cl` | 1 |  |  | 2 |  |
| `push_cl_always_update_prev_matrix` | 0 |  |  | 2 |  |
| `cl_flip_vis_bits` | 0 |  |  | 2 |  |
| `cl_update_visibility_for_non_predicted_local_player_always` | 1 |  |  | 2 |  |
| `createentitydecals` | 1 |  |  | 16384 |  |
| `lerp_threaded` | 1 |  |  | 2 |  |
| `lerp_threaded_numEntsPerTask` | 6 |  |  | 2 |  |
| `postdataupdate_threaded` | 1 |  |  | 2 |  |
| `postdataupdate_threaded_chunksize` | 2 |  |  | 2 |  |
| `viewangles_simpler` | 1 |  |  | 2 |  |
| `ent_lightweightEnts` | 1 |  |  | 2 |  |
| `r_drawrenderboxes` | 0 |  |  | 16384 |  |
| `weapon_parentingFixLerp` | 1 |  |  | 2 |  |
| `dormant_debug` | 0 |  |  | 2 |  |
| `net_predictParentEntities` | 0 |  |  | 2 |  |
| `cl_base_entity_effect_lock` | 0 |  |  | 2 |  |
| `error_if_non_standard_ent_create` | 0 |  |  | 2 |  |
| `cl_release_children_on_release` | 1 |  |  | 2 |  |
| `highlight_visibility_use_spin_lock` | 1 |  |  | 1073741824 |  |
| `parenting_debug` | 0 |  |  | 2 |  |
| `lerp_opt` | 1 |  |  | 2 |  |
| `use_latest_predicted_time_for_calc_anim_position` | 1 |  |  | 2 |  |
| `no_classname_asserts` | 0 |  |  | 2 |  |
| `no_classname_rtti_check` | 0 |  |  | 2 |  |
| `always_touch_triggers_cl` | 0 |  |  | 2 |  |
| `lobby_flicker_fix_disable` | 0 |  |  | 2 |  |
| `ent_repack_threshhold` | 0.0001 |  |  | 2 |  |
| `ent_repack_almostFull` | 3000 |  |  | 2 |  |
| `entityreport_minAllocations` | 4 |  |  | 2 |  |
| `cl_view_cone` | 1 |  |  | 16384 | bool |
| `cl_view_cone_debug` | 0 |  |  | 16384 | bool |
| `cl_disableTagForPrivateMatch` | 1 |  |  | 2 |  |
| `cl_precache_player_models` | 1 |  |  | 2 |  |
| `cl_smooth` | 1 |  |  | 2 |  |
| `cl_smooth_debug` | 0 |  |  | 2 |  |
| `cl_smoothtime` | 0.25 | 0.00999999977648258 | 2 | 2 |  |
| `freecam_swallowButtonInput` | 1 |  |  | 16384 |  |
| `shake_offsetFactor_human` | 1.0 |  |  | 2 |  |
| `shake_angleFactor_human` | 1.0 |  |  | 2 |  |
| `shake_offsetFactor_titan` | 1.0 |  |  | 2 |  |
| `shake_angleFactor_titan` | 1.0 |  |  | 2 |  |
| `player_viewchange_debug_pitch` | 20 |  |  | 2 |  |
| `player_viewchange_debug_yaw` | 160 |  |  | 2 |  |
| `player_viewchange_debug_roll` | 9 |  |  | 2 |  |
| `player_showEyePosition` | 0 |  |  | 2 |  |
| `first_person_proxy_blend_distance` | 100 |  |  | 2 |  |
| `automantle_view_yaw_max` | 60 |  |  | 16384 |  |
| `automantle_view_high_yaw_max` | 90 |  |  | 16384 |  |
| `automantle_view_pitch_min` | -80 |  |  | 16384 |  |
| `automantle_view_pitch_max` | 35 |  |  | 16384 |  |
| `traversal_window_yaw_max` | 80 |  |  | 16384 |  |
| `traversal_window_view_pitch_min` | -80 |  |  | 16384 |  |
| `traversal_window_view_pitch_max` | 35 |  |  | 16384 |  |
| `player_deltaAnimsMakeMeUnpredicted` | 0 |  |  | 2 |  |
| `player_highFrequencyThinkDistance` | 6000 |  |  | 2 |  |
| `player_doJetwashEffects` | 0 |  |  | 2 |  |
| `rodeo_camera_smooth_enable` | 1 |  |  | 2 |  |
| `rodeo_camera_smooth_blend_out_time` | 0.4 |  |  | 2 |  |
| `vgui_interactive` | 0 |  |  | 2 |  |
| `player_debugPredictedPosition` | 0 |  |  | 2 |  |
| `player_respawnInputDebounceDuration` | 0.5 |  |  | 2 |  |
| `rotate_ents` | 0 |  |  | 2 |  |
| `boost_jetwash_prediction_factor` | 20.0f |  |  | 8194 |  |
| `durango_voice_chat_team_only` | 1 |  |  | 2 |  |
| `spectator_playerTagRange_small` | 1500 |  |  | 2 |  |
| `spectator_playerTagRange_medium` | 3000 |  |  | 2 |  |
| `spectator_playerTagRange_large` | 12000 |  |  | 2 |  |
| `cl_restoreSimulationTimeBase` | 1 |  |  | 2 |  |
| `chasecam_distanceMax_override` | 0 |  |  | 2 |  |
| `projectile_killreplay_force_disable` | 0 |  |  | 2 |  |
| `cl_NotifyAllLevelAssetsLoaded_endframe` | 1 |  |  | 2 |  |
| `cockpitJolt_posOffset_Max` | 10.0, 20.0, 5.0 |  |  | 2 |  |
| `cockpitJolt_angleOffset_Max` | 45.0, 80.0, 20.0 |  |  | 2 |  |
| `player_silence_after_1p_blend` | 1 |  |  | 2 |  |
| `cl_draw_player_model` | 1 |  |  | 2 |  |
| `weapon_friendly_fire_prevent_ui` |  |  |  | 2 |  |
| `fov_disableAbilityScaling` | 0 |  |  | 1090519040 | bool |
| `ziprail_roll_strength` | 1 |  |  | 16777216 |  |
| `ziprail_roll_debug` | 0 |  |  | 2 |  |
| `zipline_roll_debug_draw` | 0 |  |  | 2 |  |
| `zipline_roll_minSpeedFraction` | 0.5 |  |  | 2 |  |
| `player_silence_on_pov_change` | 1 |  |  | 2 |  |
| `player_silence_listener_on_pov_change` | 0 |  |  | 2 |  |
| `gamepad_aim_speed` | 2 | 0 | 7 | 16777216 |  |
| `gamepad_use_per_scope_ads_settings` | 0 |  |  | 16777216 |  |
| `gamepad_aim_speed_ads_0` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_1` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_2` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_3` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_4` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_5` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_6` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_aim_speed_ads_7` | -1 | -1 | 7 | 16777216 |  |
| `gamepad_use_per_scope_sensitivity_scalars` | 0 |  |  | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_0` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_1` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_2` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_3` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_4` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_5` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_6` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_ads_advanced_sensitivity_scalar_7` | 1.0 | 0.100000001490116 | 20 | 16777216 |  |
| `gamepad_custom_enabled` | 0 |  |  | 16777216 |  |
| `gamepad_custom_assist_on` | 1 |  |  | 16777216 |  |
| `gamepad_custom_assist_style` | 0 |  |  | 16777216 |  |
| `gamepad_custom_deadzone_in` | 0.15 |  |  | 16777216 |  |
| `gamepad_custom_deadzone_out` | 0.02 |  |  | 16777216 |  |
| `gamepad_custom_curve` | 10.0 |  |  | 16777216 |  |
| `gamepad_custom_hip_yaw` | 160.0 |  |  | 16777216 |  |
| `gamepad_custom_hip_pitch` | 120.0 |  |  | 16777216 |  |
| `gamepad_custom_hip_turn_yaw` | 220.0 |  |  | 16777216 |  |
| `gamepad_custom_hip_turn_pitch` | 0.0 |  |  | 16777216 |  |
| `gamepad_custom_hip_turn_delay` | 0.0 |  |  | 16777216 |  |
| `gamepad_custom_hip_turn_time` | 0.33 |  |  | 16777216 |  |
| `gamepad_custom_ads_yaw` | 110.0 |  |  | 16777216 |  |
| `gamepad_custom_ads_pitch` | 75.0 |  |  | 16777216 |  |
| `gamepad_custom_ads_turn_yaw` | 30.0 |  |  | 16777216 |  |
| `gamepad_custom_ads_turn_pitch` | 30.0 |  |  | 16777216 |  |
| `gamepad_custom_ads_turn_delay` | 0.25 |  |  | 16777216 |  |
| `gamepad_custom_ads_turn_time` | 1.0 |  |  | 16777216 |  |
| `gamepad_aim_assist_melee` | 1 |  |  | 16777216 |  |
| `gamepad_aim_assist_hip_low_power_scopes` | 1 |  |  | 16777216 |  |
| `gamepad_aim_assist_hip_high_power_scopes` | 1 |  |  | 16777216 |  |
| `gamepad_aim_assist_ads_low_power_scopes` | 1 |  |  | 16777216 |  |
| `gamepad_aim_assist_ads_high_power_scopes` | 1 |  |  | 16777216 |  |
| `gamepad_deadzone_index_look` | 1 |  |  | 16777216 |  |
| `gamepad_deadzone_index_move` | 1 |  |  | 16777216 |  |
| `aimassist_filter_enabled` | 0 |  |  | 2 |  |
| `aimassist_filter_aim_enabled` | 1 |  |  | 2 |  |
| `aimassist_filter_aim_coefficient` | 0.08 |  |  | 2 |  |
| `aimassist_filter_movement_enabled` | 0 |  |  | 2 |  |
| `aimassist_filter_movement_coefficient` | 0.1 |  |  | 2 |  |
| `aimassist_filter_final_enabled` | 0 |  |  | 2 |  |
| `aimassist_filter_final_coefficient` | 0.02 |  |  | 2 |  |
| `aimassist_filter_threshold_aim_enabled` | 1 |  |  | 2 |  |
| `aimassist_filter_threshold_aim_coefficient` | 0.05 |  |  | 2 |  |
| `aimassist_filter_threshold_movement_enabled` | 0 |  |  | 2 |  |
| `aimassist_filter_threshold_movement_coefficient` | 0.05 |  |  | 2 |  |
| `aimassist_magnet_inputThresholdLook` | 0.03 |  |  | 2 |  |
| `aimassist_magnet_inputThresholdMove` | 0.10 |  |  | 2 |  |
| `gamepad_look_curve` | 0 | 0 | 4 | 16777216 |  |
| `r_particles_early_distance_cull` | 1 |  |  | 2 |  |
| `cl_allowABSCalculationDuringSnapshotScriptCalls` | 1 |  |  | 2 |  |
| `cl_allowABSDuringSnapshotScriptCalls` | 1 |  |  | 2 |  |
| `cl_interpolation_before_prediction` | 1 |  |  | 2 |  |
| `net_RunInvalidatePhysics` | 0 |  |  | 2 |  |
| `cl_RunClientConnectScripts_Before_ProcessOnDataChangedEvents` | 1 |  |  | 2 |  |
| `delayPostSnapshotNotificationsToAfterInterpolation` | 1 |  |  | 2 |  |
| `rtk_clearCacheAfterLeavingLobby` | 0 |  |  | 2 |  |
| `cl_ShowBoneSetupEnts` | 0 |  |  | 2 |  |
| `pin_send_client_entity_budgets` | 1 |  |  | 2 |  |
| `particle_dlights_enable` | 1 |  |  | 2 |  |
| `particle_dlights_spew` | 0 |  |  | 2 |  |
| `cl_events_ignore_invalidate` | 1 |  |  | 2 |  |
| `miles_flip_active_window_logic` | 0 |  |  | 8194 | bool |
| `sound_without_focus` | 0 |  |  | 16777216 | bool |
| `origin_igo_muting_sound` | 0 |  |  | 2 |  |
| `sound_volume` | 1 |  |  | 524288 | float 0 2 |
| `sound_volume_voice` | 1 |  |  | 128 | float 0 2 |
| `sound_volume_music_lobby` | 1 |  |  | 16777216 | float 0 2 |
| `sound_volume_music_game` | 1 |  |  | 16777216 | float 0 2 |
| `sound_volume_dialogue` | 1 |  |  | 16777216 | float 0 2 |
| `sound_volume_sfx` | 1 |  |  | 16777216 | float 0 2 |
| `sound_volume_sfx_observer` | 1 |  |  | 16777216 | float 0 2 |
| `sound_volume_sfx_observer_affectdialogue` | 1 |  |  | 2 |  |
| `sound_volume_sfx_observer_affectmusic` | 1 |  |  | 2 |  |
| `sound_volume_music_game_sp` | 1 |  |  | 2 | float 0 2 |
| `sound_volume_dialogue_sp` | 1 |  |  | 2 | float 0 2 |
| `sound_volume_sfx_sp` | 1 |  |  | 2 | float 0 2 |
| `sound_num_speakers` | 2 |  |  | 128 |  |
| `voice_late_update` | 1 |  |  | 2 |  |
| `cl_async_bone_setup` | 1 |  |  | 2 |  |
| `cl_updatedirty_early` | 0 |  |  | 2 |  |
| `screen_indicator_ellipse_width` | 0.85 |  |  | 2 |  |
| `screen_indicator_ellipse_height` | 0.75 |  |  | 2 |  |
| `screen_indicator_back_range` | 60.0 |  |  | 2 |  |
| `screen_indicator_pitch_limit` | 75.0 |  |  | 2 |  |
| `screen_indicator_pitch_scale` | 2.0 |  |  | 2 |  |
| `cl_leafsystemvis` | 0 |  |  | 16384 |  |
| `model_fadeRangeFraction` | 0.1 |  |  | 16384 |  |
| `model_fadeRangeFractionNear` | 0.9 |  |  | 16384 |  |
| `static_shadow_uses_shadow_lod` | 1 |  |  | 2 |  |
| `static_shadow_good_merge_score` | 0.1 |  |  | 2 |  |
| `static_shadow_good_merge_ratio` | 1.01 |  |  | 2 |  |
| `gatherprops_no_wait` | 1 |  |  | 2 |  |
| `staticProp_buildlists_on_worker` | 0 |  |  | 2 |  |
| `leaf_threadedRecompute` | 1 |  |  | 2 |  |
| `leaf_threadedRecompute_batchSize` | 12 |  |  | 2 |  |
| `r_sort_trans_debug_dist` | 2000 |  |  | 2 |  |
| `r_ditherFadeShadows` | 1 |  |  | 16384 |  |
| `r_sort_trans_debug` | 0 |  |  | 2 |  |
| `csm_fadeModels` | 1 |  |  | 2 |  |
| `r_drawallrenderables` | 0 |  |  | 16384 |  |
| `highlight_deferred_update` | 1 |  |  | 2 |  |
| `cl_drawhud` | 1 |  |  | 1073758208 |  |
| `shadow_update_culling` | 1 |  |  | 16384 |  |
| `shadow_cull_in_lobby` | 1 |  |  | 16384 |  |
| `shadow_drawfrustum` | 0 |  |  | 2 |  |
| `shadow_info` | 0 |  |  | 2 |  |
| `shadow_dynamic_spot_budgets` | 0 |  |  | 2 |  |
| `max_tweak_shadow_updates` | 8 |  |  | 2 |  |
| `shadow_tools_mode` | 0 |  |  | 16384 |  |
| `shadow_tools_depth_upres_factor_max` | 3 |  |  | 16384 |  |
| `shadow_tools_depth_dimen_min` | 192 |  |  | 16384 |  |
| `shadow_depth_dimen_min` | 192 |  |  | 1073741824 |  |
| `shadow_lobby_depth_dimen_min` | 0 |  |  | 1073741824 |  |
| `shadow_depth_upres_factor_max` | 2 |  |  | 1073741824 |  |
| `shadow_max_spot_updates` | 4 |  |  | 16384 |  |
| `shadow_max_downsizing_spot_updates` | 24 |  |  | 16384 |  |
| `shadow_vsm_format_16_bit` | 0 |  |  | 16384 |  |
| `shadow_cull_renderables_by_dist` | 1 |  |  | 16384 |  |
| `shadow_tools_min_count_smallest` | 4096 |  |  | 16384 |  |
| `shadow_min_count_smallest` | 576 |  |  | 16384 |  |
| `shadow_default_filter_size` | 3 |  |  | 16384 |  |
| `shadow_filter_maxstep` | 0.18 |  |  | 16384 |  |
| `shadow_max_old_dynamic` | 1 |  |  | 2 |  |
| `shadow_max_dynamic_lobby` | 10 |  |  | 1073741824 |  |
| `shadow_noLOD` | 1 |  |  | 2 |  |
| `shadow_show_spot_update_infos` | 0 |  |  | 16384 |  |
| `shadow_dbg_draw` | 0 |  |  | 16384 |  |
| `shadow_dbg_cones` | 0 |  |  | 16384 |  |
| `shadow_dbg_cone_depthtest` | 0 |  |  | 16384 |  |
| `shadow_esm_enable` | 0 |  |  | 16384 |  |
| `shadow_lobby_mode_allowed` | 1 |  |  | 16384 |  |
| `shadow_pcf_mode` | 1 |  |  | 16384 |  |
| `shadow_combine_copy_with_filter` | 1 |  |  | 2 |  |
| `vsm_ignore_face_planes` | 0 |  |  | 2 |  |
| `vsm_ignore_edge_planes` | 0 |  |  | 2 |  |
| `vsm_culling` | 1 |  |  | 2 |  |
| `v_centermove` | 0.15 |  |  | 2 |  |
| `v_centerspeed` | 500 |  |  | 2 |  |
| `pvs_start_early` | 2 |  |  | 2 |  |
| `dvs_gputimedelay_frames` | 3 |  |  | 2 |  |
| `ss_viewmodelfov` | 54 |  |  | 8194 |  |
| `r_mapextents` | 16384 |  |  | 16384 |  |
| `r_farz` | -1 |  |  | 16384 |  |
| `cl_demoviewoverride` | 0 |  |  | 2 |  |
| `r_nearz` | 7 |  |  | 2 |  |
| `dvs_enable_in_lobby` | 0 |  |  | 2 |  |
| `viewportscale` | 1.0 | 0.00156250002328306 | 2 | 524288 |  |
| `nx_viewportscale_min_handheld` | 0.7 |  | 1 | 524288 |  |
| `nx_viewportscale_max_handheld` | 1.0 |  | 1 | 524288 |  |
| `nx_viewportscale_min_handheld_lobby` | 1.0 |  | 1 | 524288 |  |
| `nx_viewportscale_max_handheld_lobby` | 1.0 |  | 1 | 524288 |  |
| `r_wideAspect_startRange` | 1.77777778 |  |  | 2 |  |
| `r_wideAspect_minLimit` | 0.4 |  |  | 2 |  |
| `r_wideAspect_adjustNearZEnabled` | 1 |  |  | 2 |  |
| `report_clientthinklist` | 0 |  |  | 16384 |  |
| `csm_shadow_split_lerp_factor_range` | .1 |  |  | 2 |  |
| `csm_texel_size_cascade_0` | 0.25 |  |  | 2 |  |
| `csm_texel_size_cascade_1` | 1.0 |  |  | 2 |  |
| `csm_texel_size_cascade_2` | 4.0 |  |  | 2 |  |
| `csm_texel_size_cascade_onecascade` | 2.0 |  |  | 2 |  |
| `csm_ignore_cascade12` | 0 |  |  | 2 |  |
| `csm_depth_bias` | -0.000005f |  |  | 2 |  |
| `static_shadow_depth_bias_scale` | 1 |  |  | 2 |  |
| `csm_min_z_offset` | -1000 |  |  | 2 |  |
| `csm_max_z_offset` | 1000 |  |  | 2 |  |
| `csm_z_cover_world` | 2 |  |  | 2 |  |
| `csm_culling_use_base_planes` | 1 |  |  | 2 |  |
| `csm_culling_use_exclusion_planes` | 1 |  |  | 2 |  |
| `csm_culling_use_inclusion_planes` | 1 |  |  | 2 |  |
| `csm0_on_worker` | 0 |  |  | 2 |  |
| `static_shadow_shrink_culler` | 1 |  |  | 2 |  |
| `static_shadow_bounds_per_env` | 1 |  |  | 2 |  |
| `static_shadow_expand_z` | 30000 |  |  | 2 |  |
| `csm_dropsequence_adjustment` | 1 |  |  | 2 |  |
| `csm_dropsequence_adjusted_coverage` | 6400 |  |  | 2 |  |
| `csm_ignore_face_planes` | 0 |  |  | 2 |  |
| `csm_ignore_edge_planes` | 0 |  |  | 2 |  |
| `sound_ambientgeneric_allow_refresh` | 1 |  |  | 2 |  |
| `sound_ambientgeneric_force_entity` | 0 |  |  | 2 |  |
| `eventseq_debug` | 0 |  |  | 2 |  |
| `cl_anim_layerfxcleanup` | 1 |  |  | 2 |  |
| `cl_use_target_visibility_collision_group` | 1 |  |  | 2 |  |
| `c_dropship_rope_events` | 1 |  |  | 2 |  |
| `c_dropship_rope_magnitude` | 128 |  |  | 2 |  |
| `c_dropship_rope_range` | 1024 |  |  | 2 |  |
| `c_dropship_rope_debug` | 0 |  |  | 2 |  |
| `cl_predict_basetoggles` | 1 |  |  | 2 |  |
| `viewmodelShake` | 1 |  |  | 2 |  |
| `viewmodelShake_sourceRollRange` | 3 |  |  | 2 |  |
| `cl_viewmodel_pre_animate` | 0 |  |  | 2 |  |
| `sprint_view_shake_style` | 0 |  |  | 1090519040 |  |
| `build_nonmerged` | 1 |  |  | 2 |  |
| `cl_viewmodel_audio_seek_correction` | 1 |  |  | 2 |  |
| `cl_viewmodel_simulate_invisible` | 0 |  |  | 2 |  |
| `shake_viewmodelFactor_human` | 0.10 |  |  | 2 |  |
| `shake_viewmodelFactor_titan` | 0.10 |  |  | 2 |  |
| `shake_viewmodelFactor_ads_human` | 0.01 |  |  | 2 |  |
| `shake_viewmodelFactor_ads_titan` | 0.10 |  |  | 2 |  |
| `mat_colcorrection_forceentitiesclientside` | 0 |  |  | 16384 |  |
| `cl_runWeaponCloneThinkWhenHidden` | 1 |  |  | 2 |  |
| `weapon_poseParamMaxDistance` | 6000 |  |  | 2 |  |
| `csm_debug_vis_lo_range` | .35 |  |  | 2 |  |
| `csm_debug_vis_hi_range` | 1.0 |  |  | 2 |  |
| `csm_debug_2d` | 0 |  |  | 2 |  |
| `csm_debug_culling` | 0 |  |  | 2 |  |
| `csm_use_env_light_direction` | 1 |  |  | 2 |  |
| `csm_culling_use_planes` | 1 |  |  | 2 |  |
| `csm_renderable_shadows` | 1 |  |  | 2 |  |
| `csm_world_shadows` | 1 |  |  | 2 |  |
| `csm_heightmap_shadows` | 1 |  |  | 2 |  |
| `csm_rope_shadows` | 1 |  |  | 2 |  |
| `csm_world_shadow_meshes` | 1 |  |  | 2 |  |
| `csm_force_no_csm_in_reflections` | 0 |  |  | 2 |  |
| `static_shadow_max_partitions` | 16 |  |  | 2 |  |
| `static_shadow_debug_dirty_rects` | 0 |  |  | 2 |  |
| `mat_autoexposure_disable_controllers` | 0 |  |  | 2 | bool |
| `roamingcam_forwardSpeed` | 100 |  |  | 2 |  |
| `roamingcam_forwardSpeed_slow` | 10 |  |  | 2 |  |
| `roamingcam_forwardSpeed_fast` | 1000 |  |  | 2 |  |
| `roamingcam_sideSpeedMult` | 1 |  |  | 2 |  |
| `roamingcam_downSpeedMult` | 0.5 |  |  | 2 |  |
| `roamingcam_smoothcam_downSpeedMultiplier` | 0.3 |  |  | 2 |  |
| `roamingcam_speedChangeRate` | 25 |  |  | 2 |  |
| `roamingcam_altitudeLocked` | 0 |  |  | 2 |  |
| `roamingcam_viewsmoothing` | 0 |  |  | 2 |  |
| `roamingcam_rollsmoothing` | 0 |  |  | 2 |  |
| `roamingcam_movecollision` | 0 |  |  | 2 |  |
| `roamingcam_moveCollisionThreshold` | 5 |  |  | 2 |  |
| `roamingcam_movesmoothing` | 1 |  |  | 2 |  |
| `roamingcam_smoothtime` | 0.15 |  |  | 2 |  |
| `roamingcam_roll_smoothtime` | 0.4 |  |  | 2 |  |
| `roamingcam_smoothcam_smoothtime` | 0.4 |  |  | 2 |  |
| `roamingcam_rollSpeed` | 40 |  |  | 2 |  |
| `roamingcam_smoothcam_enabled` | 0 |  |  | 2 |  |
| `roamingcam_cameraspacemotion` | 0 |  |  | 2 |  |
| `roamingcam_serverupdateinterval` | 1.0 |  |  | 2 |  |
| `spectator_analog_altitude_control` | 1 |  |  | 2 |  |
| `glass_break_required_speed` | 150 |  |  | 24576 |  |
| `cl_gib_lifetime` | 3 |  |  | 16384 |  |
| `cl_gib_attack_dir_scale` | 1.0 |  |  | 2 |  |
| `ClientPakFile_scriptFakeDelay` | 0 |  |  | 2 |  |
| `r_deffer_sticker_creation` | 1 |  |  | 2 |  |
| `fx_debug` | 0 |  |  | 8194 |  |
| `fx_sound_ambient` | 1 |  |  | 2 |  |
| `fx_sound_oneshot` | 1 |  |  | 2 |  |
| `fx_sound_thinkinterval_max` | 0.5 |  |  | 2 |  |
| `fx_think_debug` | 0 |  |  | 2 |  |
| `cl_observerVFXOverrides_enabled` | 1 |  |  | 2 |  |
| `cl_allow_async_anim_particle_commands` | 1 |  |  | 2 |  |
| `r_visualizeproplightcaching` | 0 |  |  | 2 |  |
| `pixvis_enable` | 1 |  |  | 2 |  |
| `pixvis_spew` | 0 |  |  | 2 |  |
| `pixvis_draw` | 0 |  |  | 2 |  |
| `pixvis_draw_opacity` | 1.0 |  |  | 2 |  |
| `cl_showClanTags` | 1 |  |  | 2 |  |
| `cl_nameObserverOverride` | 0 |  |  | 524288 |  |
| `monitor_snapshot_frame_delay` | 20 |  |  | 2 |  |
| `monitor_zfar_default` | 642 |  |  | 2 |  |
| `prop_lightweightPropsSkipAnimData` | 0 |  |  | 2 |  |
| `prop_survivalSkipsAnimData` | 1 |  |  | 2 |  |
| `static_shadow_prop_min_size` | 40.0 |  |  | 2 |  |
| `static_shadow_proplightweight_min_size` | 1500.0 |  |  | 2 |  |
| `r_draw_cubemaps` | 0 |  |  | 2 | bool |
| `r_draw_cubemap_volumes` | 0 |  |  | 2 | bool |
| `r_draw_cubemap_target_lines` | 0 |  |  | 2 | bool |
| `r_draw_cubemap_volume_priority` | 0 |  |  | 2 | bool |
| `r_draw_cubemap_volume_depthtest` | 1 |  |  | 2 | bool |
| `r_draw_cubemap_volume_only_resident` | 0 |  |  | 2 | bool |
| `EADP_RTM_DELAY_QUERRY_SCRIPT_SECONDS` | 1 |  |  | 2 |  |
| `EADP_AcceptInvite_Check_isAcceptingInvite` | 1 |  |  | 2 |  |
| `zipline_subdiv_stacks` | 6 | 1 | 24 | 2 |  |
| `zipline_subdiv_slices` | 6 | 1 | 12 | 2 |  |
| `rope_debug_shake` | 0 |  |  | 2 |  |
| `rope_shake` | 0 |  |  | 2 |  |
| `rope_collide` | 1 |  |  | 2 |  |
| `rope_parallelMeshBuilder` | 1 |  |  | 2 |  |
| `rope_regenMeshEachDraw` | 0 |  |  | 2 |  |
| `r_ropetranslucent` | 1 |  |  | 2 |  |
| `rope_wind_dist` | 1000 |  |  | 2 |  |
| `rope_wiggle_rotate_speed` | 2 |  |  | 2 |  |
| `rope_wiggle_oscillate_speed` | 64 |  |  | 2 |  |
| `rope_wiggle_magnitude_loose` | .04 |  |  | 2 |  |
| `rope_wiggle_magnitude_tight` | .002 |  |  | 2 |  |
| `rope_wiggle_harmonic_falloff` | 0.75 |  |  | 2 |  |
| `rope_wiggle_zipline_min_points` | 80 |  |  | 2 |  |
| `ziprail_shape_bigAngleStep` | 100 | 0 | 120 | 2 |  |
| `miles_soundscape_imgui` | 0 |  |  | 2 | bool |
| `miles_soundscape_skipfloors` | 1 |  |  | 2 | bool |
| `miles_soundscape_skipfloors_distance` | 0.0 |  |  | 2 | float |
| `miles_soundscape_skipfloors_offset` | 0.0 |  |  | 2 | float |
| `miles_listener_soundscape_roof_offset` | -46.0 |  |  | 2 | float |
| `miles_listener_soundscape_roof_iter_count` | 4 |  |  | 2 | float |
| `miles_listener_soundscape_roof_overhang_enable` | 1 |  |  | 2 | bool |
| `miles_link_generation` | 1 |  |  | 2 | bool |
| `miles_link_onlysamefloor` | 1 |  |  | 2 | bool |
| `miles_link_dist_start` | 0 |  |  | 2 | float 0 |
| `miles_link_dist_stop` | 800 |  |  | 2 | float 0 |
| `miles_link_open_pow` | 0.87 |  |  | 2 | float 0 10 |
| `miles_link_open_factor` | 0.007 |  |  | 2 | float 0.0 0.01 |
| `miles_link_emitter_strict` | 1 |  |  | 2 | bool |
| `miles_link_emitter_dot_start` | 0.2 |  |  | 2 | float -1 1 |
| `miles_link_emitter_dot_stop` | 0.0 |  |  | 2 | float -1 1 |
| `miles_link_occlusion_emitter_factor` | 1.1 |  |  | 2 | float 0 10 |
| `miles_link_occlusion_emitter_pow` | 0.2 |  |  | 2 | float 0 10 |
| `miles_link_occlusion_listener_factor` | 1.1 |  |  | 2 | float 0 10 |
| `miles_link_occlusion_listener_pow` | 0.2 |  |  | 2 | float 0 10 |
| `sound_entity_seek_snap` | 1.0 |  |  | 2 |  |
| `threatlevel_enabled` | 1 |  |  | 2 | bool |
| `threatlevel_ch_miles_threatlevel` | 0 |  |  | 2 | int |
| `threatlevel_ch_miles_threatleveldialogue` | 1 |  |  | 2 | int |
| `threatlevel_disablechannels` | 0 |  |  | 2 |  |
| `tweak_light_shadows_every_frame` | 0 |  |  | 2 |  |
| `real_time_update_dt` | 0.001 |  |  | 2 |  |
| `hover_vehicle_camera_offset_height_base` | -15.0 |  |  | 2 |  |
| `hover_vehicle_camera_offset_height_speedDelta` | 20.0 |  |  | 2 |  |
| `hover_vehicle_camera_smooth_rate` | 4.0 |  |  | 2 |  |
| `hover_vehicle_invisible_when_camera_is_too_close` | 1 |  |  | 2 |  |
| `vehicle_predictViaPlayer` | 0 |  |  | 2 |  |
| `r_wave_fx_enabled` | 1 |  |  | 2 |  |
| `r_wave_fx_view_radius` | 2000 |  |  | 2 |  |
| `r_wave_fx_start_progress` | 0.51 |  |  | 2 |  |
| `r_wave_fx_progress_tolerance` | 0.03 |  |  | 2 |  |
| `r_wave_fx_debug_emitters` | 0 |  |  | 2 |  |
| `map_settings_override` | 0 |  |  | 1073758210 |  |
| `impact_allow` | 1 |  |  | 2 |  |
| `impact_victim_offset_dist` | 256 |  |  | 2 |  |
| `impact_victim_offset_always` | 1 |  |  | 2 |  |
| `projectile_whizby_newLengthCalc` | 0 |  |  | 2 |  |
| `cl_debug_model_fx_sounds` | 0 |  |  | 2 |  |
| `cl_model_fx_gib_cull_front_dist` | 3000 |  |  | 2 |  |
| `cl_model_fx_gib_cull_radius` | 1000 |  |  | 2 |  |
| `r_drawtracers` | 1 |  |  | 16384 |  |
| `tracer_debug` | 0 |  |  | 16384 |  |
| `cl_approx_tracer_origin` | 1 |  |  | 2 |  |
| `cl_show_splashes` | 1 |  |  | 2 |  |
| `gameCursor_Velocity` | 1300.0 |  |  | 16777216 |  |
| `gameCursor_ModeActive` | 1 |  |  | 2 |  |
| `m_clamp_to_window` | 0 |  |  | 128 |  |
| `hidehud` | 0 |  |  | 16384 |  |
| `hudchat_transition_message_mode_fade_duration` | 0.25 |  |  | 2 |  |
| `hudchat_new_message_shown_duration` | 12 |  |  | 2 |  |
| `hudchat_new_message_fade_duration` | 1.0 |  |  | 2 |  |
| `hudchat_visibility` | 1 |  |  | 16777216 |  |
| `hudchat_play_text_to_speech` | 0 |  |  | 16777216 |  |
| `hudchat_text_to_speech_max_age` | 900 |  |  | 2 |  |
| `hudchat_text_check_teams` | 1 |  |  | 2 |  |
| `hudchat_enable_old_history_handling` | 0 |  |  | 2 |  |
| `hudchat_clear_on_hide` | 1 |  |  | 2 |  |
| `hudchat_retain_input_state` | 1 |  |  | 2 |  |
| `TextDataFromCommunityOnlyInLobby` | 1 |  |  | 2 |  |
| `cc_linger_time` | 1.0 |  |  | 128 |  |
| `cc_max_duration` | 30.0 |  |  | 2 |  |
| `cc_predisplay_time` | 0.25 |  |  | 128 |  |
| `cc_captiontrace` | 1 |  |  | 2 |  |
| `cc_text_size` | 0 |  |  | 16777216 |  |
| `cc_minvisibleitems` | 1 |  |  | 2 |  |
| `cc_global_norepeat` | 5 |  |  | 2 |  |
| `cc_timeshift_norepeat` | 5 |  |  | 2 |  |
| `locator_icon_min_size_non_ss` | 1.0 |  |  | 2 |  |
| `locator_icon_max_size_non_ss` | 2 |  |  | 2 |  |
| `locator_fade_time` | 0.3 |  |  | 2 |  |
| `locator_lerp_speed` | 5.0f |  |  | 2 |  |
| `locator_lerp_rest` | 2.25f |  |  | 2 |  |
| `locator_lerp_time` | 1.75f |  |  | 2 |  |
| `locator_pulse_time` | 1.0f |  |  | 2 |  |
| `locator_start_at_crosshair` | 0 |  |  | 2 |  |
| `locator_topdown_style` | 0 |  |  | 2 |  |
| `locator_background_style` | 0 |  |  | 2 |  |
| `locator_background_color` | 255 255 255 5 |  |  | 2 |  |
| `locator_background_border_color` | 255 255 255 15 |  |  | 2 |  |
| `locator_background_thickness_x` | 8 |  |  | 2 |  |
| `locator_background_thickness_y` | 0 |  |  | 2 |  |
| `locator_background_shift_x` | 3 |  |  | 2 |  |
| `locator_background_shift_y` | 1 |  |  | 2 |  |
| `locator_background_border_thickness` | 3 |  |  | 2 |  |
| `locator_target_offset_x` | 0 |  |  | 2 |  |
| `locator_target_offset_y` | 0 |  |  | 2 |  |
| `locator_split_maxwide_percent` | 0.80f |  |  | 16384 |  |
| `locator_split_len` | 0.5f |  |  | 16384 |  |
| `cam_ideallag` | 4.0 |  |  | 2 |  |
| `cam_idealdelta` | 4.0 |  |  | 2 |  |
| `cam_idealyaw` | 0 |  |  | 2 |  |
| `cam_idealpitch` | 0 |  |  | 2 |  |
| `cam_idealdist` | 150 |  |  | 2 |  |
| `cam_player_viewheight_scale` | 1.0 |  |  | 2 |  |
| `cam_pitchlock_on` | 0 |  |  | 2 |  |
| `cam_pitchLock_feetRelative` | 0 |  |  | 2 |  |
| `cam_pitchlock_phase` | 0.0 |  |  | 2 |  |
| `cam_pitchlock_period` | 1.0 |  |  | 2 |  |
| `cam_pitchlock_pitchBase` | 0.0 |  |  | 2 |  |
| `cam_pitchlock_pitchRange` | 0.0 |  |  | 2 |  |
| `cam_pitchlock_pitchWiggleRoom` | 0.0 |  |  | 2 |  |
| `cam_pitchfreeze_on` | 0 |  |  | 2 |  |
| `cam_yawfreeze_on` | 0 |  |  | 2 |  |
| `cam_zoomfreeze_on` | 0 |  |  | 2 |  |
| `cam_collision` | 1 |  |  | 2 |  |
| `cam_debug_collision` | 0 |  |  | 2 |  |
| `cam_showangles` | 0 |  |  | 2 |  |
| `c_maxpitch` | 90 |  |  | 2 |  |
| `c_minpitch` | 0 |  |  | 2 |  |
| `c_maxyaw` | 135 |  |  | 2 |  |
| `c_minyaw` | -135 |  |  | 2 |  |
| `c_maxdistance` | 400 |  |  | 2 |  |
| `c_mindistance` | 30 |  |  | 2 |  |
| `c_thirdpersonshoulderoffset` | 17.0 |  |  | 2 |  |
| `c_thirdpersonshoulderdist` | 0.0 |  |  | 2 |  |
| `c_thirdpersonshoulderheight` | 0.0 |  |  | 2 |  |
| `c_thirdpersonshoulderaimdist_70` | 100.0 |  |  | 2 |  |
| `c_thirdpersonshoulderaimdist_90` | 75.0 |  |  | 2 |  |
| `c_thirdpersonshoulderaimdist_110` | 60.0 |  |  | 2 |  |
| `c_thirdpersonshoulderaimdistADS_70` | 50.0 |  |  | 2 |  |
| `c_thirdpersonshoulderaimdistADS_90` | 40.0 |  |  | 2 |  |
| `c_thirdpersonshoulderaimdistADS_110` | 35.0 |  |  | 2 |  |
| `c_thirdpersonshouldergetsviewpunch` | 1 |  |  | 2 |  |
| `thirdperson_mayamode` | 0 |  |  | 16384 |  |
| `joy_advaxisx` | 3 |  |  | 2 |  |
| `joy_advaxisy` | 1 |  |  | 2 |  |
| `joy_advaxisz` | 5 |  |  | 2 |  |
| `joy_advaxisr` | 2 |  |  | 2 |  |
| `joy_advaxisu` | 4 |  |  | 2 |  |
| `joy_advaxisv` | 6 |  |  | 2 |  |
| `joy_legacy` | 0 |  |  | 1073741824 |  |
| `joy_inverty` | 0 |  |  | 16777216 |  |
| `ps5_trig_enable` | 1 |  |  | 16777216 |  |
| `ps5_force_enable_adth` | 1 |  |  | 16777216 |  |
| `joy_rumble` | 2 |  |  | 16777216 |  |
| `joy_movement_stick` | 0 |  |  | 1073741824 |  |
| `joy_xcontroller_cfg_loaded` | 0 |  |  | 2 |  |
| `input_detection_antirecoil_threshold` | 0.01f |  |  | 8194 |  |
| `input_detection_enabled` | 1 |  |  | 8194 |  |
| `input_detection_antirecoil_match_max` | 5 |  |  | 8194 |  |
| `cl_anglespeedkey` | 0.67 |  |  | 2 |  |
| `cl_yawspeed` | 210 |  |  | 2 |  |
| `cl_pitchspeed` | 225 |  |  | 2 |  |
| `cl_upspeed` | 320 |  |  | 16384 |  |
| `lookspring` | 0 |  |  | 128 |  |
| `lookstrafe` | 0 |  |  | 128 |  |
| `gamepad_enabled` | 1 | 0 | 1 | 2 |  |
| `thirdperson_screenspace` | 0 |  |  | 2 |  |
| `ss_mimic` | 0 |  |  | 16386 |  |
| `input_did_turn_threshold` | 1.0f |  |  | 2 |  |
| `viewangle_debug` | 0 |  |  | 16386 |  |
| `sidearmSwapSelectCooldown` | 0.25 |  |  | 2 |  |
| `sidearmSwapSelectDoubleTapTime` | 0.25 |  |  | 2 |  |
| `dodgeInputAllowed` | 1 |  |  | 8194 |  |
| `ordnanceSwapSelectCooldown` | 0.25 |  |  | 2 |  |
| `in_usekeyboardsampletime` | 1 |  |  | 2 |  |
| `player_setting_autosprint` | 0 |  |  | 1090519040 |  |
| `weapon_setting_autocycle_on_empty` | 1 |  |  | 1090519552 |  |
| `gamepad_togglecrouch_hold` | 0 |  |  | 16777216 |  |
| `gamepad_toggle_ads` | 0 |  |  | 16777216 |  |
| `gamepad_toggle_survivalSlot_to_weaponInspect` | 0 |  |  | 16777216 |  |
| `mouse_sensitivity` | 5 | 0.100000001490116 | 20 | 128 |  |
| `mouse_use_per_scope_sensitivity_scalars` | 0 |  |  | 128 |  |
| `mouse_zoomed_sensitivity_scalar_0` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_1` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_2` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_3` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_4` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_5` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_6` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `mouse_zoomed_sensitivity_scalar_7` | 1.0 | 0.100000001490116 | 20 | 128 |  |
| `m_forward` | 1.0 |  |  | 2 |  |
| `m_acceleration` | 0 |  |  | 128 |  |
| `cl_mouseenable` | 1 |  |  | 2 |  |
| `m_invert_pitch` | 0 |  |  | 16777216 |  |
| `cl_warnAboutSoundsOnInvalidEntities` | 1 |  |  | 2 |  |
| `glass_shatter_force_scale` | 1.0 |  |  | 2 |  |
| `glass_shatter_direction_force_scale` | 1.0 |  |  | 2 |  |
| `glass_shatter_size_scale` | 1.0 |  |  | 2 |  |
| `glass_shatter_use_real_direction` | 0 |  |  | 2 |  |
| `func_break_max_pieces` | 15 |  |  | 8320 |  |
| `cl_fasttempentcollision` | 5 |  |  | 2 |  |
| `cl_liveapi_spectator_only` | 1 |  |  | 2 |  |
| `cl_liveapi_write_event_file` | 0 |  |  | 524288 |  |
| `cl_liveapi_skipservermessage` | 1 |  |  | 2 |  |
| `vfog_show_volume_outline` | 0 |  |  | 2 |  |
| `wind_draw_emitters` | 0 |  |  | 2 |  |
| `cl_predictweapons` | 1 |  |  | 512 |  |
| `cl_lagcompensation` | 1 |  |  | 512 |  |
| `cl_predict_viewangles` | 1 |  |  | 2 |  |
| `cl_predict_cmdlimit` | 750 |  |  | 16384 |  |
| `cl_predict_cmdlimit_fullsnap` | 3000 |  |  | 2 |  |
| `cl_predict_error_icon_show` | 1 |  |  | 16384 |  |
| `cl_predict_error_icon_duration` | 0.5 |  |  | 16384 |  |
| `cl_predict_error_icon_threshold_dist` | 1.0 |  |  | 16384 |  |
| `cl_predict_error_icon_threshold_angle` | 0.01 |  |  | 16384 |  |
| `cl_idealpitchscale` | 0 |  |  | 2 |  |
| `cl_predictionlist` | 0 |  |  | 16384 |  |
| `cl_pdump` | -1 |  |  | 16384 |  |
| `cl_pclass` |  |  |  | 16384 |  |
| `cl_pred_optimize` | 1 |  |  | 2 |  |
| `cl_prediction_error_timestamps` | 0 |  |  | 2 |  |
| `cl_misprediction_request_full_update_time` | 15.0 |  |  | 18 |  |
| `misprediction_stuck_report_time` | 8 |  |  | 2 |  |
| `rui_staticPropLimit` | 51 |  |  | 2 |  |
| `rui_asyncTracks` | 0 |  |  | 2 |  |
| `Backtrace_RuiDump_TopLimitForEachGroup` | 8 |  |  | 524288 |  |
| `Backtrace_RuiDump_GroupCountThreshold` | 100 |  |  | 524288 |  |
| `r_vismodellighting_maxdist` | 1000.0 |  |  | 16384 |  |
| `r_vismodellighting_mindist` | 48.0 |  |  | 16384 |  |
| `r_setupBoneWorkerThreadhold` | 1 |  |  | 16384 |  |
| `r_setupBoneWorkSize` | 10 |  |  | 16384 |  |
| `r_setupBoneWortSort` | 1 |  |  | 16384 |  |
| `r_lod_shift` | 0 | -10 |  | 2 |  |
| `cl_skipfastpath` | 0 |  |  | 16384 |  |
| `r_drawparticles` | 1 |  |  | 16384 |  |
| `cl_particles_show_bbox` | 0 |  |  | 16384 |  |
| `cl_particle_limiter_max_system_count` | 0 |  |  | 16384 |  |
| `cl_particle_limiter_max_particle_count` | 10000 |  |  | 16384 |  |
| `cl_particle_limiter_min_kill_distance` | 4000 |  |  | 16384 |  |
| `cl_particle_limiter_overlay` | 0 |  |  | 16384 |  |
| `cl_particle_limiter_display_killed` | 0 |  |  | 16384 |  |
| `particle_scrub_debug` | 0 |  |  | 2 |  |
| `cl_particle_sim_fallback_threshold_ms` | 6.0 |  |  | 2 |  |
| `cl_particle_sim_fallback_base_multiplier` | 5 |  |  | 2 |  |
| `cl_particle_render_fallback_threshold_ms` | 2.0 |  |  | 2 |  |
| `effect_update_array_spam` | 0 |  |  | 2 |  |
| `cl_particle_snoozetime` | 0.166667 |  |  | 16384 |  |
| `r_threaded_particles` | 1 |  |  | 2 |  |
| `r_particle_sim_spike_threshold_ms` | 0 |  |  | 2 |  |
| `r_particle_sim_spike_increment_ms` | 0.25 |  |  | 2 |  |
| `r_particle_timescale` | 1.0 |  |  | 2 |  |
| `cl_particle_max_count` | 0 |  |  | 2 |  |
| `r_jobified_build_particle_list` | 1 |  |  | 2 |  |
| `particlemanager_print_logs` | 0 |  |  | 2 |  |
| `particlemanager_hack_cleanup` | 1 |  |  | 2 |  |
| `particle_gpu_level` | 1 |  |  | 2 |  |
| `cl_particles_show_bbox_name` |  |  |  | 2 |  |
| `cl_particles_show_controlpoints` | 0 |  |  | 16384 |  |
| `cl_aggregate_particles` | 1 |  |  | 2 |  |
| `particle_los_blockscan_enabled` | 1 |  |  | 2 |  |
| `cl_phys_timescale` | 1.0 |  |  | 16384 |  |
| `cl_phys_maxticks` | 3 |  |  | 2 |  |
| `cl_phys_show_active` | 0 |  |  | 16384 |  |
| `cl_physics_invalidate_ents` | 0 |  |  | 2 |  |
| `impact_debug_info` | 0 |  |  | 2 |  |
| `physics_collision_speed_threshold` | 10 |  |  | 8194 |  |
| `colorblind_mode` | 0 | 0 | 3 | 1090519040 |  |
| `reticle_color` |  |  |  | 1090519040 |  |
| `idcolor_ally` | 0.34 0.59 0.86 3 |  |  | 2 |  |
| `idcolor_ally_cb1` | 0.24 0.50 0.96 3 |  |  | 2 |  |
| `idcolor_ally_cb2` | 0.0 0.58 0.77 3 |  |  | 2 |  |
| `idcolor_ally_cb3` | 0.28 0.52 0.97 3 |  |  | 2 |  |
| `idcolor_enemy` | 0.8 0.25 0.15 3 |  |  | 2 |  |
| `idcolor_enemy_cb1` | 0.89 0.78 0.0 3 |  |  | 2 |  |
| `idcolor_enemy_cb2` | 1.0 0.627 0.68 3 |  |  | 2 |  |
| `idcolor_enemy_cb3` | 0.82 0.74 0.06 3 |  |  | 2 |  |
| `idcolor_neutral` | 1.0 1.0 1.0 0.6 |  |  | 2 |  |
| `fx_impact_ally` | 0.49 0.76 1.0 1.0 |  |  | 2 |  |
| `fx_impact_enemy` | 1.0 0.47 0.13 1.0 |  |  | 2 |  |
| `fx_impact_neutral` | 0.86 0.86 0.86 1.0 |  |  | 2 |  |
| `ragdoll_sleepaftertime` | 5 |  |  | 2 |  |
| `cheap_captions_test` | 0 |  |  | 2 |  |
| `cheap_captions_fadetime` | 0 |  |  | 2 |  |
| `r_terrainVirtualTextureCacheHeightInTiles` | 24 |  |  | 2 | int |
| `r_terrainVirtualTextureCacheWidthInTilesLog2` | 5 |  |  | 2 | int |
| `r_terrainVirtualTextureCompactCache` | 0 |  |  | 2 | bool |
| `r_terrainVirtualTextureCompositeTilesPerFrameMax` | 6 |  |  | 2 | int 0 6 |
| `r_terrainVirtualTextureCompositeRequestMaxCount` | 256 |  |  | 2 | int |
| `r_terrainVirtualTextureMipMin` | 0 |  |  | 2 | int |
| `r_terrainVirtualTextureBackgroundMipMin` | 11 |  |  | 2 | int 0 10 |
| `r_terrainVirtualTextureUseDistanceStreaming` | 0 |  |  | 2 | bool |
| `r_terrainVirtualTextureUseCompressedSplatmap` | 1 |  |  | 2 | bool |
| `r_terrainUseLargestCubemap` | 1 |  |  | 2 | bool |
| `r_terrainDynamicLightMaxCount` | 512 |  |  | 2 | int |
| `r_terrainHeightCacheWidthInTilesLog2` | 3 |  |  | 2 | int |
| `r_terrainHeightCacheHeightInTiles` | 12 |  |  | 2 | int |
| `r_terrainLodPatchCountMax` | 8192 |  |  | 2 | int |
| `r_terrainDrawPatchCountMax` | 8192 |  |  | 2 | int |
| `r_terrainLod0RadiusInTiles` | TERRAIN_HEIGHTMAP_LOD0_RADIUS_VERY_HIGH |  |  | 2 | float |
| `r_terrainShaderLODDist` | 100000 |  |  | 2 | float 0 100000 |
| `scr_centertime` | 2 |  |  | 2 |  |
| `cl_showfps` | 0 |  |  | 2 |  |
| `cl_showfps_altframetime` | 1 |  |  | 2 |  |
| `cl_showpos` | 0 |  |  | 524288 |  |
| `cl_showtime` | 0 |  |  | 524288 |  |
| `showmemnumstats` | 0 |  |  | 2 |  |
| `showmemnumstatsrefresh` | 500 |  |  | 2 |  |
| `phys_showObjectCount` | 0 |  |  | 2 |  |
| `hitch_alert_color` | 255 255 0 255 |  |  | 2 |  |
| `hitch_alert_active` | 1 |  |  | 2 |  |
| `hitch_alert_show_large_snapshots` | 0 |  |  | 2 |  |
| `ss_force_primary_fullscreen` | 0 |  |  | 2 |  |
| `ss_verticalsplit` | 0 |  |  | 2 |  |
| `ss_splitmode` | 0 |  |  | 2 |  |
| `cl_showpausedimage` | 1 |  |  | 2 |  |
| `cl_enable_remote_splitscreen` | 0 |  |  | 2 |  |
| `mat_debug_postprocessing_effects` | 0 |  |  | 2 |  |
| `tsaa_numsamples` | 64 |  |  | 2 |  |
| `mat_bloom_amount_override` | -1 |  |  | 2 |  |
| `mat_wide_bloom_amount_override` | -1 |  |  | 2 |  |
| `mat_bloom_cutoff_override` | -1 |  |  | 2 |  |
| `dof_enable` | 1 |  |  | 2 |  |
| `dof_variable_blur` | 0 |  |  | 2 |  |
| `mat_frame_color_enabled` | 1 |  |  | 2 |  |
| `mat_frame_color_spot_metering_screen_ratio` | 0.8 |  |  | 2 |  |
| `mat_frame_color_scale` | 5.0 |  |  | 2 |  |
| `mat_frame_color_bias` | 0.0 |  |  | 2 |  |
| `mat_bloom_cutoff_default` | 1.5 |  |  | 2 |  |
| `mat_bloom_cutoff_exposure_adapt` | 0.0 |  |  | 2 |  |
| `mat_bloom_clamp` | 10 |  |  | 2 |  |
| `mat_bloom_wide_clamp` | 10 |  |  | 2 |  |
| `mat_bloom_wide_exponent_pre` | 1.4 |  |  | 2 |  |
| `mat_bloom_wide_allow_monitor` | 1 |  |  | 2 |  |
| `mat_bloom_streak_exponent_pre` | 1.0f |  |  | 2 |  |
| `mat_bloom_streak_cutoff` | 5.0f |  |  | 2 |  |
| `mat_bloom_streak_clamp` | 5 |  |  | 2 |  |
| `mat_bloom_streak_cutoff_exposure_adapt` | 0.0 |  |  | 2 |  |
| `mat_autoexposure_min` | 0.5 |  |  | 2 |  |
| `mat_autoexposure_max` | 3 |  |  | 2 |  |
| `mat_autoexposure_min_multiplier` | 1.0 |  |  | 2 |  |
| `mat_autoexposure_max_multiplier` | 1.0 |  |  | 2 |  |
| `mat_autoexposure_target_lum_min` | 0.18 |  |  | 2 |  |
| `mat_autoexposure_target_lum_max` | 1.0 |  |  | 2 |  |
| `mat_autoexposure_uncap` | 0 |  |  | 2 |  |
| `mat_autoexposure_compensation` | 0 |  |  | 2 |  |
| `mat_autoexposure_speed` | 0.1 |  |  | 2 |  |
| `mat_autoexposure_debug` | 0 |  |  | 2 | bool |
| `mat_bloom_global_baseline` | 0.1 |  |  | 524288 |  |
| `mat_wide_bloom_global_baseline` | 0.4 |  |  | 524288 |  |
| `mat_screen_blur_enabled` | 1 |  |  | 2 |  |
| `post_process_resolution_mode` | 0 |  |  | 2 |  |
| `post_process_resolution_scale` | 1.0 |  |  | 2 |  |
| `do_blurfade_at_eighth_res_ingame` | 0 |  |  | 2 |  |
| `shake_basicPitchFactor` | 0.20 |  |  | 2 |  |
| `shake_basicRandomRollFactor` | 0.15 |  |  | 2 |  |
| `screenfade_debug` | 0 |  |  | 2 |  |
| `r_updaterefracttexture` | 1 |  |  | 16384 |  |
| `r_updaterefracttexture_allowmultiple` | 0 |  |  | 2 |  |
| `script_debugger_connect_client_on_mapspawn` | 0 |  |  | 2 |  |
| `cl_script_perf_dump_on_shutdown` | 0 |  |  | 2 |  |
| `client_deferredSnapshotScriptCalls` | 1 |  |  | 2 |  |
| `cl_scriptCompileAsync` | 1 |  |  | 2 |  |
| `gladCards_debug` | 0 |  |  | 2 |  |
| `gladcards_wait_for_free_pip` | 1 |  |  | 2 |  |
| `gladcards_delayed_gcard_release_max` | 16 |  |  | 2 |  |
| `gladcards_update_delay_range` | 0.35 |  |  | 2 |  |
| `script_enable_ranked_game_state_pin` | 1 |  |  | 2 |  |
| `script_enable_sort_challenge_flavs_by_progress_with_cache` | 1 |  |  | 524288 |  |
| `script_enable_sort_challenge_flavs_by_progress_verify` | 0 |  |  | 524288 |  |
| `script_weapon_mythic_multikill_kill_threshold` | 2 |  |  | 2 |  |
| `script_weapon_mythic_multikill_variety_timeout_sec` | 300 |  |  | 2 |  |
| `script_weapon_mythic_multikill_roll_chance` | 0.5 |  |  | 2 |  |
| `script_weapon_mythic_vo_delay_sec` | 4.5 |  |  | 2 |  |
| `script_localize_arg_overflow_raise_error` | 0 |  |  | 2 |  |
| `script_obfuscated_id_technique` | 2 |  |  | 2 |  |
| `script_obfuscated_id_magic` | 0 |  |  | 2 |  |
| `use_eadp_shorthash` | 1 |  |  | 524288 |  |
| `hud_setting_showLevelUp` | 1 |  |  | 16777216 |  |
| `hud_setting_showButtonHints` | 1 |  |  | 16777216 |  |
| `hud_setting_showObituary` | 1 |  |  | 16777216 |  |
| `hud_setting_observerFullmapAutoZoom` | 0 |  |  | 16777216 |  |
| `hud_setting_showTeamNamesOnMap` | 0 |  |  | 16777216 |  |
| `hud_setting_showWeaponFlyouts` | 1 |  |  | 16777216 |  |
| `hud_setting_showCallsigns` | 1 |  |  | 16777216 |  |
| `hud_setting_showTips` | 1 |  |  | 16777216 |  |
| `hud_setting_showMedals` | 1 |  |  | 16777216 |  |
| `hud_setting_showMeter` | 1 |  |  | 16777216 |  |
| `hud_setting_adsDof` | 1 |  |  | 16777216 |  |
| `hud_setting_minimapRotate` | 0 |  |  | 16777216 |  |
| `hud_setting_damageIndicatorStyle` | 2 |  |  | 16777216 |  |
| `hud_setting_showEnemyHealthBar` | 1 |  |  | 16777216 |  |
| `hud_setting_showEnemyHighlight` | 1 |  |  | 16777216 |  |
| `hud_setting_damageTextStyle` | 1 |  |  | 16777216 |  |
| `hud_setting_pingAlpha` | 1.0 |  |  | 16777216 |  |
| `hud_setting_accessibleChat` | 0 |  |  | 16777216 |  |
| `hud_setting_pingDoubleTapEnemy` | 1 |  |  | 16777216 |  |
| `hud_setting_streamerMode` | 0 |  |  | 16777216 |  |
| `hud_setting_showHopUpPopUp` | 1 |  |  | 16777216 |  |
| `hud_setting_showOffscreenPortrait` | 1 |  |  | 16777216 |  |
| `hud_setting_accolades_hudState` | 0 |  |  | 16777216 |  |
| `hud_setting_accolades_tier_filter` | 0 |  |  | 16777216 |  |
| `hud_setting_chainHeal` | 1 |  |  | 16777728 |  |
| `hud_setting_energyAmmoDisplay` | 1 |  |  | 16777216 |  |
| `hud_simplifiedStackingDamageEnabled` | 1 |  |  | 2 |  |
| `player_setting_tutorialization` | 2 |  |  | 16777216 |  |
| `player_setting_gamestateawareness_callouts` | 2 |  |  | 16777728 |  |
| `player_setting_arsenals_maphudidentifiers` | 2 |  |  | 16777216 |  |
| `player_setting_lowammo_setting` | 2 |  |  | 16777216 |  |
| `number_shortenToMillionsAfter` | 2000000 |  |  | 2 |  |
| `script_printDeferredCalls` | 0 |  |  | 8194 |  |
| `cl_odsl_enabled` | 1 |  |  | 524288 |  |
| `cl_always_draw_3p_player` | 0 |  |  | 2 |  |
| `use_monitors` | 1 |  |  | 2 |  |
| `monitor_rui_world_enabled` | 0 |  |  | 2 |  |
| `nx_static_lobby_mode` | 1 |  |  | 16384 |  |
| `nx_static_lobby_capture_delay_frames` | 5 |  |  | 16384 |  |
| `nx_static_lobby_capture_debug` | 0 |  |  | 2 |  |
| `r_drawalphasort` | 1 |  |  | 16384 |  |
| `shadow_clear_dist` | 1.0 |  |  | 16384 |  |
| `r_fadeincode` | 0 |  |  | 2 |  |
| `staticProp_refineDrawOnWorker` | 3 |  |  | 2 |  |
| `gl_clear_color_buffer` | 0 |  |  | 16384 |  |
| `gl_clear_randomcolor` | 0 |  |  | 16384 |  |
| `gl_clear_randomcolor_period_sec` | 1.0 |  |  | 16384 |  |
| `gl_clear_fogcolor` | 1 |  |  | 16384 |  |
| `gl_clear_mrt4` | 0 |  |  | 16384 |  |
| `r_main_view_spline_pixel_scale` | 1.0 |  |  | 16384 |  |
| `viewmodel_selfshadow_tightbounds` | 1 |  |  | 2 |  |
| `viewmodel_selfshadow_debug_2d` | 0 |  |  | 2 |  |
| `static_shadow_debug_2d` | 0 |  |  | 2 |  |
| `viewmodel_bounds_draw` | 0 |  |  | 2 |  |
| `viewmodel_bounds_draw_lock` | 0 |  |  | 2 |  |
| `mat_lightcull_subviews` | 0 |  |  | 16384 |  |
| `r_particle_lighting_enable` | 1 |  |  | 2 |  |
| `r_particle_lighting_debug` | 0 |  |  | 2 |  |
| `r_particle_low_res_debug` | 0 |  |  | 2 |  |
| `r_drawstaticprops` | 1 |  |  | 16384 |  |
| `r_drawsky` | 1 |  |  | 16384 |  |
| `r_sky_ignoreAngles` | 0 |  |  | 16384 |  |
| `r_draw_skybox_before_ss_effects` | 1 |  |  | 1073741824 |  |
| `r_blurmenubg` | 1 |  |  | 2 |  |
| `r_drawviewmodel` | 1 |  |  | 16384 |  |
| `r_drawopaquerenderables` | 1 |  |  | 16384 |  |
| `r_drawtransrenderables` | 1 |  |  | 16384 |  |
| `r_drawscreenspaceparticles` | 1 |  |  | 2 |  |
| `fog_enable` | 1 |  |  | 1073741826 |  |
| `fog_enableskybox` | 1 |  |  | 2 |  |
| `cl_drawmonitors` | 1 |  |  | 2 |  |
| `r_earlyRenderables` | 1 |  |  | 2 |  |
| `r_zfill` | 1 |  |  | 16384 |  |
| `r_zfill_all` | 1 |  |  | 1073741824 |  |
| `r_zfill_static_props_deferred` | 1 |  |  | 1073741824 |  |
| `r_zfill_all_lobby` | 1 |  |  | 16384 |  |
| `r_zfill_world_occluder` | 1 |  |  | 16384 |  |
| `r_zfill_world_meshes` | 0 |  |  | 16384 |  |
| `r_zfill_static_props` | 0 |  |  | 16384 |  |
| `r_zfill_opaque_renderables` | 0 |  |  | 16384 |  |
| `r_zfill_heightmap` | 1 |  |  | 16384 |  |
| `r_drawdepth_of_blend2transparent` | 1 |  |  | 2 |  |
| `view_models_draw_early_depth` | 1 |  |  | 2 |  |
| `r_cockpit_allow_extra_refract_update` | 0 |  |  | 2 |  |
| `r_drawsky_depth_prepass` | 1 |  |  | 524288 |  |
| `cl_parallelParticlePreDrawWork` | 1 |  |  | 2 |  |
| `r_opaqueparticlespredraw_depthpass` | 1 |  |  | 524288 |  |
| `monitor_postfx` | 1 |  |  | 2 |  |
| `monitor_cc` | 1 |  |  | 2 |  |
| `monitor_zfar_override_enabled` | 0 |  |  | 2 |  |
| `monitor_zfar_override` | 0 |  |  | 2 |  |
| `pip_wait_frames_before_scriptcb` | 3 |  |  | 2 |  |
| `cl_deferred_effects` | 1 |  |  | 2 |  |
| `wind_override_volumes` | 0 |  |  | 2 |  |
| `wind_dir` | 0 1 0 |  |  | 2 |  |
| `wind_speed` | 10 |  |  | 2 |  |
| `wind_gust_scale` | 1 |  |  | 2 |  |
| `wind_time` | 0 |  |  | 2 |  |
| `wind_override_time` | 0 |  |  | 2 |  |
| `wind_override_flags` | 0 |  |  | 2 |  |
| `wind_override_color` | 0 |  |  | 2 |  |
| `wind_draw_volumes` | 0 |  |  | 2 |  |
| `wind_draw_overlap_only` | 0 |  |  | 2 |  |
| `wind_draw_dir` | 0 |  |  | 2 |  |
| `pvs_debug_overlay` | 0 |  |  | 2 | bool |
| `rendering_debug_overlay` | 0 |  |  | 2 | bool |
| `lighting_debug_overlay` | 0 |  |  | 2 | bool |
| `hdr_screenshot_default_filename` | HDRScreenshot.exr |  |  | 2 |  |
| `hdr_screenshot_directory` |  |  |  | 130 |  |
| `mat_debugalphasort` | 0 |  |  | 16386 |  |
| `script_debugger_connect_ui_auto` |  |  |  | 2 |  |
| `gamepad_button_layout` | 0 |  |  | 16777216 |  |
| `gamepad_buttons_are_southpaw` | 0 |  |  | 16777216 |  |
| `gamepad_stick_layout` | 0 |  |  | 16777216 |  |
| `gamepad_use_type` | 2 |  |  | 16777216 |  |
| `player_setting_damage_closes_deathbox_menu` | 1 |  |  | 16777728 |  |
| `gamepad_custom_pilot` | 0,1,2,3,4,5,6,7,8,9,10,11,12,13 |  |  | 16777216 |  |
| `gamepad_custom_titan` | 0,1,2,3,4,5,6,7,8,9,10,11,12,13 |  |  | 16777216 |  |
| `feature_suppression_flags` | 0 |  |  | 18 |  |
| `first_time_player_state` | 0 |  |  | 16777216 |  |
| `intro_viewed` | 0 |  |  | 16777216 |  |
| `gamma_adjusted` | 0 |  |  | 16777216 |  |
| `eula_version` | 1 |  |  | 2 |  |
| `eula_version_accepted` | 0 |  |  | 16777216 |  |
| `menu_was_multiplayer_played_last` | 0 |  |  | 16777216 |  |
| `rankedplay_display_enabled` | 0 |  |  | 16777216 |  |
| `rankedplay_voice_enabled` | 0 |  |  | 16777216 |  |
| `vscript_ui_do_delay_init` | 1 |  |  | 18 |  |
| `grx_vertical_dialogue_confirmation` | 1 |  |  | 2 |  |
| `net_minResetIdleTimerInterval` | 10 |  |  | 2 |  |
| `cl_particle_batch_mode` | 1 |  |  | 2 |  |
| `cl_particle_control_snap_mode` | 0 |  |  | 16384 |  |
| `cl_particle_control_snap_dist` | 2000.0 |  |  | 16384 |  |
| `reactive_wakeOnStop` | 1 |  |  | 2 |  |
| `vm_effect_format_attachments` | 0 |  |  | 2 |  |
| `particleEffect_checkShouldStillPlay` | 1 |  |  | 2 |  |
| `particleEffect_skipViewmodelControlPointFormatting` | 1 |  |  | 2 |  |
| `cl_pred_error_verbose` | 0 |  |  | 2 |  |
| `cl_ragdoll_force_fade_time_on_moving_geo` | 5 |  |  | 2 |  |
| `g_debug_ragdoll_removal` | 0 |  |  | 24576 |  |
| `g_ragdoll_important_maxcount` | 2 |  |  | 8194 |  |
| `voice_modenable` | 1 |  |  | 1073741952 |  |
| `voice_clientdebug` | 0 |  |  | 2 |  |
| `dialogue_cat_generic` | 1 |  |  | 2 |  |
| `dialogue_cat_ping_flavor` | 1 |  |  | 16777216 | bool |
| `dialogue_cat_ping_important` | 1 |  |  | 16777216 | bool |
| `dialogue_cat_legend_flavor` | 1 |  |  | 16777216 | bool |
| `dialogue_cat_legend_important` | 1 |  |  | 16777216 | bool |
| `dialogue_cat_host_flavor` | 1 |  |  | 16777216 | bool |
| `dialogue_cat_host_important` | 1 |  |  | 16777216 | bool |
| `dialogue_cat_weapon_flavor` | 1 |  |  | 16777216 | bool |
| `dialogue_debug` | 0 |  |  | 2 | bool |
| `baseanimatingoverlay_playbackRateThreshold` | 0.05 |  |  | 2 |  |
| `fire_animevents_overlay_not_active` | 0 |  |  | 8194 |  |
| `ik_enable` | 1 |  |  | 8194 |  |
| `ik_enable_client` | 1 |  |  | 8194 |  |
| `ik_debug` | 0 |  |  | 8194 |  |
| `ik_debug_ent` |  |  |  | 8194 |  |
| `ik_debug_chain` |  |  |  | 8194 |  |
| `ik_debug_text` | 0 |  |  | 8194 |  |
| `ik_latch` | 1 |  |  | 8194 |  |
| `ik_unlatch_max_rate` | 5 |  |  | 8194 |  |
| `ground_trace_hull_radius` | 12.0f |  |  | 8194 |  |
| `animEvent_debug` | 0 |  |  | 8194 |  |
| `animEvent_debugEnt` | 0 |  |  | 8194 |  |
| `animEvent_imgui` | 0 |  |  | 24578 |  |
| `anim_window_debug` | 0 |  |  | 8194 |  |
| `viewmodel_enforce_monotonic_anim` | 1 |  |  | 532480 |  |
| `cl_anim_resetevents_on_seq_change` | 1 |  |  | 2 |  |
| `cl_anim_resetEvents_firstPredictionOnly` | 1 |  |  | 2 |  |
| `ik_height_adjust` | 1 |  |  | 8194 |  |
| `ik_height_adjust_speed` | 2.0 |  |  | 8194 |  |
| `ik_height_adjust_move_speed` | 2.0 |  |  | 8194 |  |
| `ik_height_adjust_debug` | 0 |  |  | 8194 |  |
| `ik_height_adjust_sine` | 0 |  |  | 8194 |  |
| `ik_normal_lerp_rate` | 100 |  |  | 8194 |  |
| `anim_set_prev_seq_reporting` | 1 |  |  | 2 |  |
| `anim_window_imgui` | 0 |  |  | 2 |  |
| `weaponSwitch3p_checkNewWeapon` | 1 |  |  | 8194 |  |
| `universal_weapon_disable` | 1 |  |  | 8194 |  |
| `player_overheat_weapon_switch_block_update` | 1 |  |  | 8194 |  |
| `offhand_weapon_self_interrupt_weapon_activation` | 1 |  |  | 8194 |  |
| `player_overheat_cooldown_delay` | 1.0f |  |  | 8194 |  |
| `player_overheat_cooldown_time` | 8.0f |  |  | 8194 |  |
| `player_overheat_time_to_overheat` | 1.33f |  |  | 8194 |  |
| `player_overheat_rechamber_time_multiplier` | 0.5f |  |  | 8194 |  |
| `lerp_debugEnt` | -2 |  |  | 8194 |  |
| `unique_entity_names` | 0 |  |  | 8194 |  |
| `trigger_ignore_nonsolids` | 1 |  |  | 8194 |  |
| `entity_error_on_hitbox_count_mismatch` | 1 |  |  | 8194 |  |
| `entity_skipRedundantAddEffects` | 1 |  |  | 2 |  |
| `clear_scriptname_on_remove` | 1 |  |  | 8194 |  |
| `script_precache_errors` | 1 |  |  | 24576 |  |
| `realms_add_child_to_parent_by_default` | 0 |  |  | 8194 |  |
| `realms_script_error_on_parenting_mismatch` | 0 |  |  | 8194 |  |
| `miles_replay_transition_enable_early_cleanup` | 1 |  |  | 8194 |  |
| `find_mismatched_player_collision_bug` | 1 |  |  | 8194 |  |
| `use_refraction_cloak` | 1 |  |  | 8194 |  |
| `area_cloak_material_set` | 0 |  |  | 8194 |  |
| `use_vm_cloak_offset` | 1.0 |  |  | 2 |  |
| `highlight_verbose` | 0 |  |  | 8194 |  |
| `player_usercmd_skipping_enabled` | 1 |  |  | 8194 |  |
| `can_stand_on_obb` | 1 |  |  | 2 |  |
| `viewmodel_attachment_fov_fix` | 1 |  |  | 2 |  |
| `grenades_collide_against_hitboxes` | 1 |  |  | 524288 |  |
| `scriptremotefunctions_stringMaxStored` | 512 |  |  | 2 |  |
| `scriptremotefunctions_debug` | 0 |  |  | 2 |  |
| `scriptremotefunctions_printReconnectDiscards` | 0 |  |  | 2 |  |
| `scriptremotefunctions_dropNullEntity` | 0 |  |  | 2 |  |
| `scriptremotefunctions_printWarningNullEntity` | 1 |  |  | 2 |  |
| `scriptremotefunctions_enforceTypedEntity` | 1 |  |  | 2 |  |
| `scriptremotefunctions_checkRestrictedType` | 1 |  |  | 2 |  |
| `scriptremotefunctions_assert_on_bad_params` | 1 |  |  | 2 |  |
| `scriptremotefunctions_reject_floats_outside_range` | 1 |  |  | 2 |  |
| `scriptremotefunctions_saveFuncName` | 1 |  |  | 2 |  |
| `remote_function_pin_tracking` | 1 |  |  | 2 |  |
| `remote_function_clear_stats_on_game_state_change` | 0 |  |  | 2 |  |
| `cl_bounds_show_errors` | 0 |  |  | 2 |  |
| `cl_updatedirty_async` | 0 |  |  | 2 |  |
| `spatial_partition_deadlock_assert` | 1 |  |  | 8194 |  |
| `r_debug_draw_box_depth_test` | 1 |  |  | 2 |  |
| `DoorSoundPrefixSingle` | Door_Single_ |  |  | 2 |  |
| `DoorSoundPrefixDouble` | Door_Single_ |  |  | 2 |  |
| `dsp_enabled` | 1 |  |  | 8194 |  |
| `dsp_health_multiplier` | 0.2 |  |  | 8194 |  |
| `dsp_notify_damage` | 0 |  |  | 8194 |  |
| `player_useMovementBounds` | 1 |  |  | 8194 |  |
| `player_movementBounds_predictionShare` | 1 |  |  | 8194 |  |
| `skip_time` | 1.0 |  |  | 8194 |  |
| `skip_replenish_double_jump` | 1 |  |  | 8194 |  |
| `skip_sounds` | 0 |  |  | 8194 |  |
| `skip_jump_height_fraction` | 1.0 |  |  | 8194 |  |
| `skip_jump_height_speed` | 450 |  |  | 8194 |  |
| `skip_speed_reduce` | 100 |  |  | 8194 |  |
| `skip_speed_retain` | -1 |  |  | 8194 |  |
| `ground_reject_bvh_vertex` | 1 |  |  | 8194 |  |
| `superjump_min_height_fraction` | 0.25 |  |  | 8194 |  |
| `superjump_drain_power_onfail` | 0 |  |  | 8194 |  |
| `superjump_fail_sound_when_jump_limit` | 1 |  |  | 8194 |  |
| `superjump_limit` | 0 |  |  | 8194 |  |
| `superjump_powerreset_onground` | 1 |  |  | 8194 |  |
| `superjump_limitreset_onwallrun` | 1 |  |  | 8194 |  |
| `superjump_jumppad_enable_time` | 0.1 |  |  | 8194 |  |
| `jump_graceperiod` | 0.2 |  |  | 8194 |  |
| `jump_graceperiodmin` | 0.2 |  |  | 8194 |  |
| `jump_graceperiodmax` | 0.5 |  |  | 8194 |  |
| `jump_grace_strength` | 0.7 |  |  | 8194 |  |
| `jump_grace_max` | 0.7 |  |  | 8194 |  |
| `jump_grace_require_tap` | 1 |  |  | 8194 |  |
| `jump_grace_min_tap_period` | 0.0 |  |  | 8194 |  |
| `jump_grace_decay_start_tap_count` | 1000 |  |  | 8194 |  |
| `jump_grace_multi_tap_decay` | 1.0 |  |  | 8194 |  |
| `jump_grace_max_tap_count` | 1000 |  |  | 8194 |  |
| `jump_grace_limit_to_90` | 0 |  |  | 8194 |  |
| `jump_grace_jump` | 1 |  |  | 8194 |  |
| `jump_grace_cutoff_speed` | 1000 |  |  | 8194 |  |
| `jump_grace_multi_tap_decay_velocity_based_max_decay` | 0.0 |  |  | 8194 |  |
| `jump_grace_multi_tap_decay_velocity_based_max_speed` | 900 |  |  | 8194 |  |
| `jump_grace_multi_tap_decay_velocity_based_easing_type` | 1 |  |  | 8194 |  |
| `jump_grace_controller_disable_duration` | -1.0 |  |  | 8194 |  |
| `stuck_debugging` | 0 |  |  | 8194 |  |
| `stuck_debugging_world_only` | 0 |  |  | 8194 |  |
| `dodge_viewTiltMax` | 10 |  |  | 8194 |  |
| `dodge_cockpitTiltMax` | 4 |  |  | 8194 |  |
| `dodge_cockpitOffsetMax` | 3 |  |  | 8194 |  |
| `dodge_cockpitHack` | 0 |  |  | 8194 |  |
| `dodge_viewTiltIncreaseSpeed` | 5 |  |  | 8194 |  |
| `dodge_viewTiltDecreaseSpeed` | 2.5 |  |  | 8194 |  |
| `dodge_viewTiltFalloffTime` | .7 |  |  | 8194 |  |
| `dodge_vertical_enable` | 0 |  |  | 8194 |  |
| `dodge_vertical_horzspeedscale` | 0.5 |  |  | 8194 |  |
| `dodge_vertical_threshold` | 0.1 |  |  | 8194 |  |
| `dodge_vertical_in_air` | 1 |  |  | 8194 |  |
| `tether_default_radius` | 250 |  |  | 8194 |  |
| `tether_default_strength` | 25 |  |  | 8194 |  |
| `tether_strength_healthScale` | 1 |  |  | 8194 |  |
| `tether_max_stretch_scale` | 1.5 |  |  | 8194 |  |
| `tether_max_stretch_strength_mult` | 2000 |  |  | 8194 |  |
| `tether_maxvel` | 200 |  |  | 8194 |  |
| `tether_maxStretchDamage` | 50 |  |  | 8194 |  |
| `tether_default_damageScale` | 0.00 |  |  | 8194 |  |
| `tether_default_healthDrainDelay` | 0 |  |  | 8194 |  |
| `tether_default_healthDrainCutoffPct` | 0 |  |  | 8194 |  |
| `tether_default_healthDrain` | 200 |  |  | 8194 |  |
| `tether_healthDrainNPC` | 200 |  |  | 8194 |  |
| `tether_dodge_damage` | 0 |  |  | 8194 |  |
| `tether_gravity_dmg_frac_per_sec` | 0.0 |  |  | 8194 |  |
| `tether_zipline_scaling_min_vel` | 200 |  |  | 8194 |  |
| `tether_zipline_strength_scale` | 0.15 |  |  | 8194 |  |
| `player_extraairaccelleration` | 2.0 |  |  | 8194 |  |
| `wallrun_enable` | 1 |  |  | 8194 |  |
| `wallrun_debug` | 0 |  |  | 8194 |  |
| `wallrun_minAngle_air` | 180.0 |  |  | 8194 |  |
| `wallrun_slipstarttime` | 1.5 |  |  | 8194 |  |
| `wallrun_hangslipstarttime` | 3.0 |  |  | 8194 |  |
| `wallrun_slipduration` | 1.0 |  |  | 8194 |  |
| `wallrun_hangslipduration` | 1.0 |  |  | 8194 |  |
| `wallrun_noInputSlipFrac` | 0.7 |  |  | 8194 |  |
| `wallrun_fallAwaySpeed` | 70.0 |  |  | 8194 |  |
| `wallrun_maxViewTilt` | 10.0 |  |  | 8194 |  |
| `wallrun_viewTiltSpeed` | 6.0 |  |  | 8194 |  |
| `wallrun_viewTiltPredictTime` | 0.25 |  |  | 8194 |  |
| `wallrun_upwardAutoPush` | 0.65 |  |  | 8194 |  |
| `wallrun_hangStopTime` | 0.5 |  |  | 8194 |  |
| `wallrun_strengthLossStart` | 1000 |  |  | 8194 |  |
| `wallrun_strengthLossEnd` | 1000 |  |  | 8194 |  |
| `wallrun_repelEnable` | 1 |  |  | 8194 |  |
| `wallrun_repelTimeMin` | 0.2 |  |  | 8194 |  |
| `wallrun_repelTimeMax` | 0.4 |  |  | 8194 |  |
| `wallrun_repelSoftness` | 5.0 |  |  | 8194 |  |
| `wallrun_rotateMaxRate` | 3 |  |  | 8194 |  |
| `wallrun_angleChangeMinCos` | 0.8 |  |  | 8194 |  |
| `wallrun_sameWallDot` | 0.9 |  |  | 8194 |  |
| `wallrun_sameWallDist` | 100 |  |  | 8194 |  |
| `wallrun_sameWallSlope` | 0 |  |  | 8194 |  |
| `wallrun_pushAwayFallOffTime` | 0.05 |  |  | 8194 |  |
| `wallrun_retry_interval` | 0.07 |  |  | 8194 |  |
| `wallrun_avoid_wall_top_decel` | 3000 |  |  | 8194 |  |
| `traversal_enable` | 1 |  |  | 8194 |  |
| `traversal_hand_debug` | 0 |  |  | 8194 |  |
| `traversal_hand_required_width` | 6 |  |  | 8194 |  |
| `traversal_anim` | 1 |  |  | 8194 |  |
| `traversal_cooldown` | 0.5 |  |  | 8194 |  |
| `traversal_window_enable` | 1 |  |  | 8194 |  |
| `traversal_window_duration` | 0.3 |  |  | 8194 |  |
| `traversal_window_sideways_offset` | 18 |  |  | 8194 |  |
| `traversal_window_forward_offset` | 6 |  |  | 8194 |  |
| `traversal_window_hand_vertical_offset` | 22 |  |  | 8194 |  |
| `traversal_window_finish_angle` | 45 |  |  | 8194 |  |
| `automantle_enable` | 1 |  |  | 8194 |  |
| `automantle_disable_hang` | 0 |  |  | 8194 |  |
| `automantle_debug` | 0 |  |  | 8194 |  |
| `automantle_height_below` | -10 |  |  | 8194 |  |
| `automantle_height_level` | 10 |  |  | 8194 |  |
| `automantle_height_above` | 30 |  |  | 8194 |  |
| `automantle_searchdist` | 5.f |  |  | 8194 |  |
| `automantle_forwarddist` | 26.f |  |  | 8194 |  |
| `automantle_mindist` | 18.f |  |  | 8194 |  |
| `automantle_rest_frac` | 0.4 |  |  | 8194 |  |
| `automantle_rest_frac_below` | 0.3 |  |  | 8194 |  |
| `automantle_maxangle_push` | 50 |  |  | 8194 |  |
| `automantle_maxangle_view` | 50 |  |  | 8194 |  |
| `automantle_wallrun_maxangle_view` | 45 |  |  | 8194 |  |
| `automantle_jumpoff_duration` | 0.1 |  |  | 8194 |  |
| `automantle_jumpoff_anim_maxfrac` | 0.5 |  |  | 8194 |  |
| `automantle_backoff_anim_maxfrac` | 0.7 |  |  | 8194 |  |
| `automantle_dangle_required_space` | 60 |  |  | 8194 |  |
| `automantle_gun_enable_height` | 33 |  |  | 8194 |  |
| `automantle_cooldown` | .25 |  |  | 8194 |  |
| `automantle_trace_debug` | 0 |  |  | 8194 |  |
| `grapple_forcedRetractVel` | 3000 |  |  | 8194 |  |
| `grapple_fallSpeed` | 300 |  |  | 8194 |  |
| `grapple_initialImpulse_human` | 350 |  |  | 8194 |  |
| `grapple_initialImpulse_titan` | 350 |  |  | 8194 |  |
| `grapple_initialImpulseOffGround_human` | 50 |  |  | 8194 |  |
| `grapple_initialImpulseOffGround_titan` | 0 |  |  | 8194 |  |
| `grapple_initialImpulseOffGround_human_npc` | 150 |  |  | 8194 |  |
| `grapple_initialSpeedMin_human` | 0 |  |  | 8194 |  |
| `grapple_initialSpeedMin_titan` | 0 |  |  | 8194 |  |
| `grapple_initialSlowFrac_human` | 1 |  |  | 8194 |  |
| `grapple_initialSlowFrac_titan` | 0.5 |  |  | 8194 |  |
| `grapple_initialSlowFracVert_human` | 0.4 |  |  | 8194 |  |
| `grapple_initialSlowFracVert_titan` | 0.1 |  |  | 8194 |  |
| `grapple_accel_human` | 1000 |  |  | 8194 |  |
| `grapple_accel_titan` | 1800 |  |  | 8194 |  |
| `grapple_decel_human` | 425 |  |  | 8194 |  |
| `grapple_decel_titan` | 200 |  |  | 8194 |  |
| `grapple_decelMeleeStrength` | 1 |  |  | 8194 |  |
| `grapple_around_obstacle_accel` | 1000 |  |  | 8194 |  |
| `grapple_lift` | 25 |  |  | 8194 |  |
| `grapple_speedRampMin_human` | 50 |  |  | 8194 |  |
| `grapple_speedRampMin_titan` | 400 |  |  | 8194 |  |
| `grapple_speedRampMax_human` | 400 |  |  | 8194 |  |
| `grapple_speedRampMax_titan` | 750 |  |  | 8194 |  |
| `grapple_speedRampTime_human` | 1.5 |  |  | 8194 |  |
| `grapple_speedRampTime_titan` | 1.0 |  |  | 8194 |  |
| `grapple_swingPullSpeedScale` | 0.025 |  |  | 8194 |  |
| `grapple_swingPullSpeedLength` | 300.0 |  |  | 8194 |  |
| `grapple_swingAngle` | 45 |  |  | 8194 |  |
| `grapple_swingPullAngle` | 0 |  |  | 8194 |  |
| `grapple_gravityPushUnderContribution` | 2 |  |  | 8194 |  |
| `grapple_letGravityHelpCosAngle` | 0.8 |  |  | 8194 |  |
| `grapple_jumpFrac` | 1.0 |  |  | 8194 |  |
| `grapple_pullDelay_human` | 0.2 |  |  | 8194 |  |
| `grapple_pullDelay_titan` | 0.2 |  |  | 8194 |  |
| `grapple_windowCheckDist` | 150 |  |  | 8194 |  |
| `grapple_autoMeleeOnDetach` | 1 |  |  | 8194 |  |
| `grapple_autoMeleePredictTime` | 0.13 |  |  | 8194 |  |
| `grapple_autoMeleeConvergeTime` | 1.0 |  |  | 8194 |  |
| `grapple_autoMeleeViewRotateSpeedNear` | 3 |  |  | 8194 |  |
| `grapple_autoMeleeViewRotateSpeedFar` | 1 |  |  | 8194 |  |
| `grapple_autoMeleePredict` | 0 |  |  | 8194 |  |
| `grapple_autoMantle` | 0.25 |  |  | 8194 |  |
| `grapple_disableMeleeWhenActive` | 0 |  |  | 8194 |  |
| `grapple_rodeoVerticalImpulse` | 750 |  |  | 8194 |  |
| `grapple_titanEmbarkDist` | 250 |  |  | 8194 |  |
| `grapple_gracePeriod` | 0.25 |  |  | 8194 |  |
| `grapple_detachExtraAllowedLength` | 256 |  |  | 8194 |  |
| `grapple_debug` | 0 |  |  | 8194 |  |
| `lerp_autoMantle` | 0.25 |  |  | 8194 |  |
| `freefall_sound_height` | 200.0 |  |  | 8194 |  |
| `freefall_sound_autoplay_time` | 1.0 |  |  | 8194 |  |
| `slide_max_duck_frac_to_start` | 1.0 |  |  | 8194 |  |
| `slide_max_angle_dot` | 0.6 |  |  | 8194 |  |
| `slide_step_velocity_reduction` | 10 |  |  | 8194 |  |
| `slide_auto_stand` | 0 |  |  | 8194 |  |
| `slide_while_on_unwalkable_ground` | 0 |  |  | 8194 |  |
| `one_handed_change_rate` | 1.25 |  |  | 10 |  |
| `wallclimb_vertical_gain_reduction` | 128 |  |  | 8194 |  |
| `jump_pad_geo_trace_debug` | 0 |  |  | 8194 |  |
| `airslowmo_scripted_speed` | 0.8 |  |  | 8194 |  |
| `airslowmo_enter_time` | 0.25 |  |  | 8194 |  |
| `airslowmo_leave_time` | 1.0 |  |  | 8194 |  |
| `airslowmo_enabled` | 0 |  |  | 8194 |  |
| `airslowmo_when_hovering` | 1 |  |  | 8194 |  |
| `airslowmo_ground_immediate_end` | 0 |  |  | 8194 |  |
| `armored_leap_disable_player_move_input` | 1 |  |  | 8194 |  |
| `viewpunch_base_springDampingX` | 9.0 |  |  | 8194 |  |
| `viewpunch_base_springDampingY` | 9.0 |  |  | 8194 |  |
| `viewpunch_base_springDampingZ` | 9.0 |  |  | 8194 |  |
| `viewpunch_base_springConstantX` | 65.0 |  |  | 8194 |  |
| `viewpunch_base_springConstantY` | 65.0 |  |  | 8194 |  |
| `viewpunch_base_springConstantZ` | 65.0 |  |  | 8194 |  |
| `controller_constant_aim_sense_debounce` | -1.0 |  |  | 24576 |  |
| `jitter_aim_prevention_oscillation_threshold` | -1 |  |  | 8194 |  |
| `player_launch_debug` | 0 |  |  | 8194 |  |
| `bleedout_sliding_disables_jump` | 1 |  |  | 8194 |  |
| `mantle_boost_input_setting` | 1 |  |  | 16777728 |  |
| `traversal_move_crouch_mantles_enabled` | 0 |  |  | 8194 |  |
| `tapstrafe_telemetry_delay` | 0.3 |  |  | 2 |  |
| `tapstrafe_telemetry_max_events_per_jump` | 2 |  |  | 2 |  |
| `tapstrafe_repeated_tapping_time_between_taps` | 0.2 |  |  | 2 |  |
| `tapstrafe_repeated_tapping_number_of_taps` | 3 |  |  | 2 |  |
| `mantle_boost_disables_tap_strafes` | 1 |  |  | 8194 |  |
| `ground_debug` | 0 |  |  | 8194 |  |
| `enable_height_based_land_anims` | 1 |  |  | 8194 |  |
| `enable_height_based_land_anims_titans` | 0 |  |  | 8194 |  |
| `enable_height_based_land_pov_anims_titans` | 1 |  |  | 8194 |  |
| `gamemovement_duck_debounce_threshold` | 0.0 |  |  | 8194 |  |
| `sv_optimizedmovement` | 1 |  |  | 8194 |  |
| `skyward_launch_obstacle_avoidance` | 1 |  |  | 8194 |  |
| `gamemovement_player_respawn_sounds_cooldown` | 1.0 |  |  | 8194 |  |
| `window_hint_lookahead_time` | 0.8 |  |  | 8194 |  |
| `window_hint_max_horz_vel_change_dot` | 0.966f |  |  | 8194 |  |
| `window_hint_max_vel_change_up` | 80 |  |  | 8194 |  |
| `window_hint_max_vel_change_down` | 150 |  |  | 8194 |  |
| `window_hint_permissive_max_horz_vel_change_dot` | 0.88f |  |  | 8194 |  |
| `window_hint_permissive_max_vel_change_up` | 300 |  |  | 8194 |  |
| `window_hint_permissive_max_vel_change_down` | 300 |  |  | 8194 |  |
| `window_hint_min_horz_vel` | 100 |  |  | 8194 |  |
| `window_hint_fov_horz` | 60 |  |  | 8194 |  |
| `window_hint_keyboard_fov_horz` | 7 |  |  | 8194 |  |
| `window_hint_fov_up` | 60 |  |  | 8194 |  |
| `window_hint_fov_down` | 0 |  |  | 8194 |  |
| `melee_lunge_abort_if_blocked` | 1 |  |  | 8194 |  |
| `melee_lunge_abort_distance` | 0.25 |  |  | 8194 |  |
| `melee_lunge_force_enable_flying` | 1 |  |  | 8194 |  |
| `melee_lunge_use_closest_distance_between_cylinders` | 1 |  |  | 8194 |  |
| `melee_lunge_slide` | 1 |  |  | 8194 |  |
| `melee_lunge_lag_compensate_target` | 1 |  |  | 8194 |  |
| `sprinttilt_accel` | 35 |  |  | 8194 |  |
| `sprinttilt_maxvel` | 2 |  |  | 8194 |  |
| `sprinttilt_turnrange` | 120 |  |  | 8194 |  |
| `sv_players` | 1 |  |  | 8210 |  |
| `sv_tournament_assist_style_override` | 0 |  |  | 8194 |  |
| `sv_private_assist_style_override` | 1 |  |  | 8194 |  |
| `sv_tournament_anonymous_mode` | 0 |  |  | 8194 |  |
| `sv_aimassist_exp` | 0 |  |  | 8194 |  |
| `cl_observer_preset_team` | -1 |  |  | 1073741832 |  |
| `cl_observer_preset_playerSlot` | 0 |  |  | 1073741832 |  |
| `cl_observer_preset_playerHash` |  |  |  | 1073741832 |  |
| `mp_gamemode` |  |  |  | 73730 |  |
| `was_loaded` |  |  |  | 73730 |  |
| `mp_enablematchending` | 1 |  |  | 8194 |  |
| `mp_enabletimelimit` | 1 |  |  | 8194 |  |
| `teams_unassigned_are_friendly` | 0 |  |  | 8194 |  |
| `mp_player_level` | 0 |  |  | 16777216 |  |
| `playlist_variableErrorsChecks` | 1 |  |  | 8194 |  |
| `damageinfo_defendInvalidValues` | 0 |  |  | 8194 |  |
| `roamingcam_fakeTeam` | 0 |  |  | 2 |  |
| `sv_gravity` | 750 |  |  | 8194 |  |
| `sv_stopspeed` | 100 |  |  | 8194 |  |
| `sv_specaccelerate` | 1000.0 |  |  | 8320 |  |
| `sv_specspeed` | 5.0 |  |  | 8320 |  |
| `sv_specnoclip` | 1 |  |  | 8320 |  |
| `sv_maxspeed` | 320 |  |  | 8194 |  |
| `sv_airaccelerate` | 10 |  |  | 8194 |  |
| `sv_wateraccelerate` | 10 |  |  | 8194 |  |
| `sv_footsteps` | 1 |  |  | 8194 |  |
| `sv_rollspeed` | 200 |  |  | 8194 |  |
| `sv_rollangle` | 0 |  |  | 8194 |  |
| `sv_friction` | 4 |  |  | 8194 |  |
| `sv_bounce` | 0 |  |  | 8194 |  |
| `sv_maxvelocity` | 34000 |  |  | 8194 |  |
| `sv_backspeed` | 0.6 |  |  | 8194 |  |
| `sv_waterdist` | 12 |  |  | 8194 |  |
| `r_VehicleViewDampen` | 1 |  |  | 24576 |  |
| `r_JeepViewDampenFreq` | 7.0 |  |  | 24576 |  |
| `r_JeepViewDampenDamp` | 1.0 |  |  | 24576 |  |
| `r_AirboatViewDampenFreq` | 7.0 |  |  | 24576 |  |
| `r_AirboatViewDampenDamp` | 1.0 |  |  | 24576 |  |
| `r_AirboatViewZHeight` | 0.0 |  |  | 24576 |  |
| `sv_pushaway_accel` | 400 |  |  | 8194 |  |
| `sv_pushaway_dist` | 15 |  |  | 8194 |  |
| `sv_pushaway_min_player_speed` | 75 |  |  | 8194 |  |
| `sv_pushaway_clientside` | 2 |  |  | 8194 |  |
| `sv_pushaway_debug` | 0 |  |  | 8194 |  |
| `sv_pushaway_player_accel` | 3000 |  |  | 24578 |  |
| `sv_pushaway_player_dist` | 5 |  |  | 24578 |  |
| `cl_decal_backoff` | 4 |  |  | 2 |  |
| `cl_decal_alwayswhite` | 1 |  |  | 2 |  |
| `mtx_use_entity` | 0 |  |  | 8194 |  |
| `stationary_fly_ground_detect` | 1 |  |  | 8194 |  |
| `push_ignore_animation_entity_blockers` | 1 |  |  | 8194 |  |
| `push_debug` | 0 |  |  | 8194 |  |
| `push_debug_dont_kill` | 1 |  |  | 8194 |  |
| `push_debug_ent` | -1 |  |  | 8194 |  |
| `push_debug_visualize_collision` | 0 |  |  | 8194 |  |
| `push_ragdolls` | 1 |  |  | 8194 |  |
| `push_exit_traversal_if_goal_position_blocked` | 1 |  |  | 8194 |  |
| `push_search_along_traversal_during_crush_resolution` | 1 |  |  | 8194 |  |
| `client_side_mimic_debug` | 0 |  |  | 2 |  |
| `waypoint_deferred_update` | 0 |  |  | 2 |  |
| `player_input_detection_enabled` | 0 |  |  | 532480 |  |
| `player_input_detection_capture_controller_info` | 1 |  |  | 532480 |  |
| `sv_pushaway_clientside_size` | 1000 |  |  | 8194 |  |
| `props_break_max_pieces_perframe` | 20 |  |  | 8194 |  |
| `props_break_max_pieces` | -1 |  |  | 8194 |  |
| `props_break_burst_rotation` | 100 |  |  | 8194 |  |
| `cl_burninggibs` | 0 |  |  | 2 |  |
| `arsenal_debug` | 0 |  |  | 8194 |  |
| `enable_uninitialized_netvar_crashes` | 0 |  |  | 2 |  |
| `scriptNetVar_categoryAsserts` | 1 |  |  | 2 |  |
| `script_mover_traversal_mover_support` | 1 |  |  | 8194 |  |
| `anim_transitionsequences` | 1 |  |  | 8194 |  |
| `no_interp_bones_skip_transition_blend` | 1 |  |  | 8194 |  |
| `sequence_transitioner_enable` | 1 |  |  | 8194 |  |
| `anim_print_transition_overflow` | 0 |  |  | 8194 |  |
| `status_effect_warning_level` | 1 |  |  | 8194 |  |
| `huntMode_fovLerpTimeRatio` | 0.025 |  |  | 2 |  |
| `huntMode_useFovEaseOutOverDuration` | 0 |  |  | 2 |  |
| `max_explosive_damage_velocity` | 200 |  |  | 8194 |  |
| `min_explosive_damage_mass` | 20 |  |  | 8194 |  |
| `max_explosive_damage_mass` | 100 |  |  | 8194 |  |
| `net_showusercmd` | 0 |  |  | 2 |  |
| `bullet_trace_test_enable` | 0 |  |  | 8194 |  |
| `bullet_trace_test_debug` | 0 |  |  | 8194 |  |
| `cl_debug_deferred_trace` | 0 |  |  | 2 |  |
| `cl_debug_deferred_trace_overlay` | 0 |  |  | 2 |  |
| `cl_deferred_trace_normal_priority` | 1 |  |  | 2 |  |
| `r_visualizetraces` | 0 |  |  | 16384 |  |
| `r_visualizetraceshulls` | 0 |  |  | 16384 |  |
| `r_visualizetraces_duration` | 0.5 |  |  | 2 |  |
| `solid_obb_pass_standard_filter` | 1 |  |  | 8194 |  |
| `lobby_cullNetEntities` | 1 |  |  | 2 |  |
| `enable_script_string_cache` | 1 |  |  | 2 |  |
| `hover_vehicle_reset_camera_while_embarking` | 0 |  |  | 532480 |  |
| `hover_vehicle_boost_direction_style` | 2 |  |  | 532480 |  |
| `hover_vehicle_boost_direction_style_freelook` | 0 |  |  | 532480 |  |
| `hover_vehicle_full_recharge_on_zero_boost` | 1 |  |  | 532480 |  |
| `hover_vehicle_boost_max_vert_speed` | 600.0 |  |  | 532480 |  |
| `hover_vehicle_boost_speed_decay_with_pitch` | 1 |  |  | 532480 |  |
| `hover_vehicle_boost_vert_jump_pad_delay` | 5.0 |  |  | 532480 |  |
| `hover_vehicle_air_brake_style` | 0 |  |  | 532480 |  |
| `hover_vehicle_boost_style` | 0 |  |  | 532480 |  |
| `hover_vehicle_air_jump` | 0 |  |  | 532480 |  |
| `hover_vehicle_jump_on_hold` | 0 |  |  | 532480 |  |
| `hover_vehicle_jump_effect_min_time` | 0.5 |  |  | 532480 |  |
| `hover_vehicle_glide_type` | 3 |  |  | 532480 |  |
| `hover_vehicle_glide_debug` | 0 |  |  | 532480 |  |
| `hover_vehicle_glide_debounce` | 0.5 |  |  | 532480 |  |
| `hover_vehicle_glide_thrust_speed` | 8.0 |  |  | 532480 |  |
| `hover_vehicle_glide_descent_speed` | 120.0 |  |  | 532480 |  |
| `hover_vehicle_glide_height_check_dist` | 1000.0 |  |  | 532480 |  |
| `hover_vehicle_glide_post_jump_delay` | 0.5 |  |  | 532480 |  |
| `hover_vehicle_glide_max_duration` | 5.0 |  |  | 532480 |  |
| `hover_vehicle_glide_max_total_air_time` | 15.0 |  |  | 532480 |  |
| `hover_vehicle_glide_min_height` | -1.0 |  |  | 532480 |  |
| `hover_vehicle_glide_single_press` | 0 |  |  | 532480 |  |
| `hover_vehicle_glide_when_ascending` | 1 |  |  | 532480 |  |
| `hover_vehicle_glide_check_max_air_time` | 1 |  |  | 532480 |  |
| `hover_vehicle_glide_max_thrust` | 0.9 |  |  | 532480 |  |
| `hover_vehicle_glide_min_thrust` | 0.4 |  |  | 532480 |  |
| `hover_vehicle_glide_to_min_thrust_duration` | 2.5 |  |  | 532480 |  |
| `hover_vehicle_glide_tightness_up` | 0.1 |  |  | 532480 |  |
| `hover_vehicle_glide_tightness_down` | 0.25 |  |  | 532480 |  |
| `hover_vehicle_glide_air_accel` | 250.0 |  |  | 532480 |  |
| `hover_vehicle_banking_effects` | 1 |  |  | 532480 |  |
| `hover_vehicle_ground_effects` | 1 |  |  | 532480 |  |
| `hover_vehicle_hover_height` | 38.0 |  |  | 532480 |  |
| `hover_vehicle_hover_height_parked` | 10.0 |  |  | 532480 |  |
| `hover_vehicle_collision_min_speed_threshold_vert` | 300.0 |  |  | 532480 |  |
| `hover_vehicle_health_start_on` | 1 |  |  | 532480 |  |
| `hover_vehicle_boost_on_hold` | 1 |  |  | 532480 |  |
| `hover_vehicle_eject_enabled` | 0 |  |  | 532480 |  |
| `hover_vehicle_yaw_spring_enabled` | 0 |  |  | 532480 |  |
| `hover_vehicle_collision_player_damage` | 0.0 |  |  | 532480 |  |
| `hover_vehicle_collision_damage_debounce` | 1.0 |  |  | 532480 |  |
| `hover_vehicle_collision_force` | 3000.0 |  |  | 532480 |  |
| `hover_vehicle_collision_player_damage_boost_only` | 0 |  |  | 532480 |  |
| `hover_vehicle_player_pushaway_speed_based_damage` | 0 |  |  | 532480 |  |
| `hover_vehicle_player_pushaway_speed_min` | 300.0 |  |  | 532480 |  |
| `hover_vehicle_player_pushaway_speed_max` | 1400.0 |  |  | 532480 |  |
| `hover_vehicle_player_pushaway_damage_min` | 5.0 |  |  | 532480 |  |
| `hover_vehicle_player_pushaway_damage_max` | 50.0 |  |  | 532480 |  |
| `hover_vehicle_yaw_nospring_smoothtime` | 0.3 |  |  | 532480 |  |
| `hover_vehicle_yaw_nospring_smoothtime_boosting` | 0.7 |  |  | 532480 |  |
| `hover_vehicle_gravity_lift_eject` | 1 |  |  | 532480 |  |
| `hover_vehicle_boost_collision_tolerance` | 55.0 |  |  | 532480 |  |
| `hover_vehicle_boost_collision_delay` | 1.0 |  |  | 532480 |  |
| `slide_viewTiltPlayerSpeed` | 400 |  |  | 2 |  |
| `slide_viewTiltSide` | 15 |  |  | 2 |  |
| `slide_viewTiltIncreaseSpeed` | 5 |  |  | 2 |  |
| `slide_viewTiltDecreaseSpeed` | 2.5 |  |  | 2 |  |
| `weapon_pickup_allow_dupes` | 1 |  |  | 8194 |  |
| `weapon_auto_swap_ordnance_no_ammo` | 0 |  |  | 8194 |  |
| `weapon_check_custom_client_cmd` | 1 |  |  | 8194 |  |
| `impulse_low_decel_duration_scalar` | 0.003 |  |  | 8194 |  |
| `sprint_powerdrain` | 0 |  |  | 8194 |  |
| `view_offset_entity_enable` | 1 |  |  | 24576 |  |
| `anim_view_entity_third_person_camera_use_move_parent` | 0 |  |  | 8194 |  |
| `melee_queue_attack_anim_event` | 1 |  |  | 8194 |  |
| `twitch_debug` | 0 |  |  | 8194 |  |
| `sv_infinite_ammo` | 0 |  |  | 8194 |  |
| `force_stance_v2` | 1 |  |  | 8194 |  |
| `modelswap_allow_anim_continuation` | 1 |  |  | 8194 |  |
| `update_player_proxy_visibility` | 1 |  |  | 8194 |  |
| `player_proxy_visibility_update_max_distance` | 13000.0 |  |  | 8194 |  |
| `player_proxy_visibility_radius` | 20.0 |  |  | 8194 |  |
| `player_proxy_visibility_fade_speed` | 2.0 |  |  | 8194 |  |
| `fast_path_updates_player_proxy_vis` | 1 |  |  | 8194 |  |
| `cl_physicsshadowupdate_render` | 0 |  |  | 2 |  |
| `hover_vehicle_disembark_eye_angles_are_world_angles` | 1 |  |  | 532480 |  |
| `hoverVehicleViewRollMultiplier` | 0.0 |  |  | 532480 |  |
| `viewDrift` | 1 |  |  | 8194 |  |
| `viewDrift_pitch_shifter_amp` | 0.6 |  |  | 8194 |  |
| `viewDrift_pitch_shifter_freq` | 2.0 |  |  | 8194 |  |
| `viewDrift_pitch_shifter_phase` | 1.6 |  |  | 8194 |  |
| `viewDrift_pitch_scaler_base` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_scaler_amp` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_scaler_freq` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_scaler_phase` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_base1_amp` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_base1_freq` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_base1_phase` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_base2_amp` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_base2_freq` | 0 |  |  | 8194 |  |
| `viewDrift_pitch_base2_phase` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_shifter_amp` | 0.7 |  |  | 8194 |  |
| `viewDrift_yaw_shifter_freq` | 1.0 |  |  | 8194 |  |
| `viewDrift_yaw_shifter_phase` | -0.6 |  |  | 8194 |  |
| `viewDrift_yaw_scaler_base` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_scaler_amp` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_scaler_freq` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_scaler_phase` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_base1_amp` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_base1_freq` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_base1_phase` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_base2_amp` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_base2_freq` | 0 |  |  | 8194 |  |
| `viewDrift_yaw_base2_phase` | 0 |  |  | 8194 |  |
| `cockpitDrift_speedPitch` | 0.0 |  |  | 2 |  |
| `cockpitDrift_speedYaw` | 0.0 |  |  | 2 |  |
| `cockpitDrift_scalePitch` | 0.0 |  |  | 2 |  |
| `cockpitDrift_scaleYaw` | 0.0 |  |  | 2 |  |
| `noReloadAfterUse` | 1 |  |  | 8194 |  |
| `laserSightColorCustomized` | 0 |  |  | 16777728 |  |
| `laserSightColor` | 0000 |  |  | 16777728 |  |
| `allow_extended_range_use_ents` | 1 |  |  | 2 |  |
| `smoothstairs_lunge` | 0 |  |  | 8194 |  |
| `mirror_main_scene` | 0 |  |  | 8194 |  |
| `titan_sprint_sound` | titan_eject_servos_3p |  |  | 2 |  |
| `player_setting_stickysprintforward` | 0 |  |  | 1090519552 |  |
| `player_setting_holdtosprint` | 0 |  |  | 1090519552 |  |
| `viewDrift_ads_delay_debounce_time` | 0.5 |  |  | 8194 |  |
| `player_ADS_buffer_time_seconds` | 1 |  |  | 8194 |  |
| `wall_climb_pose_paramteter_hands_enabled` | 1 |  |  | 8194 |  |
| `portal_use_player_avoidance` | 0 |  |  | 8194 |  |
| `offhand_cancelled_by_melee_v2` | 1 |  |  | 8194 |  |
| `weapon_meleeButtonPressProtection` | 1 |  |  | 8194 |  |
| `melee_lunge_no_melee_custom_range_fallback` | 1 |  |  | 8194 |  |
| `melee_lunge_no_melee_custom_range_fallback_value` | 0.0 |  |  | 8194 |  |
| `trident_melee_offset_fix` | 1 |  |  | 532480 |  |
| `weapons_onehanded_traverse` | 1 |  |  | 8194 |  |
| `gamepad_comboInputBufferTime` | 0.25 | 0.0500000007450581 | 1 | 16777728 |  |
| `miles_client_enable_radius_culling` | 1 |  |  | 2 | bool |
| `miles_radius_cull_fudge_factor_speed` | 2.0 |  |  | 2 | float |
| `pvs_addWorkItemsThreshold_leaves` | 5000 |  |  | 2 |  |
| `pvs_addWorkItemsThreshold_edges` | 50 |  |  | 2 |  |
| `pvs_addWorkItemsAccum` | 100 |  |  | 2 |  |
| `pvs_cullBoxes` | 1 |  |  | 2 |  |
| `pvs_frustumCullOnly` | 0 |  |  | 2 |  |
| `pvs_debug` | 0 |  |  | 2 |  |
| `gravity_grenade_decel` | 20000 |  |  | 8194 |  |
| `gravity_grenade_projectile_min_speed` | 600 |  |  | 8194 |  |
| `bug_reproNum` | 0 |  |  | 8194 |  |
| `fast_intro` | 0 |  |  | 8194 |  |
| `seasonquest_force_treasurepacks_count` | -1 |  |  | 8194 |  |
| `seasonquest_force_missionscleared_count` | -1 |  |  | 8194 |  |
| `script_retry_after_compile_errors` | 0 |  |  | 2 |  |
| `script_compile_all_levels` | 0 |  |  | 2 |  |
| `ranked_current_period_guidstring` | SAID00008909091 |  |  | 8194 |  |
| `ranked_current_period_start_score` | 1 |  |  | 8194 |  |
| `script_ranked_debug` | 0 |  |  | 8194 |  |
| `ranked_disable_placement_matches` | 1 |  |  | 8194 |  |
| `ranked_disable_full_bonus_system` |  |  |  | 8194 |  |
| `ranked_enable_old_kill_bonus` |  |  |  | 8194 |  |
| `ranked_disable_point_gain` |  |  |  | 8194 |  |
| `ranked_disable_promo_trials` | 1 |  |  | 8194 |  |
| `ranked_enable_2pt0_cross_split_reward` | 1 |  |  | 8194 |  |
| `ranked_enable_road_to_ranked` | 0 |  |  | 8194 |  |
| `ranked_champion_trails_enabled` | 1 |  |  | 8194 |  |
| `ranked_enable_non_ranked_score_position` | 1 |  |  | 8194 |  |
| `ranked_reward_has_min_match_requirement` | 1 |  |  | 8194 |  |
| `valk_skyward_launch_stuck_fix` | 1 |  |  | 8194 |  |
| `ScriptSaveAllowed` | 1 |  |  | 8194 |  |
| `ScriptDisallowedToUsePersistenceOnSP` | 0 |  |  | 8194 |  |
| `persistence_run_pdef_autogen_on_connect` | 0 |  |  | 8194 |  |
| `pve_debug` |  |  |  | 8194 |  |
| `ftue_flow_enabled` | 1 |  |  | 8194 |  |
| `ftue_enable_experimentation` | 0 |  |  | 8194 |  |
| `ftue_exp_killswitch` | 0 |  |  | 8194 |  |
| `ftue_npp_assignment_enabled` | 1 |  |  | 8210 |  |
| `rpp_assignment_enabled` | 1 |  |  | 8210 |  |
| `rpp_match_making_enabled` | 1 |  |  | 8194 |  |
| `new_player_match_making_enabled` | 1 |  |  | 8194 |  |
| `ranked_access_level_exp_disabled` | 0 |  |  | 8194 |  |
| `orientation_matches_disabled` | 0 |  |  | 8194 |  |
| `skip_training` | 0 |  |  | 8194 |  |
| `skip_lobby_tutorial` | 0 |  |  | 2 |  |
| `progression_tray_enabled` | 1 |  |  | 8210 |  |
| `script_assert_on_dst_offset_error` | 1 |  |  | 8194 |  |
| `show_champion_screen` | 1 |  |  | 8194 |  |
| `lobby_battlepass_milestone_enabled` | 1 |  |  | 8194 |  |
| `battlepass_unlock_all_weeklies` | 0 |  |  | 8194 |  |
| `account_progression_version` | 3 |  |  | 8194 |  |
| `challenges_on_demand_stats_update_frequency_seconds` | 15 |  |  | 8194 |  |
| `weapon_mastery_trials_version` | 2 |  |  | 8194 |  |
| `ignore_script_errors` | 0 |  |  | 2 |  |
| `spinner_debug_info` | 0 |  |  | 524288 |  |
| `healthbar_particles_enabled` | 1 |  |  | 8194 |  |
| `script_tracehull_square_check` | 0 |  |  | 8194 |  |
| `breach_trace_use_object_placement_special` | 1 |  |  | 8194 |  |
| `script_parallel_trace_LOS_multiple` | 1 |  |  | 8194 |  |
| `visible_ent_cone_debug_duration_client` | 0 |  |  | 2 |  |
| `devStats` | 0 |  |  | 8194 |  |
| `cl_safearea` | 0 |  |  | 16777216 |  |
| `sound_musicReduced` | 0 |  |  | 16777216 |  |
| `cl_deathhints_enabled` | 1 |  |  | 16777216 |  |
| `damage_indicator_style_pilot` | 2 |  |  | 16777216 |  |
| `mantle_boost_ui_setting` | 3 |  |  | 16777728 |  |
| `everything_unlocked` | 0 |  |  | 8194 |  |
| `equip_all_emotes` | 0 |  |  | 8194 |  |
| `pin_telemetry_debug_script` | 0 |  |  | 2 |  |
| `putEntityInSafeSpot_maskExcludesMonster` | 0 |  |  | 8194 |  |
| `sh_odsl_enabled_test_name` |  |  |  | 2 |  |
| `sh_odsl_test_time_sec` | 60 |  |  | 2 |  |
| `dump_varsights_calculations` | 0 |  |  | 2 |  |
| `variable_sights_gravity_scale_override` | 1.0 |  |  | 2 |  |
| `party_color_enabled` | 0 |  |  | 16777216 |  |
| `weaponModDebug` | 0 |  |  | 8194 |  |
| `hud_autoreloadscript` | 0 |  |  | 2 |  |
| `phys_erp` | 0.05 |  |  | 8194 |  |
| `phys_cfm` | 0.0001 |  |  | 8194 |  |
| `phys_cfm_anglejointstop` | 0.0001 |  |  | 8194 |  |
| `phys_erp_anglejointstop` | 0.05 |  |  | 8194 |  |
| `phys_drawGeoms` | 0 |  |  | 8194 |  |
| `phys_drawContacts` | 0 |  |  | 8194 |  |
| `phys_drawContactsDuration` | 0.016666 |  |  | 8194 |  |
| `physics_collideWithMovingGeo` | 1 |  |  | 8194 |  |
| `physics_tunnelChecks` | 1 |  |  | 8194 |  |
| `physics_async_cl` | 1 |  |  | 2 |  |
| `r_jobify_update_dummies` | 1 |  |  | 2 |  |
| `phys_threadGoWide` | 1 |  |  | 2 |  |
| `phys_bounce` | 0.2 |  |  | 8194 |  |
| `physics_tunnelChecksForceAlways` | 0 |  |  | 8194 |  |
| `phys_drawTunnelChecks` | 0 |  |  | 8194 |  |
| `physics_autoSleepSpeedThreshold` | 20 |  |  | 8194 |  |
| `physics_autoSleepAngularThreshold` | 120 |  |  | 8194 |  |
| `physics_autoSleepGroundHysteresis` | 0 |  |  | 8194 |  |
| `physics_autoSleepDebug` | 0 |  |  | 8194 |  |
| `phys_enableObjectPairCollidePrototype` | 0 |  |  | 2 |  |
| `phys_frictionDefault` | 0.82 |  |  | 8194 |  |
| `stream_cache_mdl_freeze_threshlold` | 16 |  |  | 2 |  |
| `stream_cache_preload_from_rpak` | 1 |  |  | 2 | enum never static_models |
| `stream_cache_high_priority_static_models` | 1 |  |  | 2 | bool |
| `stream_cache_high_priority_animations` | 1 |  |  | 2 | bool |
| `stream_cache_multithreaded` | 1 |  |  | 2 | bool |
| `stream_cache_align_memory_estimates` | 1 |  |  | 1073741824 |  |
| `r_check_models_for_decal_correctness_on_load` | 0 |  |  | 2 |  |
| `stream_cache_speculative_drop_mdl` | 0.9 |  |  | 2 | float 0 1 |
| `stream_cache_speculative_drop_animseq` | 0.8 |  |  | 2 | float 0 1 |
| `stream_cache_read_buffer_cap` | 32 |  |  | 2 | int |
| `stream_cache_read_count_cap` | 24 |  |  | 2 | int |
| `stream_cache_capacity_mdl` | 300 |  |  | 2 | int |
| `stream_cache_capacity_animseq` | 20 |  |  | 2 | int |
| `stream_cache_capacity_while_loading` | -1 |  |  | 2 | int |
| `stream_handle_allocation_max_stall_msec` | 5000 |  |  | 2 |  |
| `particle_script_log` | -1 |  |  | 8194 |  |
| `particle_script_dump` | -1 |  |  | 8194 |  |
| `particle_script_list` |  |  |  | 8194 |  |
| `fx_deferWorldTraceConstraint` | 1 |  |  | 2 |  |
| `r_particle_lighting_force` | 0 |  |  | 2 |  |
| `fx_sound_oneshot_max_radius` | 15000 |  |  | 2 |  |
| `fx_allow_force_mvecs_to_zero` | 1 |  |  | 524288 |  |
| `particle_remap_vol2cp_debug` | 0 |  |  | 2 |  |
| `particle_position_lock_query_previous_vals` | 1 |  |  | 2 |  |
| `particle_position_lock_query_reset_origin` | 1 |  |  | 2 |  |
| `particle_lighting_viewmodel_enable` | 0 |  |  | 2 |  |
| `rope_visibility_fx_enable` | 1 |  |  | 2 |  |
| `particle_alpha_trim` | 1 |  |  | 2 |  |
| `ribbon_visibility_fx_enable` | 1 |  |  | 2 |  |
| `particle_allow_per_pixel_lights` | 1 |  |  | 2 |  |
| `particle_enable_batching` | 1 |  |  | 2 |  |
| `particle_enable_bindless` | 1 |  | 1 | 1073741824 |  |
| `r_particle_batching_size_razor` | 1.2 |  |  | 2 |  |
| `fx_screenspacepass` | 1 |  |  | 8194 |  |
| `cl_particle_limiter_hide_killable` | 0 |  |  | 8194 |  |
| `particle_alwayswakeonstop` | 1 |  |  | 8194 |  |
| `particle_scrub_time` | -1 |  |  | 2 |  |
| `particle_scrub_debug_effect` | 0 |  |  | 2 |  |
| `particle_render_error_material_sprites` | 1 |  |  | 2 |  |
| `particle_scrub_is_using_time_scrub` | 0 |  |  | 8194 |  |
| `particles_cull_dlights` | 1 |  |  | 8194 |  |
| `particles_max_passes` | 10 |  |  | 8194 |  |
| `particle_scrub_quality` | 6 |  |  | 2 |  |
| `particles_spawncull` | 1 |  |  | 8194 |  |
| `particles_spawncull_report` | 0 |  |  | 8194 |  |
| `async_read_helper_uncompressed_job_fix` | 1 |  |  | 2 |  |
| `enable_io_error_reporting_to_backtrace` | 0 |  |  | 2 |  |
| `r_include_idle_in_gpu_times` | 0 |  |  | 524288 |  |
| `r_always_track_idle_time` | 1 |  |  | 524288 |  |
| `r_gpu_calibration_frequency` | 1000 |  |  | 524288 |  |
| `it_use_periodic_timer` | 0 |  |  | 2 |  |
| `it_use_high_resolution_wakeups` | 0 |  |  | 2 |  |
| `it_periodic_wakeup_ns` | 1000000 |  |  | 2 |  |
| `cl_use_raw_input_buffer` | 1 |  |  | 2 |  |
| `odl_send_pin_events` | 1 |  |  | 18 |  |
| `r_do_not_allow_more_odl_loads` | 0 |  |  | 2 |  |
| `odl_artificial_load_time_ms` | 0 |  |  | 2 |  |
| `pak_load_use_job_continuations` | 0 |  |  | 2 |  |
| `pak_hash_use_virtual_span` | 0 |  |  | 524288 |  |
| `pak_hash_virtual_span_mark_readonly` | 0 |  |  | 524288 |  |
| `pak_hash_check_blake_hasher` | 0 |  |  | 524288 |  |
| `paks_precache_lower_priority` | 0 |  |  | 2 |  |
| `paks_use_old_precache_insert_algo` | 0 |  |  | 2 |  |
| `paks_allow_async_inserts_on_allowed_states` | 1 |  |  | 2 |  |
| `pak_suggest_user_repair` | 1 |  |  | 2 |  |
| `profile_overlay` | 0 |  |  | 2 |  |
| `cl_windows_virtual_keyboard_enabled` | 1 |  |  | 2 |  |
| `cl_use_virtual_keyboard_on_desktop_when_controller` | 1 |  |  | 2 |  |
| `cl_windows_virtual_keyboard_kind` | 7 |  |  | 2 |  |
| `cl_windows_virtual_keyboard_closedelay` | 0.2 |  |  | 2 |  |
| `cl_windows_virtual_keyboard_dualshock` | 0 |  |  | 2 |  |
| `rtk_enableStatsScreen` | 1 |  |  | 524288 |  |
| `rtk_enableLaserScreen` | 0 |  |  | 524288 |  |
| `rtk_enableRTL` | 1 |  |  | 2 |  |
| `rtk_alwaysreparse` | 0 |  |  | 2 |  |
| `rtk_cache_max_memory` | 8 |  |  | 8194 |  |
| `rtk_cache_policy` | 0 |  |  | 8194 |  |
| `rtk_useconstants` | 1 |  |  | 2 |  |
| `rtk_parser_enable_extra_checks` | 0 |  |  | 2 |  |
| `rtk_handle_clean_rate` | 0.15 | 0 | 1 | 524288 |  |
| `rtk_verboseLogging` | 0 |  |  | 2 |  |
| `rtk_enableErrorPopup` | 0 |  |  | 2 |  |
| `rtk_parallelClone` | 0 |  |  | 8194 |  |
| `rtk_styleConstantsDefault` | constants/default |  |  | 2 |  |
| `rtk_vgui_use_defered_creation_order` | 1 |  |  | 2 |  |
| `rtk_dpadnavigation_debug` | 0 |  |  | 2 |  |
| `imgui_buildmode` | 0 |  |  | 2 | bool |
| `vgui_resize_on_resolution_change` | 0 |  |  | 2 |  |
| `ui_cache_resource_data` | 1 |  |  | 524288 |  |
| `panel_test_title_safe` | 0 |  |  | 16384 |  |
| `cursorWide` | 2 |  |  | 2 |  |
| `rui_overrideVguiTextRendering` | 1 |  |  | 2 |  |
| `scheme_manager_font_debug` | 0 |  |  | 2 |  |
| `vgui_EnableFixedAspectScaling` | 1 |  |  | 2 |  |
| `panel_showVisChanges` | 0 |  |  | 2 |  |
| `vgui_show_glyph_miss` | 0 |  |  | 2 |  |
| `hudwarp_override` | 0 |  |  | 16384 |  |
| `hudwarp_xWarp` | 45.0 |  |  | 16384 |  |
| `hudwarp_xScale` | 1.2 |  |  | 16384 |  |
| `hudwarp_yWarp` | 30.0 |  |  | 16384 |  |
| `hudwarp_yScale` | 1.1 |  |  | 16384 |  |
| `hudwarp_viewDist` | 1.0 |  |  | 16384 |  |
| `hudwarp_chopsize` | 60.0 |  |  | 16384 |  |
| `rui_defaultFontFace` | DefaultRegularFont |  |  | 2 |  |
| `rui_defaultDebugFontFace` | ArameMono |  |  | 2 |  |
| `rui_defaultFontHeight` | 28 |  |  | 2 |  |
| `vgui_noquads` | 0 |  |  | 16384 |  |
| `vgui_notext` | 0 |  |  | 16384 |  |
| `script_threads_wait_check_differential_against_zero` | 0 |  |  | 8194 |  |
| `script_debugger_host` | localhost |  |  | 8194 |  |
| `script_infinite_loop_ms` | 0 |  |  | 8194 |  |
| `script_dump_simple` | 1 |  |  | 8194 |  |
| `script_debugger_port_server` | 15100 |  |  | 2 |  |
| `script_debugger_port_client` | 15101 |  |  | 2 |  |
| `script_debugger_port_ui` | 15102 |  |  | 2 |  |
| `fatal_script_errors` | 1 |  |  | 8194 |  |
| `fatal_script_errors_client` | -1 |  |  | 2 |  |
| `fatal_script_errors_server` | -1 |  |  | 2 |  |
| `fatal_script_errors_dump_n_struct_members` | 3 |  |  | 8194 |  |
| `fatal_script_error_prompt` |  |  |  | 8194 |  |
| `script_compile_debug_dump_rprof` | 0 |  |  | 8194 |  |
| `script_compile_debug_track_timing` | 1 |  |  | 8194 |  |
| `script_compile_debug_verbose_logging` | 0 |  |  | 8194 |  |
| `script_disallow_newslot_on_globals` | 0 |  |  | 8194 |  |
| `script_eat_NOOPs` | 1 |  |  | 8194 |  |
| `script_div_0_script_error` | 1 |  |  | 2 |  |
| `logTimePrefixFloatTime` | 0 |  |  | 2 |  |
