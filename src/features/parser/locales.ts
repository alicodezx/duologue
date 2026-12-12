/**
 * WhatsApp writes placeholders ("Media omitted", "This message was deleted", …) in the language of
 * the phone that exported the chat. These tables cover English plus Spanish, Portuguese, German,
 * French, Italian, Dutch, Indonesian, Turkish and Russian. Where wording varies between app
 * versions, patterns key on the distinctive word (media, edited, end-to-end) rather than the
 * whole sentence. Matching is case-insensitive and ignores a trailing full stop.
 */

const any = (phrases: string[]) => new RegExp(`^(?:${phrases.map(escape).join('|')})\\.?$`, 'i');
function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Android "Without media" placeholder: one bracketed line per attachment. */
export const MEDIA_OMITTED = new RegExp(
  '^<(?:' +
    [
      'Media omitted', 'Multimedia omitido', 'Mídia oculta', 'Multimédia omitido', 'Medien ausgeschlossen', 'Médias omis',
      'Media omessi', 'Media weggelaten', 'Media tidak disertakan', 'Medya dahil edilmedi', 'Без медиафайлов',
    ]
      .map(escape)
      .join('|') +
    ')>$',
  'i',
);

export const DELETED = [
  any([
    'This message was deleted', 'You deleted this message',
    'Se eliminó este mensaje', 'Eliminaste este mensaje', 'Este mensaje fue eliminado',
    'Mensagem apagada', 'Esta mensagem foi apagada', 'Você apagou esta mensagem', 'Apagou esta mensagem',
    'Diese Nachricht wurde gelöscht', 'Du hast diese Nachricht gelöscht',
    'Ce message a été supprimé', 'Vous avez supprimé ce message',
    'Questo messaggio è stato eliminato', 'Hai eliminato questo messaggio',
    'Dit bericht is verwijderd', 'Je hebt dit bericht verwijderd', 'U hebt dit bericht verwijderd',
    'Pesan ini telah dihapus', 'Anda menghapus pesan ini',
    'Bu mesaj silindi', 'Bu mesajı sildiniz',
    'Данное сообщение удалено', 'Это сообщение удалено', 'Вы удалили данное сообщение', 'Вы удалили это сообщение',
  ]),
  /^This message was deleted by admin/i,
];

/** "<This message was edited>" and its translations, at the end of a message. */
export const EDITED =
  /\s*<[^<>]*(?:edited|editó|editado|editada|bearbeitet|modifié|modificato|modificado|bewerkt|diedit|düzenlendi|изменено|отредактировано)[^<>]*>\s*$/i;

/** iPhone "without media": "<type> omitted" in the phone's language. */
const IOS_TYPES: Record<string, string[]> = {
  photo: ['image', 'imagen', 'imagem', 'bild', 'immagine', 'gambar', 'afbeelding', 'görüntü', 'fotoğraf', 'изображение', 'фото'],
  video: ['video', 'vídeo', 'vidéo', 'видео'],
  voice: ['audio', 'áudio', 'voice message', 'mensaje de voz', 'mensagem de voz', 'sprachnachricht', 'message vocal', 'messaggio vocale', 'ses', 'аудио', 'голосовое сообщение'],
  sticker: ['sticker', 'figurinha', 'autocollant', 'stiker', 'çıkartma', 'стикер'],
  gif: ['gif'],
  document: ['document', 'documento', 'dokument', 'dokumen', 'belge', 'документ'],
};
const OMITTED_WORDS = [
  'omitted', 'omitido', 'omitida', 'oculto', 'oculta', 'ocultado', 'ocultada', 'weggelassen', 'ausgeschlossen', 'absent', 'absente',
  'omis', 'omise', 'omesso', 'omessa', 'tidak disertakan', 'weggelaten', 'dahil edilmedi', 'отсутствует', 'опущено',
];
const IOS_OMITTED = new RegExp(
  `^(${Object.values(IOS_TYPES).flat().map(escape).join('|')})\\s+(?:${OMITTED_WORDS.map(escape).join('|')})\\.?$`,
  'i',
);

/** The media type named in an iPhone "<type> omitted" line, in any covered language. */
export function iosOmittedType(body: string): string | null {
  const m = IOS_OMITTED.exec(body.trim());
  if (!m) return null;
  const word = m[1].toLowerCase();
  for (const [type, words] of Object.entries(IOS_TYPES)) if (words.includes(word)) return type;
  return null;
}

/** "(file attached)" after an attachment file name, in any language. */
export const FILE_ATTACHED = /^(.+?\.[A-Za-z0-9]{2,5}) \((?:file attached|archivo adjunto|arquivo anexado|ficheiro anexado|Datei angehängt|fichier joint|file allegato|bestand bijgevoegd|file terlampir|dosya ekli|файл прикреплен|файл прикреплён)\)$/i;

export const MISSED_CALL =
  /^(?:Missed (?:voice|video|group voice|group video) call|Llamada (?:de voz )?perdida|Videollamada perdida|Chamada (?:de voz|de vídeo) perdida|Verpasster (?:Sprach|Video)anruf|Appel (?:vocal|vidéo) manqué|Chiamata vocale persa|Videochiamata persa|Gemiste (?:spraak|video)oproep|Panggilan (?:suara|video) tak terjawab|Cevapsız (?:sesli|görüntülü) arama|Пропущенный (?:аудио|видео)звонок)/i;

export const POLL = /^(?:POLL|ENCUESTA|ENQUETE|UMFRAGE|SONDAGE|SONDAGGIO|PEILING|POLLING|ANKET|ОПРОС)\s?:/;

/** A shared location: a label in any language followed by a maps link. */
export const LOCATION = /^(?:[^\s:]{2,20}\s?:\s*https?:\/\/(?:maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl)|Live location shared|Ubicación en tiempo real compartida|Localização em tempo real compartilhada|Live-Standort geteilt|Position en direct partagée)/i;

/** The end-to-end encryption notice that opens every export. */
export const ENCRYPTION_NOTICE =
  /^(?:Messages and calls are end-to-end encrypted|Los mensajes y las llamadas están cifrados de extremo a extremo|As mensagens e as chamadas são protegidas com a criptografia de ponta a ponta|Nachrichten und Anrufe sind Ende-zu-Ende-verschlüsselt|Les messages et les appels sont chiffrés de bout en bout|I messaggi e le chiamate sono crittografati end-to-end|Berichten en oproepen zijn end-to-end versleuteld|Pesan dan panggilan terenkripsi secara end-to-end|Mesajlar ve aramalar uçtan uca şifrelidir|Сообщения и звонки защищены сквозным шифрованием)/i;

/** Languages covered, for the method notes. */
export const PLACEHOLDER_LANGUAGES = ['English', 'Spanish', 'Portuguese', 'German', 'French', 'Italian', 'Dutch', 'Indonesian', 'Turkish', 'Russian'];
