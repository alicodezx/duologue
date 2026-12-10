import { Fragment, type CSSProperties } from 'react';

/**
 * Text that rises word by word out of a mask. Used for page titles: the one orchestrated
 * moment on each page. Reduced-motion users get the text in place immediately.
 */
export function RiseText({ text, start = 0, step = 55 }: { text: string; start?: number; step?: number }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="word-mask">
            <span className="word-rise" style={{ '--d': `${start + i * step}ms` } as CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </>
  );
}
