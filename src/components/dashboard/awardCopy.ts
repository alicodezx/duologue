import type { AwardId } from '@/features/analytics/types';
import { fmtDec, fmtDuration, fmtInt, fmtPct, plural } from '@/utils/format';

export interface AwardCopy {
  title: string;
  /** What winning means, in a few plain words. */
  for: string;
  /** The exact rule, shown under each award. */
  formula: (gap: string) => string;
  format: (v: number) => string;
}

const pct = (v: number) => fmtPct(v);

export const AWARD_COPY: Record<AwardId, AwardCopy> = {
  chatterbox: { title: 'The Chatterbox', for: 'sends more messages', formula: () => 'Total messages sent.', format: fmtInt },
  essayist: { title: 'The Essay Writer', for: 'writes longer messages', formula: () => 'Average words per text message.', format: (v) => `${fmtDec(v)} ${v === 1 ? 'word' : 'words'}` },
  speedster: {
    title: 'The Speedster', for: 'replies faster',
    formula: (gap) => `Median reply time inside a conversation (gaps under ${gap}). Lower wins. Needs at least 5 replies each.`,
    format: fmtDuration,
  },
  ghost: {
    title: 'The Ghost', for: 'most often leaves the other waiting',
    formula: () => 'Share of their in-conversation replies that took longer than an hour.', format: pct,
  },
  initiator: {
    title: 'The Initiator', for: 'starts more conversations',
    formula: (gap) => `Conversations opened: the first message after ${gap} or more of silence.`, format: fmtInt,
  },
  lastWord: { title: 'The Last Word', for: 'ends more conversations', formula: () => 'Conversations in which they sent the final message.', format: fmtInt },
  emoji: { title: 'The Emoji Enthusiast', for: 'uses more emoji', formula: () => 'Emoji sent per message sent.', format: (v) => fmtDec(v) },
  nightOwl: { title: 'The Night Owl', for: 'is up latest', formula: () => 'Share of their messages sent between 00:00 and 04:59.', format: pct },
  earlyBird: { title: 'The Early Bird', for: 'is up earliest', formula: () => 'Share of their messages sent between 05:00 and 08:59.', format: pct },
  questionMaster: { title: 'The Question Master', for: 'asks more questions', formula: () => 'Share of text messages containing a question mark.', format: pct },
  doubleTexter: {
    title: 'The Double Texter', for: 'sends more in a row',
    formula: () => 'Share of their turns with three or more messages before the other person replies.', format: pct,
  },
  laughTrack: {
    title: 'The Laugh Track', for: 'laughs in writing most',
    formula: () => 'Share of text messages containing haha, hehe, lol, lmao, rofl, xd or similar.', format: pct,
  },
  novelist: { title: 'The Novelist', for: 'wrote the single longest message', formula: () => 'Characters in their longest message.', format: (v) => `${plural(v, 'char')}` },
  linkSharer: { title: 'The Curator', for: 'shares more links', formula: () => 'Web links sent (http, https or www addresses).', format: fmtInt },
  editor: { title: 'The Editor', for: 'edits more after sending', formula: () => 'Messages marked “edited” in the export.', format: fmtInt },
  capsLock: {
    title: 'The Caps Lock', for: 'writes in capitals most',
    formula: () => 'Share of text messages written entirely in capital letters (at least four letters).', format: pct,
  },
};
