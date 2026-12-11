import { useState, type ReactNode } from 'react';
import { emojiSrc, splitEmoji } from '@/features/emoji/fluent';

/** One emoji as a Fluent 3D image, sized to the surrounding text. Falls back to the system emoji. */
export function Emoji({ e, className = '' }: { e: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const src = emojiSrc(e);
  if (!src || failed) return <span className={className}>{e}</span>;
  return (
    <img
      src={src}
      alt={e}
      draggable={false}
      loading="lazy"
      decoding="async"
      className={`emoji ${className}`}
      onError={() => setFailed(true)}
    />
  );
}

/** Text with every emoji in it shown as a Fluent 3D image. */
export function EmojiText({ text }: { text: string }): ReactNode {
  const parts = splitEmoji(text);
  if (parts.length === 1 && !parts[0].emoji) return text;
  return parts.map((p, i) => (p.emoji ? <Emoji key={i} e={p.text} /> : p.text));
}
