import { describe, expect, it } from 'vitest';
import { parseChat } from '@/features/parser/whatsappParser';
import { classifyBody } from '@/features/parser/messageTypes';
import { mediaType } from '@/features/parser/mediaType';

describe('placeholders in other languages', () => {
  it.each([
    ['<Multimedia omitido>', 'media'], ['<Mídia oculta>', 'media'], ['<Medien ausgeschlossen>', 'media'], ['<Médias omis>', 'media'],
    ['<Media omessi>', 'media'], ['<Media weggelaten>', 'media'], ['<Media tidak disertakan>', 'media'], ['<Medya dahil edilmedi>', 'media'],
    ['<Без медиафайлов>', 'media'],
    ['Se eliminó este mensaje.', 'deleted'], ['Eliminaste este mensaje.', 'deleted'], ['Esta mensagem foi apagada', 'deleted'],
    ['Diese Nachricht wurde gelöscht.', 'deleted'], ['Ce message a été supprimé', 'deleted'], ['Questo messaggio è stato eliminato', 'deleted'],
    ['Dit bericht is verwijderd', 'deleted'], ['Pesan ini telah dihapus', 'deleted'], ['Bu mesaj silindi', 'deleted'], ['Данное сообщение удалено', 'deleted'],
    ['imagen omitida', 'media'], ['Bild weggelassen', 'media'], ['image absente', 'media'], ['audio omesso', 'media'],
    ['IMG-20240115-WA0003.jpg (archivo adjunto)', 'media'], ['PTT-20240115-WA0004.opus (Datei angehängt)', 'media'],
    ['Juan.vcf (archivo adjunto)', 'contact'],
    ['Llamada perdida', 'call'], ['Verpasster Sprachanruf', 'call'], ['Appel vocal manqué', 'call'], ['Chamada de voz perdida', 'call'],
    ['ubicación: https://maps.google.com/?q=40.4,-3.7', 'location'], ['Standort: https://maps.google.com/?q=52.5,13.4', 'location'],
    ['ENCUESTA: ¿Pizza o sushi?', 'poll'],
    ['hola, ¿qué tal?', 'text'], ['Ich habe die Medien ausgeschlossen, sorry', 'text'],
  ])('%s → %s', (body, kind) => expect(classifyBody(body).kind).toBe(kind));

  it.each([
    ['nos vemos mañana <Se editó este mensaje.>', 'nos vemos mañana'],
    ['bis morgen <Diese Nachricht wurde bearbeitet.>', 'bis morgen'],
    ['à demain <Ce message a été modifié>', 'à demain'],
  ])('strips the edited marker: %s', (body, text) => {
    const c = classifyBody(body);
    expect(c.edited).toBe(true);
    expect(c.text.trim()).toBe(text);
  });

  it.each([
    ['imagen omitida', 'photo'], ['vídeo omitido', 'video'], ['audio omitido', 'voice'], ['Bild weggelassen', 'photo'],
    ['IMG-20240115-WA0003.jpg (archivo adjunto)', 'photo'], ['STK-20240115-WA0006.webp (fichier joint)', 'sticker'],
    ['<Multimedia omitido>', 'unknown'],
  ])('media type of %s is %s', (body, type) => expect(mediaType(body)).toBe(type));

  it('parses a Spanish Android export end to end', () => {
    const r = parseChat([
      '15/01/24, 9:05 p. m. - Los mensajes y las llamadas están cifrados de extremo a extremo. Nadie fuera de este chat puede leerlos.',
      '15/01/24, 9:05 p. m. - Ana: hola',
      '15/01/24, 9:06 p. m. - Luis: <Multimedia omitido>',
      '15/01/24, 9:07 p. m. - Ana: Se eliminó este mensaje.',
      '16/01/24, 8:00 a. m. - Luis: buenos días <Se editó este mensaje.>',
    ].join('\n'));
    if (!r.ok) throw new Error(r.detail);
    const kinds = r.messages.filter((m) => m.kind !== 'system').map((m) => m.kind);
    expect(kinds).toEqual(['text', 'media', 'deleted', 'text']);
    expect(r.messages.find((m) => m.text.startsWith('buenos'))?.edited).toBe(true);
  });

  it('treats a German iPhone encryption notice as a system line', () => {
    const r = parseChat([
      '[15.01.24, 21:05:33] Lena: ‎Nachrichten und Anrufe sind Ende-zu-Ende-verschlüsselt. Niemand außerhalb dieses Chats kann sie lesen.',
      '[15.01.24, 21:05:40] Lena: hallo',
      '[15.01.24, 21:06:00] Tom: ‎Bild weggelassen',
    ].join('\n'));
    if (!r.ok) throw new Error(r.detail);
    expect(r.messages.filter((m) => m.kind !== 'system').map((m) => m.kind)).toEqual(['text', 'media']);
  });
});
