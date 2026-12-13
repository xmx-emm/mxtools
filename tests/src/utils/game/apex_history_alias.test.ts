import {describe, expect, it} from 'vitest';
import {
  APEX_HISTORY_ALIAS_MAX,
  isApexHistoryAliasValid,
  normalizeApexHistoryAlias,
} from '@/utils/game/apex_history.ts';

describe('Apex history alias rules', () => {
  it('collapses whitespace and treats blank names as cleared', () => {
    expect(normalizeApexHistoryAlias('  排位   配置 ')).toBe('排位 配置');
    expect(normalizeApexHistoryAlias('   ')).toBeNull();
    expect(normalizeApexHistoryAlias(null)).toBeNull();
  });

  it('limits names by characters, not UTF-16 units', () => {
    expect(isApexHistoryAliasValid('名'.repeat(APEX_HISTORY_ALIAS_MAX))).toBe(true);
    expect(isApexHistoryAliasValid('名'.repeat(APEX_HISTORY_ALIAS_MAX + 1))).toBe(false);
    expect(isApexHistoryAliasValid('😀'.repeat(APEX_HISTORY_ALIAS_MAX))).toBe(true);
    expect(isApexHistoryAliasValid(null)).toBe(true);
  });
});
