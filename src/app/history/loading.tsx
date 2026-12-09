import { Skeleton } from '@/components/ui/skeleton';

export default function HistoryLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0c] pb-24 pt-20 sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 space-y-6 sm:px-6 lg:px-8">
        <Skeleton className="h-9 w-52 bg-zinc-800/80 rounded-xl" />
        <Skeleton className="h-11 w-full max-w-xs rounded-full bg-zinc-900/60" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-4 rounded-2xl bg-zinc-900/40 p-3">
            <Skeleton className="aspect-[2/3] w-16 shrink-0 rounded-lg bg-zinc-800/60" />
            <div className="flex-1 space-y-2 py-1">
              <Skeleton className="h-4 w-2/3 bg-zinc-800/60" />
              <Skeleton className="h-3 w-1/3 bg-zinc-800/40" />
              <Skeleton className="h-3 w-1/2 bg-zinc-800/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
