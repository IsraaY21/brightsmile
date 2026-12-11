import Link from 'next/link';
import { cn } from 'cn';

export function Logo({ onInk = false }: { onInk?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary"
      >
        <span className="size-3.5 rounded-[50%_50%_45%_45%] bg-white" />
      </span>
      <span className="text-xl font-extrabold tracking-tight">
        Bright
        <span
          className={cn(
            'font-serif font-normal italic',
            onInk ? 'text-ink-accent' : 'text-primary',
          )}
        >
          Smile
        </span>
      </span>
    </Link>
  );
}
