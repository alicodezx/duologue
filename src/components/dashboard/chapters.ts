import { useEffect, useState } from 'react';

/**
 * The dashboard is split into one page per chapter. Pages are addressed by the URL hash
 * (#/replies), so the back button, reload-free switching and links between chapters all work.
 * Nothing about the chat ever goes into the URL: only the chapter name.
 */
export const CHAPTERS = [
  { id: 'overview', label: 'Overview', blurb: 'Who sent what, and how much' },
  { id: 'rhythm', label: 'When', blurb: 'The hours, days and months you talk' },
  { id: 'replies', label: 'Replies', blurb: 'How fast you each answer' },
  { id: 'voices', label: 'Voices', blurb: 'How you each write' },
  { id: 'emoji', label: 'Emoji', blurb: 'The emoji you reach for' },
  { id: 'awards', label: 'Awards', blurb: 'Titles decided by the numbers' },
  { id: 'timeline', label: 'Timeline', blurb: 'Peaks, marathons and silences' },
  { id: 'trends', label: 'Trends', blurb: 'Any word over time, and how habits shifted' },
  { id: 'explore', label: 'Read it back', blurb: 'Search every message' },
  { id: 'method', label: 'Method & privacy', blurb: 'How every number was made' },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]['id'];

const IDS = new Set<string>(CHAPTERS.map((c) => c.id));

export function readChapter(): ChapterId {
  const m = /^#\/([a-z]+)/.exec(window.location.hash);
  return m && IDS.has(m[1]) ? (m[1] as ChapterId) : 'overview';
}

export function goChapter(id: ChapterId): void {
  const target = `#/${id}`;
  if (window.location.hash !== target) window.location.hash = target;
}

/** The chapter currently shown, kept in step with the URL hash. */
export function useChapter(): ChapterId {
  const [chapter, setChapter] = useState<ChapterId>(readChapter);
  useEffect(() => {
    const sync = () => setChapter(readChapter());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  return chapter;
}
