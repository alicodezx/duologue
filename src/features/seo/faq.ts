/**
 * Questions people ask about analysing a WhatsApp chat, answered on the landing page. The same list
 * feeds the page's FAQPage structured data (scripts/prerender.mjs), so the two never disagree.
 * Each answer stands on its own, so a search engine or AI assistant can quote it in isolation.
 */
export interface FaqItem {
  q: string;
  /** Plain-text answer. Steps, when present, are shown as a numbered list after it. */
  a: string;
  steps?: { label: string; items: string[] }[];
}

export const FAQ: FaqItem[] = [
  {
    q: 'What is Duologue?',
    a: 'Duologue is a free WhatsApp chat analyzer for conversations between two people. Open a chat export and it shows who sends more messages, who replies faster, the hours and days you talk most, your favourite words and emoji, and a shareable recap. It runs entirely in your web browser.',
  },
  {
    q: 'Is Duologue free?',
    a: 'Yes. Duologue is free to use, needs no account or sign-up, and shows no ads. You can try it first with a made-up sample chat.',
  },
  {
    q: 'How do I export a WhatsApp chat?',
    a: 'Export the chat from WhatsApp on your phone, choosing Without media, then open the .txt file on this site. The steps differ slightly between Android and iPhone.',
    steps: [
      {
        label: 'Android',
        items: ['Open the chat in WhatsApp.', 'Tap ⋮ (top right), then More, then Export chat.', 'Choose Without media to get a single .txt file.', 'Save it or send it to yourself, then open it here.'],
      },
      {
        label: 'iPhone',
        items: ['Open the chat and tap the contact’s name at the top.', 'Scroll down and tap Export Chat.', 'Choose Without Media and save to Files.', 'Unzip the file in Files, then open the _chat.txt inside.'],
      },
    ],
  },
  {
    q: 'Is my WhatsApp chat uploaded anywhere?',
    a: 'No. The file is read and analysed inside your browser tab, and no message is ever sent to a server, an AI service or a third party. Closing the tab forgets the chat, unless you choose to save it on your own device.',
  },
  {
    q: 'Does it work with iPhone and Android exports?',
    a: 'Yes. Duologue reads WhatsApp exports from both iPhone and Android, in 12-hour and 24-hour time, with messages in any language. Deleted messages, media and missed calls are recognised in English, Spanish, Portuguese, German, French, Italian, Dutch, Indonesian, Turkish and Russian exports.',
  },
  {
    q: 'Can I analyse a WhatsApp group chat?',
    a: 'Yes, by comparing two people from it. Duologue is built for one-to-one conversations, so when you open a group export it asks which two members to compare and analyses the messages between them.',
  },
  {
    q: 'What does the analysis show?',
    a: 'Message and word counts per person, typical reply times, who starts and ends conversations, activity by hour, weekday and month, streaks and long silences, most used words, phrases and emoji, media by type, sixteen awards, milestones and a timeline. You can follow any word over time, compare one period with the one before, and compare two saved chats.',
  },
  {
    q: 'Can it count voice notes and photos for each person?',
    a: 'Yes, when the export says what each attachment was. iPhone exports and Android exports with media included label photos, voice notes, videos and stickers. Android exports made Without media write every attachment as “Media omitted”, so only the total per person is shown.',
  },
  {
    q: 'Can I share my results?',
    a: 'Yes. Story mode ends with a recap image you can save, copy or share, with names hidden unless you turn them on. You can also copy a link to the recap card. The link holds only the numbers on the card, never your messages.',
  },
];
