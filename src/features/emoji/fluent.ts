import index from './fluent-index.json';

// Fluent Emoji 3D by Microsoft (MIT licence, see public/emoji/LICENSE.txt), served from this site,
// so every visitor sees the same emoji and no request leaves for a third party.
const KNOWN = new Set<string>(index);
const PICTO = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u;

/** File name for an emoji: its code points in hex, joined by '-', without the FE0F presentation selector. */
export function emojiKey(e: string): string {
  return [...e]
    .map((c) => c.codePointAt(0)!.toString(16).padStart(4, '0'))
    .filter((h) => h !== 'fe0f')
    .join('-');
}

/** URL of the bundled image for an emoji, or null when the set has none (then the system emoji shows). */
export function emojiSrc(e: string): string | null {
  const k = emojiKey(e);
  return KNOWN.has(k) ? `${import.meta.env.BASE_URL}emoji/${k}.webp` : null;
}

let segmenter: Intl.Segmenter | null = null;

/** Splits text into plain runs and emoji clusters (skin tones, families and keycaps stay whole). */
export function splitEmoji(text: string): { text: string; emoji: boolean }[] {
  if (!PICTO.test(text)) return [{ text, emoji: false }];
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const out: { text: string; emoji: boolean }[] = [];
  for (const { segment } of segmenter.segment(text)) {
    const emoji = PICTO.test(segment) && emojiSrc(segment) !== null;
    const last = out[out.length - 1];
    if (!emoji && last && !last.emoji) last.text += segment;
    else out.push({ text: segment, emoji });
  }
  return out;
}
