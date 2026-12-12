import type { Message } from '../parser/whatsappParser';
import { computeAwards } from './awards';
import { computeEmojiStats } from './emojis';
import { computeRhythm } from './messaging';
import { computeOverview } from './overview';
import { prepare } from './prepare';
import { computeReplies } from './responseTimes';
import { segment, summariseSessions } from './sessions';
import { computeTimeline } from './timeline';
import type { AnalyseOptions, Analysis, Pair } from './types';
import { computeVoices } from './voices';
import { computeTrends, computeWaiting } from './waiting';

export type * from './types';

export type AnalysisStage = 'patterns' | 'replies' | 'words' | 'story';

/** Single entry point: every statistic in the app is derived here, once, from parsed messages. */
export function analyse(
  messages: Message[],
  names: Pair<string>,
  options: AnalyseOptions,
  onStage: (stage: AnalysisStage) => void = () => {},
): Analysis {
  onStage('patterns');
  const feats = prepare(messages, names);
  const { people, overview } = computeOverview(feats, names);
  const rhythm = computeRhythm(feats);
  onStage('replies');
  const seg = segment(feats, options.sessionGapMs);
  const sessions = summariseSessions(seg.sessions);
  const replies = computeReplies(feats, seg.turns);
  const waiting = computeWaiting(feats);
  const trends = computeTrends(feats, seg, rhythm.monthly);
  onStage('words');
  const voices = computeVoices(feats, seg.sessions);
  const emoji = computeEmojiStats(feats, rhythm.monthly);
  onStage('story');
  const awards = computeAwards({ feats, people, sessions, replies, voices, emoji });
  const timeline = computeTimeline(feats, rhythm, sessions);
  return { names, options, people, overview, rhythm, sessions, replies, voices, emoji, awards, timeline, waiting, trends };
}
