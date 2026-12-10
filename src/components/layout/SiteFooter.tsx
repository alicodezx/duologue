import { Wordmark } from './Wordmark';

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t hairline">
      <div className="wrap flex flex-col gap-6 py-10 text-sm text-ink-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <Wordmark className="text-ink" />
          <p className="max-w-sm">A private reading of a conversation between two people. Runs entirely in your browser.</p>
        </div>
        <p className="max-w-sm md:text-right">
          Not affiliated with WhatsApp or Meta. Statistics describe how you message, never what it means.
        </p>
      </div>
    </footer>
  );
}
