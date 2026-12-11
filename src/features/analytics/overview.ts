import type { MessageKind } from '../parser/messageTypes';
import { mediaType } from '../parser/mediaType';
import type { Feat } from './prepare';
import type { Overview, Pair, PersonOverview } from './types';
import { countLinks } from './vocabulary';

function emptyPerson(name: string): PersonOverview {
  return {
    name, messages: 0, textMessages: 0, words: 0, chars: 0, media: 0, mediaTypes: {}, deleted: 0, edited: 0, links: 0,
    activeDays: 0, avgWords: 0, avgChars: 0, longestIndex: null, longestChars: 0,
  };
}

export function computeOverview(feats: Feat[], names: Pair<string>): { people: Pair<PersonOverview>; overview: Overview } {
  const people: Pair<PersonOverview> = [emptyPerson(names[0]), emptyPerson(names[1])];
  const days: Pair<Set<number>> = [new Set(), new Set()];
  const allDays = new Set<number>();
  const kinds: Partial<Record<MessageKind, number>> = {};

  for (const f of feats) {
    const p = people[f.who];
    p.messages++;
    kinds[f.m.kind] = (kinds[f.m.kind] ?? 0) + 1;
    days[f.who].add(f.day);
    allDays.add(f.day);
    if (f.m.edited) p.edited++;
    if (f.m.kind === 'media' || f.m.kind === 'viewOnce') {
      p.media++;
      const t = mediaType(f.m.text);
      p.mediaTypes[t] = (p.mediaTypes[t] ?? 0) + 1;
    }
    else if (f.m.kind === 'deleted') p.deleted++;
    else if (f.m.kind === 'text') {
      p.textMessages++;
      p.words += f.tokens.length;
      p.chars += f.chars;
      p.links += countLinks(f.m.text);
      if (f.chars > p.longestChars) {
        p.longestChars = f.chars;
        p.longestIndex = f.m.i;
      }
    }
  }

  for (const w of [0, 1] as const) {
    const p = people[w];
    p.activeDays = days[w].size;
    p.avgWords = p.textMessages ? p.words / p.textMessages : 0;
    p.avgChars = p.textMessages ? p.chars / p.textMessages : 0;
  }

  const total = feats.length;
  const totalWords = people[0].words + people[1].words;
  const textTotal = people[0].textMessages + people[1].textMessages;
  const first = feats[0];
  const last = feats[feats.length - 1];
  const spanDays = total ? last.day - first.day + 1 : 0;
  const longest = people[0].longestChars >= people[1].longestChars ? people[0] : people[1];

  return {
    people,
    overview: {
      totalMessages: total,
      totalWords,
      totalChars: people[0].chars + people[1].chars,
      activeDays: allDays.size,
      spanDays,
      avgPerActiveDay: allDays.size ? total / allDays.size : 0,
      avgPerCalendarDay: spanDays ? total / spanDays : 0,
      avgWordsPerMessage: textTotal ? totalWords / textTotal : 0,
      firstIndex: first?.m.i ?? 0,
      lastIndex: last?.m.i ?? 0,
      longestIndex: longest.longestIndex,
      kinds,
    },
  };
}
