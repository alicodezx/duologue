import { affectionForms, greetingIn, laughForm, signoffIn, STOP_WORDS } from './lexicon';
import type { Feat } from './prepare';
import type { Pair, PersonVoice, Ranked, SessionInfo, Voices } from './types';
import { bump, isShouting, rank } from './vocabulary';

export const PHRASE_MAX_TOKENS = 40;

interface TokenInfo {
  content: boolean;
  laugh: string | null;
}

/** Per-token classification, cached: the same few thousand words repeat across a chat. */
function classifier(): (t: string) => TokenInfo {
  const cache = new Map<string, TokenInfo>();
  return (t) => {
    let info = cache.get(t);
    if (!info) {
      const laugh = laughForm(t);
      info = { laugh, content: laugh === null && t.length > 1 && !STOP_WORDS.has(t) && !/^\d+$/.test(t) };
      cache.set(t, info);
    }
    return info;
  };
}

/** Collapses phrases that are part of a longer phrase with nearly the same count. */
function dedupePhrases(ranked: Ranked): Ranked {
  return ranked.filter(([p, n]) => !ranked.some(([q, m]) => q !== p && q.length > p.length && q.includes(p) && m >= n * 0.8));
}

export function computeVoices(feats: Feat[], sessions: SessionInfo[]): Voices {
  const words: Pair<Map<string, number>> = [new Map(), new Map()];
  const all = new Map<string, number>();
  const phrases = new Map<string, number>();
  const laughForms: Pair<Map<string, number>> = [new Map(), new Map()];
  const affection: Pair<Map<string, number>> = [new Map(), new Map()];
  const greetings: Pair<Map<string, number>> = [new Map(), new Map()];
  const signoffs: Pair<Map<string, number>> = [new Map(), new Map()];
  const vocab: Pair<Set<string>> = [new Set(), new Set()];
  const tally = () => ({ questions: 0, exclaims: 0, caps: 0, laughs: 0, affection: 0 });
  const t: Pair<ReturnType<typeof tally>> = [tally(), tally()];
  const info = classifier();

  // Index of first/last message positions of each session (by parser index).
  const starts = new Set(sessions.map((s) => s.startIndex));
  const ends = new Set(sessions.map((s) => s.endIndex));

  for (const f of feats) {
    if (f.m.kind !== 'text') continue;
    const w = f.who;
    const text = f.m.text;
    if (text.includes('?')) t[w].questions++;
    if (text.includes('!')) t[w].exclaims++;
    if (isShouting(text)) t[w].caps++;

    let laughed = false;
    // Phrases come from conversational messages only; long pastes would otherwise dominate them.
    const phraseable = f.tokens.length <= PHRASE_MAX_TOKENS;
    for (let i = 0; i < f.tokens.length; i++) {
      const tok = f.tokens[i];
      vocab[w].add(tok);
      const ti = info(tok);
      if (ti.laugh) {
        laughed = true;
        bump(laughForms[w], ti.laugh);
      }
      if (ti.content) {
        bump(words[w], tok);
        bump(all, tok);
      }
      const next = f.tokens[i + 1];
      if (phraseable && next !== undefined && (ti.content || info(next).content)) {
        bump(phrases, `${tok} ${next}`);
        const third = f.tokens[i + 2];
        if (third !== undefined) bump(phrases, `${tok} ${next} ${third}`);
      }
    }
    if (laughed) t[w].laughs++;

    for (const a of affectionForms(f.tokens)) {
      bump(affection[w], a);
      t[w].affection++;
    }
    if (starts.has(f.m.i)) {
      const g = greetingIn(f.tokens);
      if (g) bump(greetings[w], g);
    }
    if (ends.has(f.m.i)) {
      const s = signoffIn(f.tokens);
      if (s) bump(signoffs[w], s);
    }
  }

  const person = (w: 0 | 1): PersonVoice => ({
    topWords: rank(words[w], 30),
    uniqueWords: vocab[w].size,
    ...t[w],
    laughForms: rank(laughForms[w], 6),
    affectionForms: rank(affection[w], 8),
    greetings: rank(greetings[w], 6),
    signoffs: rank(signoffs[w], 6),
  });

  return {
    people: [person(0), person(1)],
    topWords: rank(all, 40),
    topPhrases: dedupePhrases(rank(phrases, 60, 3)).slice(0, 20),
  };
}
