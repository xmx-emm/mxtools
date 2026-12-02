import {describe, expect, it} from 'vitest';
import ApexGameSettings from '@/data/apex_game_settings.ts';

describe('apex game setting parent groups', () => {
  it('points every child at an earlier toggle in the same section', () => {
    ApexGameSettings.forEach((field, index) => {
      if (!field.parent) return;
      const parentIndex = ApexGameSettings.findIndex(item => item.id === field.parent);
      const parent = ApexGameSettings[parentIndex];
      expect(parent, field.id).toBeDefined();
      expect(parent.control, field.id).toBe('toggle');
      expect(parent.section, field.id).toBe(field.section);
      expect(parentIndex, field.id).toBeLessThan(index);
    });
  });

  it('nests the advanced look controls under their game menu toggles', () => {
    const parentOf = (id: string) => ApexGameSettings.find(field => field.id === id)?.parent;
    expect(parentOf('alcDeadzone')).toBe('alcEnabled');
    expect(parentOf('alcPerOpticEnabled')).toBe('alcEnabled');
    expect(parentOf('alcScope0')).toBe('alcPerOpticEnabled');
    expect(parentOf('alcMeleeTargetCompensation')).toBe('alcTargetCompensation');
    expect(parentOf('controllerAdsScope0')).toBe('perScopeControllerAds');
    expect(parentOf('mouseScope0')).toBe('perScopeMouse');
  });
});
