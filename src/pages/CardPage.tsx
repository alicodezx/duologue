import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, MessagesSquare } from 'lucide-react';
import { Wordmark } from '@/components/layout/Wordmark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { cardBlob, drawRecap, loadCardEmoji, loadCardFonts } from '@/features/story/recapCard';
import type { CardData } from '@/features/story/recapLink';
import { useApp } from '@/state/AppState';

/** Shown to someone who opens a shared recap link: the card, drawn from the link's figures. */
export function CardPage({ card }: { card: CardData | null }) {
  const { actions } = useApp();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!card) return;
    let live = true;
    Promise.all([loadCardEmoji(card.emoji?.[0]), loadCardFonts()]).then(([emojiImg]) => {
      if (!live || !canvas.current) return;
      drawRecap(canvas.current, { ...card, names: card.names ?? ['', ''] }, card.names !== null, emojiImg);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [card]);

  // Leaving the card: drop the #card= fragment so the normal site shows.
  const leave = (then: () => void) => {
    history.replaceState(null, '', location.pathname + location.search);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    then();
  };

  const save = async () => {
    const blob = canvas.current && (await cardBlob(canvas.current));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'duologue-recap.png';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wrap flex min-h-16 items-center justify-between">
        <button type="button" onClick={() => leave(() => actions.go('landing'))} aria-label="Duologue home">
          <Wordmark />
        </button>
        <ThemeToggle />
      </header>
      <main id="main" className="wrap grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-10 py-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16">
        {card ? (
          <canvas
            ref={canvas}
            role="img"
            aria-label={`Chat recap: ${card.total.toLocaleString('en-US')} messages over ${card.span}.`}
            className="anim-pop mx-auto aspect-[4/5] w-full max-w-[22rem] rounded-[22px] bg-paper ring-1 ring-rule-strong lg:max-w-none"
          />
        ) : (
          <div className="panel grid aspect-[4/5] w-full max-w-[22rem] place-items-center p-8 text-center text-ink-2">
            This card link is incomplete or damaged. Ask for it to be copied again.
          </div>
        )}
        <div className="anim-rise" style={{ '--d': '200ms' } as React.CSSProperties}>
          <p className="text-sm font-medium text-ink-2">A shared chat recap</p>
          <h1 className="mt-2 text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.95]">Two people, in numbers.</h1>
          <p className="prose-measure mt-5 text-ink-2">
            Duologue turns a WhatsApp export into a private story of how two people talk. Everything happens in your browser: your messages are never
            uploaded. This link carries only the numbers on the card.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary group" onClick={() => leave(() => actions.go('upload'))}>
              Make your own <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => leave(actions.openSample)}>
              <MessagesSquare className="size-4" aria-hidden /> Try a sample chat
            </button>
            {card && (
              <button type="button" className="btn btn-quiet" disabled={!ready} onClick={save}>
                <Download className="size-4" aria-hidden /> Save image
              </button>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
