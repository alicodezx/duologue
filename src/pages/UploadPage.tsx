import { ArrowLeft, Lock } from 'lucide-react';
import { Wordmark } from '@/components/layout/Wordmark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DateOrderPicker } from '@/components/upload/DateOrderPicker';
import { Dropzone } from '@/components/upload/Dropzone';
import { ExportGuide } from '@/components/upload/ExportGuide';
import { PairPicker } from '@/components/upload/PairPicker';
import { ProcessingSteps } from '@/components/upload/ProcessingSteps';
import { useApp } from '@/state/AppState';
import { fmtDate } from '@/utils/format';

const ERROR_TITLE: Record<string, string> = {
  'not-whatsapp': 'This doesn’t look like a WhatsApp export',
  empty: 'This file is empty',
  'no-messages': 'There are no messages to compare',
  type: 'That isn’t a text file',
  size: 'That file is too large',
  read: 'The file couldn’t be read',
  internal: 'Something went wrong while analysing',
};

export function UploadPage() {
  const { state, actions } = useApp();
  const { phase } = state;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wrap flex min-h-16 items-center justify-between">
        <button type="button" onClick={() => actions.go('landing')} aria-label="Duologue home">
          <Wordmark />
        </button>
        <ThemeToggle />
      </header>

      <main id="main" className="wrap grid flex-1 gap-14 pt-8 pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pt-16">
        <section aria-label="Your chat">
          {phase === 'processing' && <ProcessingSteps done={state.stages} fileName={state.fileName} />}
          {phase === 'choose-pair' && state.meta && <PairPicker participants={state.meta.participants} onChoose={actions.choosePair} />}
          {phase === 'choose-date' && <DateOrderPicker sample={state.firstDate} onChoose={actions.chooseDateOrder} />}
          {phase === 'upload' && (
            <>
              <button type="button" onClick={() => actions.go('landing')} className="mb-6 inline-flex min-h-[40px] items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
                <ArrowLeft className="size-4" aria-hidden /> Back
              </button>
              <h1 className="text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05]">Open a conversation</h1>
              <p className="prose-measure mt-4 text-[1.05rem] text-ink-2">
                Choose the .txt file WhatsApp exported for a chat between you and one other person. Group chats work too: you’ll pick two people.
              </p>

              {state.error && (
                <div role="alert" className="mt-8 border-l-4 border-danger bg-paper-2 px-5 py-4">
                  <p className="font-semibold">{ERROR_TITLE[state.error.code] ?? 'The file couldn’t be analysed'}</p>
                  <p className="mt-1 text-sm text-ink-2">{state.error.detail}</p>
                  {state.error.code === 'not-whatsapp' && (
                    <p className="mt-2 text-sm text-ink-2">Check that you exported from WhatsApp’s “Export chat” option and chose the .txt file, not the .zip.</p>
                  )}
                </div>
              )}

              <div className="mt-8">
                <Dropzone onFile={actions.openFile} />
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
                <Lock className="size-4 shrink-0" aria-hidden />
                Read on this device only. Nothing is uploaded.
              </p>

              {state.saved && (
                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t hairline pt-6">
                  <p className="text-sm">
                    <span className="font-semibold">{state.saved.fileName}</span>
                    <span className="text-ink-2"> is saved on this device, from {fmtDate(state.saved.savedAt)}.</span>
                  </p>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-quiet text-sm" onClick={actions.reopenSaved}>
                      Open it
                    </button>
                    <button type="button" className="btn text-sm text-ink-2 hover:text-ink" onClick={() => actions.setPersisted(false)}>
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <aside className="lg:border-l lg:hairline lg:pl-10" aria-label="How to export">
          <ExportGuide />
        </aside>
      </main>
      <SiteFooter />
    </div>
  );
}
