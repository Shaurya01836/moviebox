import type { Metadata } from 'next';
import { POPULAR_MOVIES } from '@/features/movies/data/mock-movies';
import { HeroBanner } from '@/features/movies/components/hero-banner';
import { MovieSection } from '@/features/movies/components/movie-section';
import { GenreBar } from '@/features/movies/components/genre-bar';
import { TmdbService } from '@/services/tmdb.service';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Cinefolio — Discover, Track & Stream Movies, TV Shows & Anime',
  description: 'Explore trending movies, popular series, and top anime. Build your watchlist, track watch history, and stream in high quality on Cinefolio.',
  alternates: {
    canonical: '/',
  },
};

export default async function HomePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const activeGenreId = typeof params?.genre === 'string' ? params.genre : undefined;

  const [genres, trending, results] = await Promise.all([
    TmdbService.getMovieGenres(),
    TmdbService.getTrendingMovies(),
    activeGenreId ? TmdbService.getMoviesByGenre(activeGenreId) : TmdbService.getPopularMovies(),
  ]);
  const trendingMovies = trending.length ? trending : POPULAR_MOVIES;
  const popularMovies = results.length ? results : POPULAR_MOVIES;
  const featuredMovies = trendingMovies.slice(0, 7);
  const selectedGenreName = genres.find(g => g.id.toString() === activeGenreId)?.name || 'Genre';

  return (
    <div className="w-full pb-8">
      {/* Hero Spotlight Section (Full Width) */}
      <HeroBanner movies={featuredMovies} logos={featuredMovies.map(movie => TmdbService.getLogo(movie))} />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-10 lg:px-16 mt-8 space-y-12">
        {/* Genre Exploration Bar */}
        <GenreBar genres={genres} activeGenreId={activeGenreId} />

        {activeGenreId ? (
          <MovieSection
            title={`${selectedGenreName} Movies`}
            subtitle={`Explore the best ${selectedGenreName.toLowerCase()} movies and blockbusters`}
            movies={results}
          />
        ) : (
          <>
            {/* Trending Movies Carousel / Section */}
            <MovieSection
              title="Trending Right Now"
              movies={trendingMovies}
            />

            {/* Popular Movies Section */}
            <MovieSection
              title="Popular Movies"
              movies={popularMovies}
            />
          </>
        )}
      </div>
    </div>
  );
}
