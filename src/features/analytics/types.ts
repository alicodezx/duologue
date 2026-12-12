import type { MessageKind } from '../parser/messageTypes';
import type { MediaType } from '../parser/mediaType';

/** Index of a participant in the analysed pair. */
export type Who = 0 | 1;
export type Pair<T> = [T, T];

export interface AnalyseOptions {
  /** A gap at least this long between two messages starts a new conversation session. */
  sessionGapMs: number;
}

export interface PersonOverview {
  name: string;
  messages: number;
  textMessages: number;
  words: number;
  chars: number;
  media: number;
  /** Media by kind, as far as the export says; 'unknown' when it doesn't (Android "Without media"). */
  mediaTypes: Partial<Record<MediaType, number>>;
  deleted: number;
  edited: number;
  links: number;
  activeDays: number;
  avgWords: number;
  avgChars: number;
  /** Parser index (`Message.i`) of this person's longest text message, by characters. */
  longestIndex: number | null;
  longestChars: number;
}

export interface Overview {
  totalMessages: number;
  totalWords: number;
  totalChars: number;
  activeDays: number;
  /** Calendar days from first to last message, inclusive. */
  spanDays: number;
  avgPerActiveDay: number;
  avgPerCalendarDay: number;
  avgWordsPerMessage: number;
  firstIndex: number;
  lastIndex: number;
  longestIndex: number | null;
  kinds: Partial<Record<MessageKind, number>>;
}

export interface DayCount {
  /** Days since 1970-01-01 in exported wall-clock time. */
  day: number;
  counts: Pair<number>;
  total: number;
}

export interface PeriodCount {
  /** 'YYYY-MM' or 'YYYY'. */
  key: string;
  counts: Pair<number>;
  words: Pair<number>;
}

export interface Silence {
  from: number;
  to: number;
  fromIndex: number;
  toIndex: number;
}

export interface Streak {
  startDay: number;
  endDay: number;
  length: number;
}

export interface Rhythm {
  hourly: Pair<number>[];
  /** Index 0 = Monday. */
  weekday: Pair<number>[];
  /** [weekday Monday-first][hour] total messages. */
  grid: number[][];
  daily: DayCount[];
  monthly: PeriodCount[];
  yearly: PeriodCount[];
  topDays: DayCount[];
  /** Longest gaps between consecutive messages, largest first (max 10). */
  silences: Silence[];
  longestStreak: Streak | null;
}

export interface SessionInfo {
  startIndex: number;
  endIndex: number;
  start: number;
  end: number;
  messages: number;
  counts: Pair<number>;
  starter: Who;
  closer: Who;
  /** Messages sent between 00:00 and 04:59. */
  nightMessages: number;
}

export interface Sessions {
  count: number;
  initiated: Pair<number>;
  lastWord: Pair<number>;
  avgMessages: number;
  medianMessages: number;
  longestByMessages: SessionInfo[];
  longestByDuration: SessionInfo | null;
  latestNight: SessionInfo | null;
}

export interface ReplyEvent {
  ms: number;
  /** Parser index of the reply message. */
  index: number;
}

export interface PersonReplies {
  count: number;
  mean: number;
  median: number;
  p90: number;
  fastest: ReplyEvent | null;
  slowest: ReplyEvent | null;
  histogram: number[];
  turns: number;
  /** Turns with 2+ messages. */
  multiTurns: number;
  /** Turns with 3+ messages. */
  bigTurns: number;
  avgTurnSize: number;
  /** Share of in-session replies that took longer than an hour. */
  slowShare: number;
}

export interface Replies {
  people: Pair<PersonReplies>;
  /** Histogram bucket upper bounds in ms, last bucket open-ended. */
  bins: number[];
  /** All handovers (the other person speaks next), session gap ignored. */
  handovers: number;
  within: { limitMs: number; count: number; counts: Pair<number> }[];
}

export type Ranked = [string, number][];

export interface PersonVoice {
  topWords: Ranked;
  uniqueWords: number;
  questions: number;
  exclaims: number;
  caps: number;
  laughs: number;
  laughForms: Ranked;
  affection: number;
  affectionForms: Ranked;
  greetings: Ranked;
  signoffs: Ranked;
}

export interface Voices {
  people: Pair<PersonVoice>;
  topWords: Ranked;
  /** Top words including stop words, for search suggestions. */
  topPhrases: Ranked;
}

export interface PersonEmoji {
  total: number;
  messagesWithEmoji: number;
  top: Ranked;
}

export interface EmojiStats {
  people: Pair<PersonEmoji>;
  top: Ranked;
  combos: [[string, string], number][];
  /** Emoji count per month aligned with rhythm.monthly. */
  monthly: Pair<number>[];
  topLaugh: [string, number] | null;
  topHeart: [string, number] | null;
}

export type AwardId =
  | 'chatterbox'
  | 'essayist'
  | 'speedster'
  | 'ghost'
  | 'initiator'
  | 'lastWord'
  | 'emoji'
  | 'nightOwl'
  | 'earlyBird'
  | 'questionMaster'
  | 'doubleTexter'
  | 'laughTrack'
  | 'novelist'
  | 'linkSharer'
  | 'editor'
  | 'capsLock';

export interface Award {
  id: AwardId;
  /** null = within 2% of each other. */
  winner: Who | null;
  values: Pair<number>;
  /** Whether a lower value wins. */
  lowerWins: boolean;
}

export type TimelineEventType =
  | 'first'
  | 'last'
  | 'peakDay'
  | 'peakMonth'
  | 'longSession'
  | 'silence'
  | 'surge'
  | 'slump'
  | 'streak'
  | 'milestone'
  | 'anniversary';

export interface TimelineEvent {
  type: TimelineEventType;
  start: number;
  end: number;
  /** Primary number for the event: messages, days, or ratio. */
  value: number;
  /** Parser index to open in the message explorer, when it is a single message. */
  index?: number;
}

export interface PersonWaiting {
  /** Messages sent after waiting FOLLOW_UP_MS or more with no reply in between. */
  followUps: number;
  /** Share of this person's turns that contain at least one follow-up. */
  followUpShare: number;
  /** The longest wait before following up; index is the follow-up message. */
  longestFollowUp: ReplyEvent | null;
  /** Longest waits for the other person to reply, longest first; index is the reply. */
  longestWaits: ReplyEvent[];
  /** Typical wait for the other person's next message, at any length. */
  medianWait: number;
}

export interface Waiting {
  followUpMs: number;
  people: Pair<PersonWaiting>;
}

/** Monthly series aligned with rhythm.monthly. */
export interface Trends {
  /** Typical in-conversation reply time; null when a month has fewer than 3 replies. */
  replyMedian: Pair<number | null>[];
  replyCount: Pair<number>[];
  /** Conversations each person started. */
  starts: Pair<number>[];
  followUps: Pair<number>[];
}

export interface Analysis {
  names: Pair<string>;
  options: AnalyseOptions;
  people: Pair<PersonOverview>;
  overview: Overview;
  rhythm: Rhythm;
  sessions: Sessions;
  replies: Replies;
  voices: Voices;
  emoji: EmojiStats;
  awards: Award[];
  timeline: TimelineEvent[];
  waiting: Waiting;
  trends: Trends;
}
