// Word lists for lightweight, transparent text statistics. They count words; they never interpret.
// Coverage: English plus common romanised Urdu/Hindi and a few Spanish/Portuguese/French function words.

const EN = `a about above after again against all am an and any are aren't as at be because been before being below
between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from
further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's
i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only
or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that
that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to
too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while
who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves
im u ur ok okay okk ya yeah yes yep no nope oh ah just like also get got will one now know think go going really well
dont cant didnt doesnt isnt wont thats whats ive id ill youre theyre`;

const UR_HI = `hai hain ha hy he hey ka ki ke ko se mein mai main mn me mujhe mujh tu tum tujhe ap aap apko aapko nahi nai nhi na
to toh bhi b kya kia kyun kyu kyon ye yeh wo woh vo or aur hi hu hun hoon ho tha thi the thy kr kar krna karna krne karne
kro karo kiya kia raha rha rahi rhi rahe rhe ga gi ge gya gaya gyi gayi ab abhi phir fir par pe sab kuch koi mera meri mere
tera teri tere apna apni apne han haan hn hmm hm g ji jo jab tab kab yahan wahan idhar udhar is us in un isko usko unko
iska uska bas bs acha acha achha ok sahi ni lekin magar sath saath liye lye wala wali wale k`;

const ES_PT_FR = `que de el la los las un una y en es por con para lo se del al le les et est pas pour qui dans ce il elle je tu
nous vous ils mais ou não nao um uma com os eu voce você ele ela isso`;

export const STOP_WORDS: ReadonlySet<string> = new Set(`${EN} ${UR_HI} ${ES_PT_FR}`.split(/\s+/).filter(Boolean));

/** Laughter spelled out: haha, hehe, lol, lmao, rofl, xd, jaja, kkkk. Single "ha" is excluded (it means "yes" in Urdu/Hindi). */
const LAUGH = /^(?:a?h+a+h+a+[ha]*|h+e+h+e+[he]*|h+i+h+i+[hi]*|l+o+l+[ol]*|lmf?a+o+|rofl+|x+d+|j+a+j+a+[ja]*|k{4,})$/;

export function laughForm(token: string): string | null {
  if (!LAUGH.test(token)) return null;
  if (token.startsWith('lmf') || token.startsWith('lma')) return 'lmao';
  if (token.startsWith('l')) return 'lol';
  if (token.startsWith('rofl')) return 'rofl';
  if (token.startsWith('x')) return 'xd';
  if (token.startsWith('j')) return 'jaja';
  if (token.startsWith('k')) return 'kkkk';
  if (/^h+e/.test(token)) return 'hehe';
  if (/^h+i/.test(token)) return 'hihi';
  return 'haha';
}

const AFFECTION = new Set(
  `love luv jaan jani jaani jaanu janu babe baby bby bae sweetheart sweetie honey darling dear cutie pyar pyaar mohabbat
  habibi habibti amor cariño mi amor chéri chérie schatz ily ilu xoxo`.split(/\s+/).filter(Boolean),
);

/** Returns affectionate forms in a token list ("love you" and "miss you" counted as phrases). */
export function affectionForms(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = tokens[i + 1];
    if ((t === 'love' || t === 'luv') && (next === 'you' || next === 'u' || next === 'ya')) {
      out.push('love you');
      i++;
    } else if (t === 'miss' && (next === 'you' || next === 'u')) {
      out.push('miss you');
      i++;
    } else if (AFFECTION.has(t)) out.push(t === 'luv' ? 'love' : t);
  }
  return out;
}

const squeeze = (t: string) => t.replace(/(.)\1+/g, '$1');

const GREETING_PHRASES: [string[], string][] = [
  [['good', 'morning'], 'good morning'],
  [['good', 'afternoon'], 'good afternoon'],
  [['good', 'evening'], 'good evening'],
  [['assalam', 'o', 'alaikum'], 'assalam o alaikum'],
  [['assalamu', 'alaikum'], 'assalam o alaikum'],
  [['as', 'salam', 'alaikum'], 'assalam o alaikum'],
];
const GREETING_WORDS: Record<string, string> = {
  hi: 'hi', helo: 'hello', hello: 'hello', hey: 'hey', heya: 'hey', hiya: 'hi', yo: 'yo', sup: 'sup', wassup: 'sup',
  gm: 'gm', morning: 'morning', salam: 'salam', salam0: 'salam', slam: 'salam', aoa: 'aoa', asalam: 'salam',
  assalam: 'salam', assalamualaikum: 'assalam o alaikum', asalamualaikum: 'assalam o alaikum', namaste: 'namaste',
  hola: 'hola', bonjour: 'bonjour', salut: 'salut', oi: 'oi', ola: 'olá', olá: 'olá',
};

/** Greeting at the very start of a message, if any. */
export function greetingIn(tokens: string[]): string | null {
  for (const [phrase, name] of GREETING_PHRASES) {
    if (phrase.every((p, i) => tokens[i] === p)) return name;
  }
  if (!tokens.length) return null;
  const first = tokens[0];
  return GREETING_WORDS[first] ?? GREETING_WORDS[squeeze(first)] ?? null;
}

const SIGNOFF_PHRASES: [string[], string][] = [
  [['good', 'night'], 'good night'],
  [['take', 'care'], 'take care'],
  [['see', 'you'], 'see you'],
  [['see', 'ya'], 'see you'],
  [['talk', 'later'], 'talk later'],
  [['sweet', 'dreams'], 'sweet dreams'],
  [['allah', 'hafiz'], 'allah hafiz'],
  [['khuda', 'hafiz'], 'khuda hafiz'],
];
const SIGNOFF_WORDS: Record<string, string> = {
  gn: 'gn', gnight: 'good night', goodnight: 'good night', night: 'night', nite: 'night', bye: 'bye', by: 'bye',
  byebye: 'bye', tc: 'tc', ttyl: 'ttyl', cya: 'see you', later: 'later', laters: 'later', kh: 'kh', ah: 'ah', sd: 'sweet dreams',
  ciao: 'ciao', adios: 'adiós', tchau: 'tchau',
};

/** Sign-off in a short message (8 words or fewer), if any. */
export function signoffIn(tokens: string[]): string | null {
  if (!tokens.length || tokens.length > 8) return null;
  for (let i = 0; i < tokens.length; i++) {
    for (const [phrase, name] of SIGNOFF_PHRASES) {
      if (phrase.every((p, j) => tokens[i + j] === p)) return name;
    }
  }
  for (const t of tokens) {
    const hit = SIGNOFF_WORDS[t] ?? SIGNOFF_WORDS[squeeze(t)];
    // "ah" and "by" are too ambiguous unless they are the whole message.
    if (hit && ((t !== 'ah' && t !== 'by') || tokens.length === 1)) return hit;
  }
  return null;
}

export const LAUGH_EMOJI = new Set(['😂', '🤣', '😹', '😆', '😅', '😄', '😁', '😃', '😀']);
export const HEART_EMOJI = new Set([
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '🩷', '🩵', '🩶', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟',
  '❣️', '♥️', '❤️\u200D🔥', '❤️\u200D🩹',
]);
