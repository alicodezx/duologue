/**
 * What kind of attachment a media placeholder stands for, as far as the export says.
 *
 * - iPhone "without media": "image omitted", "audio omitted", "sticker omitted", …
 * - iPhone "with media": "<attached: 00000012-PHOTO-2024-01-15-21-05-33.jpg>"
 * - Android "with media": "PTT-20240115-WA0003.opus (file attached)" (PTT = voice note), IMG-, VID-, STK-, …
 * - Android "without media": "<Media omitted>" for everything, so the type is unknown.
 */
export type MediaType = 'photo' | 'video' | 'voice' | 'sticker' | 'gif' | 'document' | 'videoNote' | 'viewOnce' | 'unknown';

/** Display order and labels. */
export const MEDIA_TYPES: [MediaType, string][] = [
  ['photo', 'Photos'],
  ['video', 'Videos'],
  ['voice', 'Voice notes and audio'],
  ['sticker', 'Stickers'],
  ['gif', 'GIFs'],
  ['document', 'Documents'],
  ['videoNote', 'Video notes'],
  ['viewOnce', 'View once'],
];

const OMITTED: Record<string, MediaType> = {
  image: 'photo', video: 'video', audio: 'voice', 'voice message': 'voice', sticker: 'sticker', gif: 'gif', document: 'document',
};
const IOS_TAG: Record<string, MediaType> = { PHOTO: 'photo', VIDEO: 'video', AUDIO: 'voice', STICKER: 'sticker', GIF: 'gif' };
const ANDROID_PREFIX: Record<string, MediaType> = { IMG: 'photo', VID: 'video', PTT: 'voice', AUD: 'voice', STK: 'sticker', DOC: 'document' };

function byExtension(name: string): MediaType {
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
  if (['jpg', 'jpeg', 'png', 'heic', 'heif'].includes(ext)) return 'photo';
  if (ext === 'webp') return 'sticker';
  if (['mp4', 'mov', '3gp', 'mkv', 'webm'].includes(ext)) return 'video';
  if (ext === 'gif') return 'gif';
  if (['opus', 'ogg', 'm4a', 'mp3', 'aac', 'wav', 'amr'].includes(ext)) return 'voice';
  if (ext) return 'document';
  return 'unknown';
}

/** Classifies a media or view-once placeholder. Call only for messages of those kinds. */
export function mediaType(body: string): MediaType {
  const t = body.trim();
  if (/^<View once [^>]* omitted>$/i.test(t)) return 'viewOnce';
  if (/^<Video note omitted>$/i.test(t)) return 'videoNote';
  const omitted = t.match(/^(image|video|audio|sticker|GIF|document|voice message) omitted$/i);
  if (omitted) return OMITTED[omitted[1].toLowerCase()];
  const attached = t.match(/^<attached: ([^>]+)>$/i);
  if (attached) {
    const tag = attached[1].match(/^\d+-(PHOTO|VIDEO|AUDIO|STICKER|GIF)-/i)?.[1].toUpperCase();
    return tag ? IOS_TAG[tag] : byExtension(attached[1]);
  }
  const file = t.match(/^(.+?) \(file attached\)$/i);
  if (file) {
    const prefix = file[1].match(/^(IMG|VID|PTT|AUD|STK|DOC)-\d{8}-WA\d+/i)?.[1].toUpperCase();
    return prefix ? ANDROID_PREFIX[prefix] : byExtension(file[1]);
  }
  return 'unknown';
}
