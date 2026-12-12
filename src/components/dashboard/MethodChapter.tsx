import { Chapter } from '@/components/shared/Chapter';
import { useApp, useIsSaved } from '@/state/AppState';
import { fmtInt } from '@/utils/format';
import { useDash } from './DashboardContext';
import { PLACEHOLDER_LANGUAGES } from '@/features/parser/locales';
import { gapLabel } from './RepliesChapter';

const ORDER_LABEL = { DMY: 'day/month/year', MDY: 'month/day/year', YMD: 'year/month/day' } as const;
const CONFIDENCE = {
  certain: 'proven by dates that can only be read one way',
  inferred: 'worked out from the order of the dates, since no day was above 12',
  ambiguous: 'chosen by you',
} as const;

export function MethodChapter() {
  const saved = useIsSaved();
  const { a } = useDash();
  const { state, actions } = useApp();
  const meta = state.meta;
  if (!meta) return null;
  const f = meta.format;
  const others = meta.participants.filter((p) => !a.names.includes(p.name));

  return (
    <Chapter id="method" index={10} title="How this was read" lede="What the app found in your file, and the rules behind every number above.">
      <div className="grid gap-12 lg:grid-cols-2">
        <dl className="panel divide-y divide-rule px-5 text-sm">
          <Row k="File" v={state.fileName ?? '—'} />
          <Row k="Export style" v={f.style === 'ios' ? 'iPhone ([date, time] Name: message)' : 'Android (date, time - Name: message)'} />
          <Row k="Date order" v={`${ORDER_LABEL[f.dateOrder]}, ${CONFIDENCE[f.dateConfidence]}`} />
          <Row k="Clock" v={f.clock === '12h' ? '12-hour (AM/PM)' : '24-hour'} />
          <Row k="Messages analysed" v={fmtInt(a.overview.totalMessages)} />
          <Row k="System notices skipped" v={`${fmtInt(meta.systemMessages)} (encryption notices, pins, blocks, group changes)`} />
          {others.length > 0 && <Row k="Other people left out" v={others.map((p) => `${p.name} (${fmtInt(p.count)})`).join(', ')} />}
          <Row k="Conversation gap" v={`${gapLabel(a.options.sessionGapMs)} of silence starts a new conversation`} />
          {meta.warnings.map((w) => (
            <Row key={w} k="Note" v={w} />
          ))}
        </dl>

        <div className="space-y-4 text-[0.98rem] text-ink-2">
          <p>
            <strong className="text-ink">Times are read exactly as written in the export</strong>: the phone’s local time when each message
            was saved. Nothing is shifted to your current timezone.
          </p>
          <p>
            Media, voice notes and stickers are not in a “without media” export. They appear as placeholders, which are counted as media but
            contribute no words.
          </p>
          <p>
            Placeholders such as deleted messages, omitted media, edits and missed calls are recognised in {PLACEHOLDER_LANGUAGES.slice(0, -1).join(', ')} and{' '}
            {PLACEHOLDER_LANGUAGES[PLACEHOLDER_LANGUAGES.length - 1]} exports. In other languages they count as ordinary text.
          </p>
          <p>
            Every statistic is calculated from the parsed messages, with no estimates or sampling. Methods are explained under each chapter.
          </p>
        </div>
      </div>

      <div id="privacy" className="mt-12 grid gap-8 rounded-[var(--radius-panel)] bg-ink p-7 text-paper md:grid-cols-[1.2fr_1fr] md:p-10">
        <div>
          <h3 className="text-[1.75rem] leading-tight">Your chat stays on this device.</h3>
          <p className="mt-3 max-w-[34rem] text-paper/75">
            The file was read and analysed inside this browser tab. Nothing from it was uploaded, logged or sent to any server or service. Closing the
            tab forgets it, unless you choose to keep it on this device. The site itself only counts anonymous page visits (Vercel Web Analytics, no cookies), never
            anything about your chat.
          </p>
        </div>
        <div className="space-y-5">
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-[var(--color-two)]"
              checked={saved}
              disabled={!state.currentId}
              onChange={(e) => (e.target.checked ? actions.saveCurrent() : actions.unsaveCurrent())}
            />
            <span>
              <span className="block font-semibold">Keep on this device</span>
              <span className="block text-sm text-paper/70">Saves the chat in this browser’s storage so you can reopen it from the home page. Untick to delete the saved copy.</span>
            </span>
          </label>
          <button type="button" onClick={() => actions.clearAll()} className="btn w-full border border-paper/30 text-paper hover:border-paper hover:bg-paper hover:text-ink">
            Close this chat
          </button>
        </div>
      </div>
    </Chapter>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-4 py-2.5">
      <dt className="text-ink-2">{k}</dt>
      <dd className="break-words">{v}</dd>
    </div>
  );
}
