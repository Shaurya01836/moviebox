import { Skeleton } from '@/components/ui/skeleton';
import { MovieCardSkeleton } from '@/components/shared/movie-card-skeleton';

export default function WatchlistLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0c] pb-24 pt-20 sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 space-y-8 sm:px-6 lg:px-8">
        <div className="space-y-2 border-b border-zinc-800/80 pb-6">
          <Skeleton className="h-9 w-56 bg-zinc-800/80 rounded-xl" />
          <Skeleton className="h-4 w-72 bg-zinc-800/50" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
