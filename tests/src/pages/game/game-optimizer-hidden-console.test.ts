import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const native = readFileSync(
  new URL('../../../../src-tauri/src/game_optimizer.rs', import.meta.url),
  'utf8',
);

describe('game optimizer scan never flashes a console window', () => {
  it('hides every child process (powershell, powercfg, ping) it spawns', () => {
    const spawns = [...native.matchAll(/Command::new\([^)]*\)([\s\S]*?)\.(?:output|spawn|status)\(\)/g)];
    expect(spawns.length).toBeGreaterThanOrEqual(7);
    for (const [call, chain] of spawns) {
      expect(chain, `${call.split('\n')[0]} must hide its console`).toContain('.with_hidden_window()');
    }
  });
});
