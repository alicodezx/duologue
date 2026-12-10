import { Wordmark } from '@/components/layout/Wordmark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DuetPreview } from '@/components/landing/DuetPreview';
import { ExportGuide } from '@/components/upload/ExportGuide';
import { useApp } from '@/state/AppState';

const QUESTIONS: { q: string; a: string; mini: 'split' | 'speed' | 'clock' | 'emoji' | 'starts' | 'spark' }[] = [
  { q: 'Who writes more, and who writes longer?', a: 'Messages, words and characters, side by side, plus the single longest thing either of you sent.', mini: 'split' },
  { q: 'Who answers faster?', a: 'Typical reply times that ignore long silences, so a reply the next morning doesn’t count as slow.', mini: 'speed' },
  { q: 'When are you most yourselves?', a: 'Every hour of every weekday, and a calendar of every day you talked.', mini: 'clock' },
  { q: 'Which words and emoji are unmistakably yours?', a: 'Favourite words, phrases, laughs, greetings and emoji, for each of you.', mini: 'emoji' },
  { q: 'Who starts it, and who has the last word?', a: 'Every conversation’s opener and closer, plus who double-texts and who stays up latest.', mini: 'starts' },
  { q: 'What were the big moments?', a: 'Busiest days, marathon conversations, long silences and the months it all picked up.', mini: 'spark' },
];

export function LandingPage() {
  const { state, actions } = useApp();
  const start = () => actions.go('upload');

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wrap flex min-h-16 items-center justify-between gap-4">
        <Wordmark />
        <nav aria-label="Page" className="flex items-center gap-1 sm:gap-4">
          <a href="#how" className="hidden min-h-[44px] items-center px-2 text-sm text-ink-2 hover:text-ink sm:flex">How it works</a>
          <a href="#privacy" className="hidden min-h-[44px] items-center px-2 text-sm text-ink-2 hover:text-ink sm:flex">Privacy</a>
          <ThemeToggle />
          <button type="button" onClick={start} className="btn btn-primary hidden text-sm sm:inline-flex">Open a chat</button>
        </nav>
      </header>

      <main id="main">
        <section className="wrap grid items-center gap-14 pt-10 pb-24 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pt-20 lg:pb-32">
          <div>
            <h1 className="max-w-[13ch] text-[clamp(2.9rem,7.4vw,5.6rem)] leading-[0.98] tracking-[-0.025em]">
              Every chat between two people has a shape.
            </h1>
            <p className="prose-measure mt-7 text-[clamp(1.05rem,1.6vw,1.2rem)] text-ink-2">
              Duologue reads a WhatsApp export of one conversation and shows how it moves: who writes more, who answers faster, when you
              talk, and the words and emoji you keep coming back to.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button type="button" onClick={start} className="btn btn-primary min-h-[52px] px-6 text-base">
                Open a chat export
              </button>
              {state.saved ? (
                <button type="button" onClick={actions.reopenSaved} className="btn btn-quiet min-h-[52px] px-5 text-base">
                  Continue with {state.saved.fileName}
                </button>
              ) : (
                <a href="#how" className="link min-h-[44px] content-center text-sm text-ink-2">How do I export a chat?</a>
              )}
            </div>
            <p className="mt-6 text-sm text-ink-2">Runs entirely in your browser. Your messages are never uploaded.</p>
          </div>
          <div className="rounded-[6px] border hairline bg-raised p-5 sm:p-7">
            <DuetPreview />
          </div>
        </section>

        <section aria-labelledby="questions" className="border-t hairline">
          <div className="wrap grid gap-12 py-20 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-28">
            <div>
              <h2 id="questions" className="text-[clamp(2rem,4vw,3rem)] leading-[1.05] lg:sticky lg:top-10">
                Questions your chat can answer
              </h2>
            </div>
            <ul className="border-t hairline">
              {QUESTIONS.map((x) => (
                <li key={x.q} className="grid grid-cols-[1fr_auto] items-center gap-6 border-b hairline py-7">
                  <div>
                    <h3 className="font-sans text-[1.15rem] font-semibold tracking-normal">{x.q}</h3>
                    <p className="mt-1.5 max-w-[34rem] text-ink-2">{x.a}</p>
                  </div>
                  <Mini kind={x.mini} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" aria-labelledby="how-title" className="scroll-mt-6 border-t hairline bg-paper-2">
          <div className="wrap grid gap-14 py-20 lg:grid-cols-2 lg:py-28">
            <div>
              <h2 id="how-title" className="text-[clamp(2rem,4vw,3rem)] leading-[1.05]">How it works</h2>
              <ol className="mt-10 space-y-8">
                {[
                  ['Export the chat', 'In WhatsApp, export one conversation “without media”. You get a plain text file.'],
                  ['Open it here', 'Drop the .txt file in. Android and iPhone formats, 12- and 24-hour clocks and any language are recognised.'],
                  ['Read your story', 'Nine chapters of statistics, charts, awards and a searchable copy of your messages, each with its method shown.'],
                ].map(([t, d], i) => (
                  <li key={t} className="grid grid-cols-[3rem_1fr] gap-2">
                    <span className="display-num text-[2rem] text-ink-3">{i + 1}</span>
                    <div>
                      <h3 className="font-sans text-[1.1rem] font-semibold tracking-normal">{t}</h3>
                      <p className="mt-1 text-ink-2">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <button type="button" onClick={start} className="btn btn-primary mt-10">Open a chat export</button>
            </div>
            <div className="rounded-[6px] border hairline bg-paper p-6 sm:p-8">
              <ExportGuide />
            </div>
          </div>
        </section>

        <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-6">
          <div className="wrap py-20 lg:py-28">
            <div className="grid gap-10 rounded-[6px] bg-ink p-8 text-paper md:p-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
              <h2 id="privacy-title" className="text-[clamp(2rem,4vw,3rem)] leading-[1.05]">Private by construction, not by promise.</h2>
              <ul className="grid gap-6 sm:grid-cols-2">
                {[
                  ['Read in your browser', 'Your file is processed inside this tab. There is no server to send it to.'],
                  ['Nothing leaves', 'No uploads, no analytics, no AI services, no third-party requests. Even the fonts are bundled.'],
                  ['Nothing kept', 'Close the tab and it’s gone. Saving on this device is opt-in, and one click deletes it.'],
                  ['Counts, not judgement', 'Every number describes habits like timing and word use. Nothing guesses at feelings.'],
                ].map(([t, d]) => (
                  <li key={t}>
                    <h3 className="font-sans text-base font-semibold tracking-normal">{t}</h3>
                    <p className="mt-1 text-[0.95rem] text-paper/70">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

/** Tiny glyph-charts that preview each kind of answer. Decorative: the question text carries the meaning. */
function Mini({ kind }: { kind: (typeof QUESTIONS)[number]['mini'] }) {
  const box = 'hidden w-28 shrink-0 sm:block';
  switch (kind) {
    case 'split':
      return (
        <div className={box} aria-hidden>
          <div className="flex h-3 overflow-hidden rounded-[2px]">
            <span className="w-[58%] bg-cobalt" />
            <span className="flex-1 bg-marigold" />
          </div>
          <div className="num mt-1 flex justify-between text-[11px] text-ink-2"><span>58%</span><span>42%</span></div>
        </div>
      );
    case 'speed':
      return (
        <div className={`${box} num text-right font-display leading-tight`} aria-hidden>
          <span className="block text-xl text-a">48s</span>
          <span className="block text-xl text-b">3m 10s</span>
        </div>
      );
    case 'clock':
      return (
        <div className={box} aria-hidden>
          <div className="grid grid-cols-12 gap-[2px]">
          {Array.from({ length: 36 }, (_, i) => {
            const v = [0.1, 0.05, 0.05, 0.1, 0.3, 0.5, 0.4, 0.6, 0.7, 0.9, 1, 0.8][i % 12] * (i < 12 ? 0.6 : i < 24 ? 1 : 0.8);
            return <span key={i} className="aspect-square rounded-[1px] bg-cobalt" style={{ opacity: 0.12 + v * 0.88 }} />;
          })}
          </div>
        </div>
      );
    case 'emoji':
      return <div className={`${box} text-right text-2xl tracking-wider`} aria-hidden>😂❤️🙏</div>;
    case 'starts':
      return (
        <div className={`${box} space-y-1.5`} aria-hidden>
          {[0.64, 0.41].map((v, i) => (
            <div key={i} className="flex h-2 overflow-hidden rounded-full">
              <span className="bg-cobalt" style={{ width: `${v * 100}%` }} />
              <span className="flex-1 bg-marigold" />
            </div>
          ))}
        </div>
      );
    case 'spark':
      return (
        <svg className={box} viewBox="0 0 112 36" aria-hidden>
          <polyline fill="none" stroke="var(--color-cobalt)" strokeWidth="2" points="0,30 10,26 20,28 30,18 40,20 50,8 60,14 70,24 80,30 90,22 100,12 112,16" />
          <polyline fill="none" stroke="var(--color-marigold)" strokeWidth="2" strokeDasharray="4 2" points="0,32 10,30 20,24 30,22 40,26 50,14 60,18 70,28 80,32 90,26 100,18 112,20" />
        </svg>
      );
  }
}
