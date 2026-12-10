export type MessageKind =
  | 'text'
  | 'media'
  | 'deleted'
  | 'viewOnce'
  | 'contact'
  | 'location'
  | 'poll'
  | 'call'
  | 'empty'
  | 'system';

export interface ClassifiedBody {
  kind: MessageKind;
  edited: boolean;
  /** Body with the edited marker and directional marks removed. */
  text: string;
}

const DIRECTIONAL = /[\u200E\u200F\u202A-\u202E]/g;
const EDITED = /\s*<This message was edited>\s*$/i;

const MEDIA: RegExp[] = [
  /^<Media omitted>$/i,
  /^(image|video|audio|sticker|GIF|document|voice message) omitted$/i,
  /^<attached: [^>]+>$/i,
  /^<Video note omitted>$/i,
];
const DELETED: RegExp[] = [
  /^This message was deleted\.?$/i,
  /^You deleted this message\.?$/i,
  /^This message was deleted by admin/i,
];

/** Classifies a message body using English WhatsApp placeholder conventions. */
export function classifyBody(raw: string): ClassifiedBody {
  let text = raw.replace(DIRECTIONAL, '');
  const edited = EDITED.test(text);
  if (edited) text = text.replace(EDITED, '');
  const trimmed = text.trim();

  let kind: MessageKind = 'text';
  if (trimmed === '' || trimmed === 'null') kind = 'empty';
  else if (DELETED.some((r) => r.test(trimmed))) kind = 'deleted';
  else if (/^<View once [^>]* omitted>$/i.test(trimmed)) kind = 'viewOnce';
  else if (/\.vcf \(file attached\)$/i.test(trimmed) || /^Contact card omitted$/i.test(trimmed)) kind = 'contact';
  else if (MEDIA.some((r) => r.test(trimmed)) || /\(file attached\)$/i.test(trimmed)) kind = 'media';
  else if (/^location: https?:\/\//i.test(trimmed) || /^Live location shared/i.test(trimmed)) kind = 'location';
  else if (/^POLL:/.test(trimmed)) kind = 'poll';
  else if (/^Missed (voice|video|group voice|group video) call/i.test(trimmed)) kind = 'call';

  return { kind, edited, text: kind === 'text' ? text : trimmed };
}

/** Phrases that mark a line as a WhatsApp system event even when it carries a sender prefix (iOS). */
export const SYSTEM_PHRASES: RegExp[] = [
  /^Messages and calls are end-to-end encrypted/i,
  /^Messages to this (chat|group) are now secured/i,
  /^Your security code with .+ changed/i,
  /^.+'s security code changed/i,
  /changed (the|this) group('s)? (subject|description|icon|settings)/i,
  /^(You|.+) (created|left|joined|added|removed) /i,
  /changed their phone number/i,
  /^(You|.+) pinned a message\.?$/i,
  /^(You )?(blocked|unblocked) this (person|contact|business)/i,
  /^This chat is with a business account/i,
  /^Disappearing messages (were|are) /i,
  /turned (on|off) disappearing messages/i,
  /changed the subject from/i,
  /^Waiting for this message/i,
];

export function isSystemText(s: string): boolean {
  const t = s.replace(DIRECTIONAL, '').trim();
  return SYSTEM_PHRASES.some((r) => r.test(t));
}
