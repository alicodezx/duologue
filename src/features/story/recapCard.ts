import { emojiSrc } from '@/features/emoji/fluent';
import { fmtInt, plural } from '@/utils/format';
import type { Recap } from './story';

/** 4:5 portrait, the size most apps show uncropped. */
export const CARD_W = 1080;
export const CARD_H = 1350;

// The card is always drawn in the light palette so a shared image looks the same everywhere.
const C = {
  paper: '#f3f4f6',
  raised: '#ffffff',
  ink: '#16161d',
  ink2: '#5d5e6b',
  ink3: '#8a8b97',
  one: '#f04a1a',
  two: '#2ec4e6',
};
const FAMILY = '"Archivo Variable", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif';
const PAD = 80;

type Ctx = CanvasRenderingContext2D & { fontStretch?: string };

function font(ctx: Ctx, weight: number, size: number, wide = false) {
  ctx.font = `${weight} ${size}px ${FAMILY}`;
  if ('fontStretch' in ctx) ctx.fontStretch = wide ? 'expanded' : 'normal';
}

/** Largest size up to `size` at which `text` fits in `max` pixels. */
function fit(ctx: Ctx, text: string, weight: number, size: number, max: number, wide = false): number {
  let s = size;
  font(ctx, weight, s, wide);
  while (s > 12 && ctx.measureText(text).width > max) {
    s -= 2;
    font(ctx, weight, s, wide);
  }
  return s;
}

/** Rounded rectangle; `tail` makes one bottom corner small, like a chat bubble. */
function shape(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, tail: 'left' | 'right' | null = null) {
  const t = 12;
  const bl = tail === 'left' ? t : r;
  const br = tail === 'right' ? t : r;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, br);
  ctx.arcTo(x, y + h, x, y, bl);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx: Ctx, s: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

/** Waits for the display face so the first draw doesn't fall back to a system font. */
export async function loadCardFonts(): Promise<void> {
  if (!document.fonts) return;
  await Promise.all([
    document.fonts.load(`800 expanded 80px "Archivo Variable"`),
    document.fonts.load(`600 30px "Archivo Variable"`),
    document.fonts.load(`500 30px "Archivo Variable"`),
  ]).catch(() => undefined);
}

/** Loads the bundled image for the card's emoji, if there is one, so it can be drawn on the canvas. */
export async function loadCardEmoji(e: string | undefined): Promise<HTMLImageElement | null> {
  const src = e ? emojiSrc(e) : null;
  if (!src) return null;
  const img = new Image();
  img.src = src;
  return img.decode().then(
    () => img,
    () => null,
  );
}

export function drawRecap(canvas: HTMLCanvasElement, r: Recap, showNames: boolean, emojiImg: HTMLImageElement | null = null) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) return;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const inner = CARD_W - PAD * 2;

  // Wordmark: two overlapping bubbles and the name.
  shape(ctx, PAD, 78, 46, 40, 16, 'left');
  ctx.fillStyle = C.one;
  ctx.fill();
  ctx.globalCompositeOperation = 'multiply';
  shape(ctx, PAD + 18, 94, 46, 40, 16, 'right');
  ctx.fillStyle = C.two;
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  font(ctx, 800, 40, true);
  text(ctx, 'duologue', PAD + 84, 124, C.ink);

  // Title and dates.
  const title = showNames ? `${r.names[0].split(/\s+/)[0]} & ${r.names[1].split(/\s+/)[0]}` : 'Our chat, in numbers';
  fit(ctx, title, 800, 84, inner, true);
  text(ctx, title, PAD, 268, C.ink);
  font(ctx, 500, 32);
  text(ctx, `${r.range}. ${r.span} of messages.`, PAD, 322, C.ink2);

  // The two people, as bubbles.
  const gap = 24;
  const bw = (inner - gap) / 2;
  const by = 380;
  const bh = 330;
  ([0, 1] as const).forEach((w) => {
    const x = PAD + w * (bw + gap);
    shape(ctx, x, by, bw, bh, 44, w ? 'right' : 'left');
    ctx.fillStyle = w ? C.two : C.one;
    ctx.fill();
    const ax = w ? x + bw - 40 : x + 40;
    const align: CanvasTextAlign = w ? 'right' : 'left';
    const label = showNames ? r.names[w] : w ? 'Person two' : 'Person one';
    fit(ctx, label, 650, 32, bw - 80);
    text(ctx, label, ax, by + 70, C.ink, align);
    fit(ctx, fmtInt(r.messages[w]), 800, 92, bw - 80, true);
    text(ctx, fmtInt(r.messages[w]), ax, by + 180, C.ink, align);
    font(ctx, 500, 28);
    text(ctx, `messages, ${r.shares[w]}`, ax, by + 228, C.ink, align);
    if (r.replies) {
      font(ctx, 500, 26);
      ctx.globalAlpha = 0.78;
      text(ctx, `usually replies in ${r.replies[w]}`, ax, by + 284, C.ink, align);
      ctx.globalAlpha = 1;
    }
  });

  // Four tiles; a missing figure is replaced, never made up.
  const tiles: [string, string, string][] = [[`Messages in total`, fmtInt(r.total), `about ${fmtInt(r.perDay)} on days you talked`]];
  if (r.busiest) tiles.push(['Busiest day', r.busiest.date, `${plural(r.busiest.count, 'message')}`]);
  if (r.streak) tiles.push(['Longest streak', `${plural(r.streak, 'day')}`, 'in a row']);
  if (r.emoji) tiles.push(['Top emoji', r.emoji[0], `sent ${plural(r.emoji[1], 'time')}`]);
  if (tiles.length < 4) tiles.push(['Conversations', fmtInt(r.conversations), 'started after a quiet gap']);
  const tw = (inner - gap) / 2;
  const th = 210;
  tiles.slice(0, 4).forEach(([label, value, sub], i) => {
    const x = PAD + (i % 2) * (tw + gap);
    const y = 740 + Math.floor(i / 2) * (th + gap);
    shape(ctx, x, y, tw, th, 36);
    ctx.fillStyle = C.raised;
    ctx.fill();
    font(ctx, 500, 26);
    text(ctx, label, x + 36, y + 56, C.ink2);
    if (r.emoji && value === r.emoji[0] && emojiImg) {
      ctx.drawImage(emojiImg, x + 32, y + 78, 72, 72);
    } else {
      fit(ctx, value, 800, 64, tw - 72, true);
      text(ctx, value, x + 36, y + 138, C.ink);
    }
    fit(ctx, sub, 500, 24, tw - 72);
    text(ctx, sub, x + 36, y + 180, C.ink2);
  });

  const foot = 'Made with duologue-app.vercel.app. Analysed in the browser; no messages left the device.';
  fit(ctx, foot, 500, 24, inner);
  text(ctx, foot, CARD_W / 2, CARD_H - 52, C.ink3, 'center');
}

export function cardBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}
