import type { ReactNode } from 'react';
import type { Who } from '@/features/analytics/types';

export const PERSON_TEXT = ['text-a', 'text-b'] as const;
export const PERSON_BG = ['bg-cobalt', 'bg-marigold'] as const;
export const PERSON_SOFT = ['bg-cobalt-soft', 'bg-marigold-soft'] as const;

/** A participant's name in their ink. Colour is never the only cue: names are always written out. */
export function Name({ who, children, className = '' }: { who: Who; children: ReactNode; className?: string }) {
  return <span className={`${PERSON_TEXT[who]} font-semibold ${className}`}>{children}</span>;
}

export function Swatch({ who, className = '' }: { who: Who; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${PERSON_BG[who]} ${className}`} />;
}

/** First name only, for tight spaces. */
export const short = (name: string) => name.split(/\s+/)[0] ?? name;
