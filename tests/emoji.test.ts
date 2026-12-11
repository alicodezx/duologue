import { describe, expect, it } from 'vitest';
import { emojiKey, emojiSrc, splitEmoji } from '@/features/emoji/fluent';

describe('Fluent emoji lookup', () => {
  it('names files by code point, ignoring the FE0F selector', () => {
    expect(emojiKey('😂')).toBe('1f602');
    expect(emojiKey('❤️')).toBe('2764');
    expect(emojiKey('#️⃣')).toBe('0023-20e3');
    expect(emojiKey('👍🏽')).toBe('1f44d-1f3fd');
  });

  it('finds bundled images, including skin tones, keycaps and ZWJ sequences', () => {
    for (const e of ['😂', '❤️', '❤', '🙏', '👍🏽', '#️⃣', '❤️‍🔥', '🫶']) expect(emojiSrc(e), e).not.toBeNull();
  });

  it('returns null where the set has no artwork, so the system emoji shows', () => {
    expect(emojiSrc('🇮🇳')).toBeNull();
    expect(emojiSrc('a')).toBeNull();
  });

  it('splits text into runs and whole emoji clusters', () => {
    expect(splitEmoji('hi 👋🏽 there 😂😂')).toEqual([
      { text: 'hi ', emoji: false },
      { text: '👋🏽', emoji: true },
      { text: ' there ', emoji: false },
      { text: '😂', emoji: true },
      { text: '😂', emoji: true },
    ]);
    expect(splitEmoji('no emoji')).toEqual([{ text: 'no emoji', emoji: false }]);
    expect(splitEmoji('flag 🇮🇳')).toEqual([{ text: 'flag 🇮🇳', emoji: false }]);
  });
});
