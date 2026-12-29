import { Metadata } from 'next';
import { HeroBanner } from '@/features/movies/components/hero-banner';
import { MovieSection } from '@/features/movies/components/movie-section';
import { GenreBar } from '@/features/movies/components/genre-bar';
import { TmdbService } from '@/services/tmdb.service';

export const metadata: Metadata = {
  title: 'Anime | Cinefolio',
  description: 'Discover the latest and trending anime',
};

// Force dynamic since trending changes often
export const revalidate = 3600; // revalidate at most every hour

export default async function AnimePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const activeGenreId = typeof params?.genre === 'string' ? params.genre : undefined;

  const [genres, trending, popular] = await Promise.all([
    TmdbService.getAnimeGenres(),
    TmdbService.getTrendingAnime(1),
    activeGenreId ? TmdbService.getAnimeByGenre(activeGenreId) : TmdbService.getPopularAnime(1),
  ]);
  const heroMovies = trending.slice(0, 10);
  const selectedGenreName = genres.find(g => g.id.toString() === activeGenreId)?.name || 'Genre';

  return (
    <main className="min-h-screen bg-[#0A0A0A] pb-24">
      {heroMovies.length > 0 && <HeroBanner movies={heroMovies} logos={heroMovies.map(movie => TmdbService.getLogo(movie))} />}
      
      <div className="max-w-[1600px] mx-auto px-4 sm:px-10 lg:px-16 mt-8 space-y-12">
        <GenreBar genres={genres} activeGenreId={activeGenreId} basePath="/anime" />

        {activeGenreId ? (
          <MovieSection title={`${selectedGenreName} Anime`} movies={popular} />
        ) : (
          <>
            <MovieSection title="Trending Now" movies={trending} />
            <MovieSection title="All-Time Popular" movies={popular} />
          </>
        )}
      </div>
    </main>
  );
}
