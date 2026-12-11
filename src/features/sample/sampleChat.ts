/**
 * A made-up conversation between two fictional people, Maya and Sam, written in Android export
 * format so it goes through the same parser and analysis as a real chat. Generated from a fixed
 * seed, so every visitor sees the same sample. Nothing here comes from a real conversation.
 */
import { SAMPLE_NAMES } from './sampleMeta';

export { SAMPLE_FILE, SAMPLE_NAMES } from './sampleMeta';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Small, fast, seedable PRNG (mulberry32).
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OPENERS = [
  ['morning ☀️', 'good morning', 'hey you', 'you up?', 'guess what', 'ok so', 'hiii', 'random question'],
  ['morning', 'hey', 'yo', 'you there?', 'quick one', 'hello hello', 'sooo', 'ok hear me out'],
];
const LINES = [
  [
    'did you see the sunset today', 'I need coffee before anything else', 'that playlist you sent is on repeat 🎧',
    'what are you doing this weekend?', 'I finally finished the book', 'the bus was 20 minutes late again',
    'can we get dumplings on friday?', 'my plant is thriving btw 🌱', 'I tried the recipe and it actually worked',
    'tell me about your day', 'work was a lot today', 'okay that is hilarious 😂', 'wait really??',
    'I miss the beach', 'should I cut my hair', 'we should plan a trip', 'what was that film called again?',
    'I am so tired lol', 'send me the photo!', 'how did the interview go?', 'you are ridiculous 😂',
    'I made pancakes 🥞', 'it is raining so hard here', 'remind me to call mum tomorrow', 'love that ❤️',
    'haha stop', 'that is so you', 'are you free later?', 'just got home', 'running late, sorry!',
  ],
  [
    'yeah', 'haha', 'nice', 'on my way', 'sounds good', 'lol', 'no way', 'same', 'ok',
    'friday works', 'just finished work', 'the gym was empty today 💪', 'cooking pasta again',
    'which one?', 'send it', 'I am outside', 'deal', 'sure', 'what time?', 'that was class',
    'you were right', 'I owe you one 🙏', 'brb', 'can not stop laughing 😂', 'yes!!', 'hmm maybe',
    'traffic is mad', 'good luck today 👍', 'proud of you', 'night night',
  ],
];
const LONG = [
  'Okay so here is the full story. I got to the station early for once, and of course the train was cancelled, so I walked to the other platform, met an old teacher of mine, and we ended up talking for half an hour about absolutely everything. Then I missed the second train too. Worth it though.',
  'I have been thinking about what you said yesterday and honestly you are right. I keep putting things off because I want them to be perfect, but a finished thing is better than a perfect plan. So I signed up for the pottery class. Starting next week. You have to come to the first show.',
  'Packing list for the trip: chargers, the good jacket, the snacks we forgot last time, sunscreen, the camera, two books (I will read one), and the little speaker. Anything I am missing? Also we should leave by eight if we want to beat the traffic.',
];
const NIGHT = ['still up?', 'can not sleep', 'thinking about tomorrow', 'go to sleep 😴', 'you go to sleep', 'one more episode'];
const CLOSERS = [['night ❤️', 'talk tomorrow', 'sleep well', 'bye for now'], ['night', 'later', 'gn 😴', 'bye']];
const EMOJI = [['😂', '❤️', '✨', '🥹', '😭'], ['😂', '👍', '🙏']];

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (t: number) => {
  const d = new Date(t);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

// Attachments use Android "Include media" file names, so the sample shows media by type.
// The type follows a fixed cycle, so the sample stays the same for every visitor.
const KINDS = ['IMG', 'PTT', 'IMG', 'STK', 'PTT', 'IMG', 'VID', 'PTT', 'STK', 'IMG'];
const EXT: Record<string, string> = { IMG: 'jpg', PTT: 'opus', STK: 'webp', VID: 'mp4' };

export function buildSampleChat(): string {
  let attached = 0;
  const attachment = (t: number) => {
    const kind = KINDS[attached % KINDS.length];
    const d = new Date(t);
    attached++;
    return `${kind}-${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-WA${String(attached).padStart(4, '0')}.${EXT[kind]} (file attached)`;
  };
  const r = rng(20240514);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const lines: string[] = [];
  const say = (t: number, w: 0 | 1, text: string) => lines.push(`${stamp(t)} - ${SAMPLE_NAMES[w]}: ${text}`);

  const start = Date.UTC(2024, 4, 14);
  const days = 430;
  const silenceFrom = 238; // a twelve-day quiet stretch
  for (let day = 0; day < days; day++) {
    if (day >= silenceFrom && day < silenceFrom + 12) continue;
    const month = Math.floor(day / 30.4);
    // Busier stretches: the first months, a summer trip, and the run-up to the end of year.
    const busy = month < 2 ? 1.5 : month === 3 ? 1.9 : month === 7 ? 1.6 : month >= 11 && month <= 12 ? 1.4 : 0.8;
    const streak = day >= 92 && day <= 150; // a run of days that all have messages
    if (!streak && r() < 0.13 / busy) continue;

    const sessions = 1 + Math.floor(r() * 2.2 * busy);
    let t = Date.UTC(2024, 4, 14) + day * DAY;
    const hours = Array.from({ length: sessions }, () => {
      const x = r();
      return x < 0.12 ? 7 + r() * 2 : x < 0.42 ? 12 + r() * 3 : x < 0.8 ? 19 + r() * 3.5 : 22.5 + r() * 2.2;
    }).sort((a, b) => a - b);

    for (const h of hours) {
      t = Math.max(t, start + day * DAY + h * HOUR);
      let who: 0 | 1 = r() < 0.56 ? 0 : 1; // Maya starts a little more often
      say(t, who, pick(OPENERS[who]));
      const length = 6 + Math.floor(r() * 26 * busy);
      for (let k = 0; k < length; k++) {
        const switching = r() < (who === 0 ? 0.62 : 0.72); // Maya double-texts more
        const next: 0 | 1 = switching ? (who === 0 ? 1 : 0) : who;
        // Sam answers faster; Maya sometimes takes a while.
        const base = next === 1 ? 0.6 : 1.1;
        const slow = r() < (next === 0 ? 0.08 : 0.04) ? 20 + r() * 70 : 0;
        t += (switching ? base + r() * 3 + slow : 0.2 + r()) * MIN;
        who = next;
        const late = new Date(t).getUTCHours() < 4;
        const x = r();
        let text =
          late && x < 0.3 ? pick(NIGHT)
          : x < 0.035 ? attachment(t)
          : who === 0 && x < 0.045 ? pick(LONG)
          : x < 0.06 ? `https://example.com/${pick(['recipe', 'trip', 'song', 'article'])}`
          : pick(LINES[who]);
        if (!text.endsWith('(file attached)') && !text.startsWith('http') && r() < (who === 0 ? 0.16 : 0.07)) text += ' ' + pick(EMOJI[who]);
        if (r() < 0.01) text = 'This message was deleted';
        say(t, who, text);
      }
      if (r() < 0.5) {
        t += (1 + r() * 4) * MIN;
        say(t, who, pick(CLOSERS[who]));
      }
    }
  }
  return lines.join('\n');
}
