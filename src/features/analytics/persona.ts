import { fmtDec, fmtDuration, fmtPct, plural } from '@/utils/format';
import type { Analysis, AwardId, Pair, Who } from './types';

export interface PersonaLine {
  id: string;
  text: string;
}

export interface Persona {
  title: string;
  lines: PersonaLine[];
}

/** A trait is only claimed when one person is at least this many times the other… */
const LEAD = 1.25;

interface Trait {
  id: string;
  title: string;
  /** [self, other] values; higher self wins unless `lower` is set. */
  values: Pair<number>;
  /** …and the winning value clears this floor, so tiny numbers don't become personality. */
  floor: number;
  lower?: boolean;
  text: string;
}

const strength = (self: number, other: number, lower = false): number => {
  const [hi, lo] = lower ? [other, self] : [self, other];
  if (hi <= 0) return 0;
  return lo <= 0 ? 10 : hi / lo;
};

/**
 * Light-hearted, strictly descriptive lines built from the same numbers shown in the dashboard.
 * Each line states a measured behaviour; none guesses at feelings or intentions.
 */
export function personaFor(a: Analysis, w: Who): Persona {
  const o: Who = w === 0 ? 1 : 0;
  const other = a.names[o];
  const me = a.people[w];
  const pair = <T,>(x: Pair<T>): [T, T] => [x[w], x[o]];
  const award = (id: AwardId): [number, number] => {
    const v = a.awards.find((x) => x.id === id)?.values ?? [0, 0];
    return pair(v);
  };
  const v = a.voices.people[w];
  const r = a.replies.people[w];
  const sessions = a.sessions.initiated[0] + a.sessions.initiated[1];
  const initShare = sessions ? a.sessions.initiated[w] / sessions : 0;
  const emojiTop = a.emoji.people[w].top[0]?.[0];
  const avgWords = pair([a.people[0].avgWords, a.people[1].avgWords]);
  const enoughReplies = a.replies.people.every((p) => p.count >= 5);

  const traits: Trait[] = [
    { id: 'wordy', title: 'The Storyteller', values: avgWords, floor: 3,
      text: `Writes in full sentences: ${fmtDec(avgWords[0])} words a message, against ${fmtDec(avgWords[1])} from ${other}.` },
    { id: 'brief', title: 'The Minimalist', values: avgWords, floor: 0, lower: true,
      text: `Gets to the point in about ${fmtDec(avgWords[0])} words a message.` },
    { id: 'questions', title: 'The Interviewer', values: award('questionMaster'), floor: 0.08,
      text: `${fmtPct(award('questionMaster')[0])} of their messages ask something.` },
    { id: 'night', title: 'The Night Owl', values: award('nightOwl'), floor: 0.06,
      text: `${fmtPct(award('nightOwl')[0])} of their messages are sent between midnight and 5 am.` },
    { id: 'early', title: 'The Early Riser', values: award('earlyBird'), floor: 0.06,
      text: `${fmtPct(award('earlyBird')[0])} of their messages arrive between 5 and 9 am.` },
    ...(enoughReplies
      ? [{ id: 'fast', title: 'The Quick Draw', values: award('speedster'), floor: 0, lower: true,
          text: `A typical reply lands in ${fmtDuration(r.median)}.` } satisfies Trait]
      : []),
    { id: 'opener', title: 'The Opener', values: [initShare, 1 - initShare], floor: 0.55,
      text: `Starts ${fmtPct(initShare)} of your conversations.` },
    { id: 'laughs', title: 'The Laugh Track', values: award('laughTrack'), floor: 0.03,
      text: `${v.laughForms[0] ? `“${v.laughForms[0][0]}”` : 'Laughter'} shows up in ${fmtPct(award('laughTrack')[0])} of their messages.` },
    { id: 'emoji', title: 'The Emoji Artist', values: award('emoji'), floor: 0.1,
      text: `Uses ${fmtDec(award('emoji')[0])} emoji per message${emojiTop ? `, ${emojiTop} above all` : ''}.` },
    { id: 'double', title: 'The Double Texter', values: award('doubleTexter'), floor: 0.1,
      text: `Sends three or more messages in a row in ${fmtPct(award('doubleTexter')[0])} of their turns.` },
    { id: 'caps', title: 'The Capital Letter', values: award('capsLock'), floor: 0.02,
      text: `Writes ${fmtPct(award('capsLock')[0])} of their messages IN CAPITALS.` },
    { id: 'sweet', title: 'The Sweet-Talker', values: pair([a.voices.people[0].affection, a.voices.people[1].affection]), floor: 5,
      text: v.affectionForms[0] ? `Has said “${v.affectionForms[0][0]}” ${plural(v.affectionForms[0][1], 'time')}.` : '' },
  ];

  const scored = traits
    .map((t) => ({ t, s: strength(t.values[0], t.values[1], t.lower) }))
    .filter(({ t, s }) => t.text && s >= LEAD && (t.lower ? true : t.values[0] >= t.floor))
    .sort((x, y) => y.s - x.s);

  if (!scored.length || !me.messages) {
    return { title: 'The Steady One', lines: [{ id: 'even', text: `In step with ${other} on almost every measure.` }] };
  }
  return { title: scored[0].t.title, lines: scored.slice(0, 4).map(({ t }) => ({ id: t.id, text: t.text })) };
}
