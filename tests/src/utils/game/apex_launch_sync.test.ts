import {describe, expect, it} from 'vitest';
import {mergeApexLaunchSyncItems, splitApexLaunchSyncItems} from '@/utils/game/apex_launch_sync.ts';

const source = '+cl_fovScale "1.7" +net_netGraph2 1 -width 2560 -height 2048 -fullscreen -novid -dev';

describe('apex launch sync items', () => {
  it('splits a launch string into one item per option', () => {
    const items = splitApexLaunchSyncItems(source);
    expect(items.map(item => item.text)).toEqual([
      '+cl_fovScale "1.7"', '+net_netGraph2 1', '-width 2560', '-height 2048', '-fullscreen', '-novid', '-dev',
    ]);
    expect(splitApexLaunchSyncItems('   ')).toEqual([]);
  });

  it('keeps a quoted value that starts with a dash inside its option', () => {
    const items = splitApexLaunchSyncItems('+exec "-weird.cfg" -novid');
    expect(items.map(item => item.text)).toEqual(['+exec "-weird.cfg"', '-novid']);
  });

  it('replaces matching target options, appends missing ones and keeps the rest', () => {
    const selected = splitApexLaunchSyncItems(source).filter(item => ['+cl_fovScale', '-dev'].includes(item.name));
    expect(mergeApexLaunchSyncItems('-novid +cl_fovScale 1.2 -high', selected))
      .toBe('-novid +cl_fovScale "1.7" -high -dev');
    expect(mergeApexLaunchSyncItems('', selected)).toBe('+cl_fovScale "1.7" -dev');
  });

  it('treats window mode flags as one exclusive option', () => {
    const selected = splitApexLaunchSyncItems('-fullscreen');
    expect(mergeApexLaunchSyncItems('-window -noborder -novid', selected)).toBe('-fullscreen -novid');
  });

  it('matches option names case-insensitively', () => {
    const selected = splitApexLaunchSyncItems('+FPS_MAX 279');
    expect(mergeApexLaunchSyncItems('+fps_max 144 -novid', selected)).toBe('+FPS_MAX 279 -novid');
  });
});
