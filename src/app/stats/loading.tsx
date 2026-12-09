import { Skeleton } from '@/components/ui/skeleton';

export default function StatsLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0c] pb-24 pt-20 sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 space-y-8 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 bg-zinc-800/80 rounded-xl" />
          <Skeleton className="h-4 w-72 bg-zinc-800/50" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-3xl bg-zinc-900/60" />
          ))}
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-3xl bg-zinc-900/60" />
        ))}
      </div>
    </div>
  );
}
