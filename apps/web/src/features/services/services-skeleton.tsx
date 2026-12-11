import { Skeleton } from '@/components/ui/skeleton';
import { CARD_GRID } from './card-grid';

export function ServicesSkeleton({ cards }: { cards: number }) {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading the services…</span>
      <div aria-hidden="true" className={CARD_GRID}>
        {Array.from({ length: cards }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-2.5 rounded-2xl border bg-card p-6"
          >
            <Skeleton className="size-11 rounded-[14px]" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="mt-2 h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
