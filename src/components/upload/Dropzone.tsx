import { useRef, useState, type DragEvent } from 'react';
import { FileText } from 'lucide-react';

interface Props {
  onFile: (file: File) => void;
}

/**
 * Drop target and file picker in one. The whole area is a <label> for the hidden input,
 * so it works with mouse, keyboard (Enter/Space) and touch.
 */
export function Dropzone({ onFile }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={`relative rounded-[var(--radius-panel)] border-2 border-dashed transition-colors ${over ? 'border-one bg-one-soft/50' : 'border-rule-strong bg-raised hover:border-ink-2'}`}
    >
      <input
        ref={input}
        id="chat-file"
        type="file"
        accept=".txt,text/plain"
        className="peer sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <label htmlFor="chat-file" className="flex rounded-[var(--radius-panel)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink min-h-[17rem] flex-col items-center justify-center gap-4 px-6 py-10 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-paper-2">
          <FileText className="size-6 text-ink-2" aria-hidden />
        </span>
        <span className="font-display text-[1.6rem] leading-tight">{over ? 'Drop it here' : 'Drop your chat export here'}</span>
        <span className="text-sm text-ink-2">
          or <span className="link font-semibold text-ink">choose a .txt file</span> from your device
        </span>
      </label>
    </div>
  );
}
