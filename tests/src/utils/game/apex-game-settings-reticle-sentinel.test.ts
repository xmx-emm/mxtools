import {describe, expect, it} from 'vitest';
import {isValidApexGameSettingValue} from '@/utils/game/apex_game_settings.ts';
import ApexGameSettings from '@/data/apex_game_settings.ts';

const valid = (value: string) => isValidApexGameSettingValue(
  ApexGameSettings, 'profile', 'reticle_color', value,
);

describe('Apex reticle colour default sentinel', () => {
  it('accepts both the spaced and the hyphenated spelling written by the game', () => {
    expect(valid('2147483648 2147483648 2147483648')).toBe(true);
    expect(valid('2147483648-2147483648-2147483648')).toBe(true);
  });

  it('still rejects malformed colours', () => {
    expect(valid('2147483648-1-1')).toBe(false);
    expect(valid('300 0 0')).toBe(false);
    expect(valid('255 128 0')).toBe(true);
  });
});
