import { Skeleton } from '@/components/ui/skeleton';

export default function CollectionLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0c] pb-24 pt-20 sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 space-y-8 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-24 bg-zinc-800/60" />
        <div className="space-y-2">
          <Skeleton className="h-10 w-64 bg-zinc-800/80 rounded-xl" />
          <Skeleton className="h-4 w-48 bg-zinc-800/50" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3] rounded-2xl bg-zinc-900/60" />
          ))}
        </div>
      </div>
    </div>
  );
}
