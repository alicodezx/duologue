import { describe, expect, it } from 'vitest';
import { parseChat } from '@/features/parser/whatsappParser';
import { analyse } from '@/features/analytics';
import { mediaType } from '@/features/parser/mediaType';

describe('mediaType', () => {
  it.each([
    ['<Media omitted>', 'unknown'],
    ['image omitted', 'photo'], ['video omitted', 'video'], ['audio omitted', 'voice'], ['sticker omitted', 'sticker'],
    ['GIF omitted', 'gif'], ['document omitted', 'document'], ['voice message omitted', 'voice'],
    ['<attached: 00000012-PHOTO-2024-01-15-21-05-33.jpg>', 'photo'],
    ['<attached: 00000013-AUDIO-2024-01-15-21-06-01.opus>', 'voice'],
    ['<attached: 00000014-STICKER-2024-01-15-21-07-00.webp>', 'sticker'],
    ['<attached: 00000015-Invoice March.pdf>', 'document'],
    ['IMG-20240115-WA0003.jpg (file attached)', 'photo'],
    ['PTT-20240115-WA0004.opus (file attached)', 'voice'],
    ['VID-20240115-WA0005.mp4 (file attached)', 'video'],
    ['STK-20240115-WA0006.webp (file attached)', 'sticker'],
    ['DOC-20240115-WA0007.pdf (file attached)', 'document'],
    ['holiday plan.pdf (file attached)', 'document'],
    ['<Video note omitted>', 'videoNote'],
    ['<View once voice message omitted>', 'viewOnce'],
  ])('%s → %s', (body, type) => expect(mediaType(body)).toBe(type));
});

describe('media counted per person', () => {
  it('splits an iPhone export by type and keeps unknowns apart', () => {
    const r = parseChat([
      '[15/01/2024, 21:05:33] Ann: ‎image omitted',
      '[15/01/2024, 21:05:40] Bob: ‎audio omitted',
      '[15/01/2024, 21:05:50] Bob: ‎audio omitted',
      '[16/01/2024, 09:00:00] Ann: ‎sticker omitted',
      '[16/01/2024, 09:01:00] Bob: hi',
      '[16/01/2024, 09:02:00] Ann: <Media omitted>',
    ].join('\n'));
    if (!r.ok) throw new Error(r.detail);
    const a = analyse(r.messages, ['Ann', 'Bob'], { sessionGapMs: 6 * 3_600_000 });
    expect(a.people[0].mediaTypes).toEqual({ photo: 1, sticker: 1, unknown: 1 });
    expect(a.people[1].mediaTypes).toEqual({ voice: 2 });
    expect(a.people[0].media).toBe(3);
  });
});
