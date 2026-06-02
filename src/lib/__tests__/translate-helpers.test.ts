import { describe, expect, it } from 'vitest';

import { buildTranslationPrompt, chunkText } from '@/lib/translate-helpers';

describe('chunkText', () => {
  it('splits text into fixed-size chunks', () => {
    const chunks = chunkText('abcdefghijkl', 5);
    expect(chunks).toEqual(['abcde', 'fghij', 'kl']);
  });

  it('returns empty array for empty string', () => {
    expect(chunkText('', 3)).toEqual([]);
  });
});

describe('buildTranslationPrompt', () => {
  it('adds metadata and transcript to prompt', () => {
    const prompt = buildTranslationPrompt('원문', { title: '제목', authorName: '채널' }, '추가 요청');
    expect(prompt).toContain('영상 제목: 제목');
    expect(prompt).toContain('채널명: 채널');
    expect(prompt).toContain('추가 요청:');
    expect(prompt).toContain('추가 요청');
    expect(prompt).toContain('자막 원문:');
    expect(prompt.endsWith('원문')).toBe(true);
  });

  it('omits optional fields when not provided', () => {
    const prompt = buildTranslationPrompt('text', null);
    expect(prompt).not.toContain('추가 요청');
    expect(prompt).toContain('text');
  });
});
