import { describe, expect, it } from 'vitest';
import { detectDateOrder } from '@/features/parser/dateDetection';
import { matchHeader } from '@/features/parser/formats';
import { classifyBody } from '@/features/parser/messageTypes';

describe('detectDateOrder', () => {
  it('is certain DMY when the first field exceeds 12', () => {
    expect(detectDateOrder([[13, 1, 24]])).toEqual({ order: 'DMY', confidence: 'certain' });
  });
  it('is certain MDY when the second field exceeds 12', () => {
    expect(detectDateOrder([[1, 13, 24]])).toEqual({ order: 'MDY', confidence: 'certain' });
  });
  it('detects YMD when the first field is a 4-digit year', () => {
    expect(detectDateOrder([[2024, 1, 5]]).order).toBe('YMD');
  });
  it('infers MDY from chronology when all values are <= 12', () => {
    // read as MDY: Jan 2, Jan 3, Feb 1, Mar 1 -> ascending. As DMY: Feb 1, Mar 1, Jan 2, Jan 3 -> goes backwards
    const t: [number, number, number][] = [[1, 2, 24], [1, 3, 24], [2, 1, 24], [3, 1, 24]];
    expect(detectDateOrder(t)).toEqual({ order: 'MDY', confidence: 'inferred' });
  });
  it('infers DMY from chronology when all values are <= 12', () => {
    const t: [number, number, number][] = [[2, 1, 24], [3, 1, 24], [1, 2, 24], [1, 3, 24]];
    expect(detectDateOrder(t)).toEqual({ order: 'DMY', confidence: 'inferred' });
  });
  it('is ambiguous for a single date that reads both ways', () => {
    expect(detectDateOrder([[3, 4, 24]]).confidence).toBe('ambiguous');
  });
  it('is certain when every date has equal day and month (order irrelevant)', () => {
    expect(detectDateOrder([[5, 5, 24]]).confidence).toBe('certain');
  });
});

describe('matchHeader', () => {
  it('matches Android 12h with narrow no-break space', () => {
    const h = matchHeader('9/10/24, 10:34\u202FPM - Preet: Kidhar?');
    expect(h).toMatchObject({ a: 9, b: 10, c: 24, hour: 10, minute: 34, ampm: 'PM', rest: 'Preet: Kidhar?', style: 'android' });
  });
  it('matches Android 24h with dots', () => {
    expect(matchHeader('15.01.2024, 21:05 - A B: hi')).toMatchObject({ a: 15, b: 1, c: 2024, hour: 21, ampm: null, rest: 'A B: hi' });
  });
  it('matches iOS bracket format with seconds and LRM', () => {
    expect(matchHeader('\u200E[15/01/2024, 21:05:33] Sam: hey')).toMatchObject({ a: 15, hour: 21, second: 33, rest: 'Sam: hey', style: 'ios' });
  });
  it('matches lowercase locale am/pm variants', () => {
    expect(matchHeader('1/2/24, 9:05 p. m. - X: y')).toMatchObject({ ampm: 'PM', hour: 9 });
  });
  it('does not match a continuation line containing a time', () => {
    expect(matchHeader('PF Monday 28 Oct 11:30 to 1:00')).toBeNull();
    expect(matchHeader('12:30 - note: buy milk')).toBeNull();
  });
});

describe('classifyBody', () => {
  it.each([
    ['<Media omitted>', 'media'],
    ['image omitted', 'media'],
    ['\u200E<attached: 00001-PHOTO.jpg>', 'media'],
    ['This message was deleted', 'deleted'],
    ['You deleted this message', 'deleted'],
    ['\u200EThis message was deleted.', 'deleted'],
    ['', 'empty'],
    ['Taha Shaikh.vcf (file attached)', 'contact'],
    ['<View once voice message omitted>', 'viewOnce'],
    ['location: https://maps.google.com/?q=1,2', 'location'],
    ['POLL:\nLunch?', 'poll'],
    ['Missed voice call', 'call'],
    ['hello there', 'text'],
  ])('%j is %s', (body, kind) => {
    expect(classifyBody(body).kind).toBe(kind);
  });
  it('strips the edited marker and flags it', () => {
    expect(classifyBody('hi <This message was edited>')).toEqual({ kind: 'text', edited: true, text: 'hi' });
  });
});
