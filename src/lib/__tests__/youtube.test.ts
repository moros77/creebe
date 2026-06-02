import { describe, expect, it } from 'vitest';

import { extractYouTubeId } from '@/lib/youtube';

describe('extractYouTubeId', () => {
  it('should extract ID from standard watch URLs', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=youtu.be')).toBe('dQw4w9WgXcQ');
  });

  it('should support shortened URLs', () => {
    expect(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('should handle shorts URLs', () => {
    expect(extractYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  it('should return null for invalid values', () => {
    expect(extractYouTubeId('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(extractYouTubeId('not-a-url')).toBeNull();
  });
});
