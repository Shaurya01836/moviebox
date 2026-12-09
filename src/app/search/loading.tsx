import { Skeleton } from '@/components/ui/skeleton';
import { MovieCardSkeleton } from '@/components/shared/movie-card-skeleton';

export default function SearchLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0c] flex flex-col pt-16 sm:pt-24">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Skeleton className="h-12 w-full rounded-2xl bg-zinc-900/60" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
