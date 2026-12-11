import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Link2, Share2 } from 'lucide-react';
import type { Analysis } from '@/features/analytics/types';
import { buildRecap } from '@/features/story/story';
import { cardLink } from '@/features/story/recapLink';
import { cardBlob, drawRecap, loadCardEmoji, loadCardFonts } from '@/features/story/recapCard';

type Status = 'idle' | 'copied' | 'linked' | 'saved' | 'failed';

/**
 * The recap image, drawn on a canvas in the browser. Nothing is uploaded: download, copy and
 * the system share sheet all take the image straight from this canvas.
 */
export function RecapShare({ a }: { a: Analysis }) {
  const recap = useMemo(() => buildRecap(a), [a]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [showNames, setShowNames] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    let live = true;
    Promise.all([loadCardEmoji(recap.emoji?.[0]), loadCardFonts()]).then(([emojiImg]) => {
      if (!live || !canvas.current) return;
      drawRecap(canvas.current, recap, showNames, emojiImg);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [recap, showNames]);

  useEffect(() => {
    if (status === 'idle') return;
    const t = window.setTimeout(() => setStatus('idle'), status === 'linked' ? 5000 : 2400);
    return () => window.clearTimeout(t);
  }, [status]);

  const file = async () => {
    const blob = canvas.current && (await cardBlob(canvas.current));
    return blob ? new File([blob], 'duologue-recap.png', { type: 'image/png' }) : null;
  };

  const download = async () => {
    const f = await file();
    if (!f) return setStatus('failed');
    const url = URL.createObjectURL(f);
    const link = document.createElement('a');
    link.href = url;
    link.download = f.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('saved');
  };

  const canCopy = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
  const copy = async () => {
    try {
      const f = await file();
      if (!f) throw new Error('no image');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': f })]);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };

  // The link carries the card's figures in its #fragment, which never reaches a server.
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(cardLink(recap, showNames));
      setStatus('linked');
    } catch {
      setStatus('failed');
    }
  };

  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    if (!ready || !navigator.canShare) return;
    file().then((f) => setCanShare(!!f && navigator.canShare({ files: [f] })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  const share = async () => {
    const f = await file();
    if (!f) return;
    // The person picks where it goes in their own share sheet; cancelling is not an error.
    await navigator.share({ files: [f], title: 'Our chat, in numbers' }).catch(() => undefined);
  };

  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-14">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Recap image: ${recap.total.toLocaleString('en-US')} messages over ${recap.span}.`}
        className="anim-pop mx-auto aspect-[4/5] w-full max-w-[15rem] rounded-[22px] bg-paper ring-1 ring-rule-strong sm:max-w-[19rem] md:max-w-none"
        style={{ '--pd': '120ms' } as React.CSSProperties}
      />
      <div className="anim-rise" style={{ '--d': '260ms' } as React.CSSProperties}>
        <p className="text-sm font-medium opacity-70">Your recap</p>
        <h2 className="mt-1 text-[clamp(2rem,5vw,3.4rem)] leading-[0.95]">Keep it, or share it.</h2>
        <p className="mt-4 max-w-md opacity-80">
          The image is made on this device. Names are off by default, so it's safe to post anywhere.
        </p>
        <label className="mt-6 inline-flex cursor-pointer items-center gap-3 rounded-full bg-paper-2 py-2 pr-4 pl-2 text-sm font-medium text-ink">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={showNames}
            onChange={(e) => setShowNames(e.target.checked)}
          />
          <span
            aria-hidden
            className="relative h-6 w-10 rounded-full bg-rule-strong transition-colors peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-raised after:transition-transform after:duration-300 after:[transition-timing-function:var(--spring)] peer-checked:after:translate-x-4"
          />
          Show names on the image
        </label>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={download}>
            <Download className="size-4" aria-hidden /> Save image
          </button>
          {canCopy && (
            <button type="button" className="btn btn-quiet" disabled={!ready} onClick={copy}>
              {status === 'copied' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} Copy image
            </button>
          )}
          <button type="button" className="btn btn-quiet" onClick={copyLink}>
            {status === 'linked' ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />} Copy link
          </button>
          {canShare && (
            <button type="button" className="btn btn-quiet" disabled={!ready} onClick={share}>
              <Share2 className="size-4" aria-hidden /> Share
            </button>
          )}
        </div>
        <p className="mt-3 min-h-5 text-sm opacity-75" role="status">
          {status === 'copied' && 'Copied. Paste it anywhere.'}
          {status === 'saved' && 'Saved as duologue-recap.png.'}
          {status === 'linked' && `Link copied. It shows this card${showNames ? ', names included' : ''}, and holds only these numbers, never your messages.`}
          {status === 'failed' && 'That didn’t work in this browser. Try Save image instead.'}
        </p>
      </div>
    </div>
  );
}
