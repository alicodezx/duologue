import { useEffect, useState } from 'react';

const STEPS = {
  android: [
    'Open the chat with the person in WhatsApp.',
    'Tap ⋮ (top right), then More, then Export chat.',
    'Choose Without media. You get a single .txt file.',
    'Save it to Files or send it to yourself, then open it here.',
  ],
  iphone: [
    'Open the chat and tap the person’s name at the top.',
    'Scroll down and tap Export Chat.',
    'Choose Without Media and save to Files.',
    'iPhone saves a .zip: tap it in Files to unzip, then open the _chat.txt inside.',
  ],
} as const;

type Platform = keyof typeof STEPS;

export function ExportGuide({ compact = false }: { compact?: boolean }) {
  // Starts on Android, as the pre-rendered page does, then switches for Apple devices after the
  // page takes over: deciding during render would make the server and browser markup differ.
  const [platform, setPlatform] = useState<Platform>('android');
  useEffect(() => {
    if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) setPlatform('iphone');
  }, []);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!compact && <h3 className="font-sans text-[0.95rem] font-semibold">Export a chat from WhatsApp</h3>}
        <div className="seg" role="group" aria-label="Phone">
          <button type="button" aria-pressed={platform === 'android'} onClick={() => setPlatform('android')}>
            Android
          </button>
          <button type="button" aria-pressed={platform === 'iphone'} onClick={() => setPlatform('iphone')}>
            iPhone
          </button>
        </div>
      </div>
      <ol className="mt-5 space-y-3">
        {STEPS[platform].map((s, i) => (
          <li key={s} className="grid grid-cols-[1.75rem_1fr] gap-2 text-[0.95rem]">
            <span className="num pt-px text-ink-3">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-ink-2">
        “Without media” keeps the file small. Photos and voice notes still show up as placeholders and are counted as media.
      </p>
    </div>
  );
}
