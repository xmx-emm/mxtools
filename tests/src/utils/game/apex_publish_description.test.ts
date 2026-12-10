import {describe, expect, it} from 'vitest';
import {cleanPublishMultiline} from '@/utils/game/apex_publish_payload.ts';

describe('cleanPublishMultiline', () => {
  it('keeps markdown line breaks and tabs while stripping other control characters', () => {
    expect(cleanPublishMultiline('  # T\r\n- a\u0000b\n\t- c  ', 400)).toBe('# T\n- a b\n\t- c');
  });

  it('trims trailing spaces per line and collapses blank-line runs', () => {
    expect(cleanPublishMultiline('a   \n\n\n\nb', 400)).toBe('a\n\nb');
  });

  it('caps by code points', () => {
    expect(cleanPublishMultiline('😀'.repeat(5), 3)).toBe('😀😀😀');
  });
});
