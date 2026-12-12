import { Metadata } from 'next';
import { HeroBanner } from '@/features/movies/components/hero-banner';
import { MovieSection } from '@/features/movies/components/movie-section';
import { GenreBar } from '@/features/movies/components/genre-bar';
import { TmdbService } from '@/services/tmdb.service';
import { Movie } from '@/types/movie';

export const metadata: Metadata = {
  title: 'Anime | Cinefolio',
  description: 'Discover the latest and trending anime',
};

// Force dynamic since trending changes often
export const revalidate = 3600; // revalidate at most every hour

export default async function AnimePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const activeGenreId = typeof params?.genre === 'string' ? params.genre : undefined;

  const [genres, trending] = await Promise.all([
    TmdbService.getAnimeGenres(),
    TmdbService.getTrendingAnime(1),
  ]);

  // Try to get logos for the hero banner movies
  const heroMovies = await TmdbService.populateLogosForMovies(trending.slice(0, 10));

  let genreResults: Movie[] | null = null;
  let popular: Movie[] = [];
  let selectedGenreName = '';

  if (activeGenreId) {
    genreResults = await TmdbService.getAnimeByGenre(activeGenreId);
    selectedGenreName = genres.find((g) => g.id.toString() === activeGenreId)?.name || 'Genre';
  } else {
    popular = await TmdbService.getPopularAnime(1);
  }

  return (
    <main className="min-h-screen bg-[#0A0A0A] pb-24">
      {heroMovies.length > 0 && <HeroBanner movies={heroMovies} />}
      
      <div className="max-w-[1600px] mx-auto px-4 sm:px-10 lg:px-16 mt-8 space-y-12">
        <GenreBar genres={genres} activeGenreId={activeGenreId} basePath="/anime" />

        {activeGenreId && genreResults ? (
          <MovieSection title={`${selectedGenreName} Anime`} movies={genreResults} />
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
