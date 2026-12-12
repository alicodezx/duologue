import type { CSSProperties } from 'react';
import type { Tone } from '@/features/story/story';

/**
 * Soft, slowly drifting colour light behind a story screen. Colours follow the screen's tone and
 * blend when it changes; the glow settles somewhere new on every screen, and a faint light sweeps
 * across once. Decorative only, and still for people who prefer reduced motion.
 */
export function Aurora({ tone, step }: { tone: Tone; step: number }) {
  // A different resting place for each screen, so moving on feels like the light moves with you.
  const angle = (step * 137.5 * Math.PI) / 180;
  const shift = { '--sx': `${Math.round(Math.cos(angle) * 9)}vmax`, '--sy': `${Math.round(Math.sin(angle) * 7)}vmax` } as CSSProperties;
  return (
    <div aria-hidden className="aurora" data-tone={tone} style={shift}>
      <span className="aurora-blob aurora-1" />
      <span className="aurora-blob aurora-2" />
      <span className="aurora-blob aurora-3" />
      <span key={step} className="aurora-sweep" />
    </div>
  );
}
