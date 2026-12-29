import { env } from '@/lib/config/env';
import { Movie, MovieDetails, TvDetails, TvEpisode, TvSeason } from '@/types/movie';
import { RawTmdbMediaItem, RawTmdbSearchResponse, SearchResponse, SearchResultItem } from '@/features/search/types';

export class TmdbService {
  private static async fetchWithRetry(url: string, options: RequestInit = {}, retries = 3): Promise<Response> {
    const fetchOptions: RequestInit = options.cache
      ? options
      : { next: { revalidate: 3600 }, ...options };
    // Workers can reuse public catalog responses without a storage binding.
    // Keep search queries and failures out of the shared cache.
    const ttl = fetchOptions.next?.revalidate;
    const init = typeof ttl === 'number' && ttl > 0 && !url.includes('/search/') && !options.cache
      ? { ...fetchOptions, cf: { cacheEverything: true, cacheTtlByStatus: { '200': ttl, '201-599': -1 } } }
      : fetchOptions;
    for (let i = 0; i < retries; i++) {
      try {
        return await fetch(url, init);
      } catch (error: any) {
        const isEconnReset = error?.cause?.code === 'ECONNRESET' || error?.code === 'ECONNRESET' || error?.message?.includes('ECONNRESET');
        if (isEconnReset && i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, 300 * (i + 1)));
          continue;
        }
        throw error;
      }
    }
    throw new Error('Fetch failed after retries');
  }

  private static getPosterUrl(path?: string | null): string {
    if (!path) {
      return 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=800&auto=format&fit=crop';
    }
    return `${env.tmdb.imageBaseUrl}/w780${path}`;
  }

  private static getBackdropUrl(path?: string | null): string {
    if (!path) {
      return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop';
    }
    return `${env.tmdb.imageBaseUrl}/original${path}`;
  }

  private static mapTmdbItemToMovie(item: RawTmdbMediaItem): Movie {
    const title = item.title || item.name || 'Untitled';
    const releaseDate = item.release_date || item.first_air_date || '';
    const releaseYear = releaseDate ? new Date(releaseDate).getFullYear() : 2025;

    return {
      id: item.id.toString(),
      title,
      overview: item.overview || 'No overview available.',
      posterPath: this.getPosterUrl(item.poster_path),
      backdropPath: this.getBackdropUrl(item.backdrop_path),
      releaseYear: isNaN(releaseYear) ? 2025 : releaseYear,
      voteAverage: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0,
      voteCount: item.vote_count || 0,
      genres: [
        item.media_type === 'tv' ? 'TV Show' : 'Movie',
        ...(item.genre_ids?.includes(16) ? ['Animation'] : [])
      ],
      mediaKind: item.media_type === 'tv' ? 'tv' : 'movie',
      qualityBadge: item.vote_average && item.vote_average >= 8 ? '4K' : 'HD',
      isTrending: true,
    };
  }

  static async getLogo(movie: Movie): Promise<string | undefined> {
    try {
      const type = movie.mediaKind === 'tv' || movie.mediaKind === 'anime' ? 'tv' : 'movie';
      const url = `${env.tmdb.baseUrl}/${type}/${movie.id}/images?api_key=${env.tmdb.apiKey}&include_image_language=en,ja,null`;
      const res = await this.fetchWithRetry(url);
      if (!res.ok) return movie.logoPath;

      const { logos = [] }: { logos?: { iso_639_1: string | null; file_path: string }[] } = await res.json();
      const logo = logos.find(l => l.iso_639_1 === 'en') ?? logos.find(l => l.iso_639_1 === null)
        ?? logos.find(l => l.iso_639_1 === 'ja') ?? logos[0];
      return logo ? this.getPosterUrl(logo.file_path) : movie.logoPath;
    } catch {
      return movie.logoPath;
    }
  }

  /**
   * Fetch Trending Movies of the week from TMDB
   */
  static async getTrendingMovies(page = 1): Promise<Movie[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    // Changed from /trending/movie/week to /trending/all/day for faster daily updates
    const url = `${env.tmdb.baseUrl}/trending/all/day?api_key=${apiKey}&page=${page}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 3600 } });
      if (!res.ok) return [];

      const data: RawTmdbSearchResponse = await res.json();
      return (data.results || []).map((item) => this.mapTmdbItemToMovie({ ...item, media_type: item.media_type || 'movie' }));
    } catch (err) {
      console.error('Error fetching TMDB trending movies:', err);
      return [];
    }
  }

  /**
   * Fetch Popular Movies from TMDB
   */
  static async getPopularMovies(page = 1): Promise<Movie[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const url = `${env.tmdb.baseUrl}/movie/popular?api_key=${apiKey}&page=${page}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 3600 } });
      if (!res.ok) return [];

      const data: RawTmdbSearchResponse = await res.json();
      return (data.results || []).map((item) => this.mapTmdbItemToMovie({ ...item, media_type: 'movie' }));
    } catch (err) {
      console.error('Error fetching TMDB popular movies:', err);
      return [];
    }
  }

  /**
   * Fetch Genres from TMDB
   */
  static async getMovieGenres(): Promise<{ id: number; name: string }[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const url = `${env.tmdb.baseUrl}/genre/movie/list?api_key=${apiKey}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 86400 } });
      if (!res.ok) return [];

      const data = await res.json();
      return data.genres || [];
    } catch (err) {
      console.error('Error fetching TMDB genres:', err);
      return [];
    }
  }

  /**
   * Fetch Movies by Genre ID from TMDB
   */
  static async getMoviesByGenre(genreId: string, page = 1): Promise<Movie[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const url = `${env.tmdb.baseUrl}/discover/movie?api_key=${apiKey}&with_genres=${genreId}&page=${page}&sort_by=popularity.desc`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 3600 } });
      if (!res.ok) return [];

      const data: RawTmdbSearchResponse = await res.json();
      return (data.results || []).map((item) => this.mapTmdbItemToMovie({ ...item, media_type: 'movie' }));
    } catch (err) {
      console.error(`Error fetching TMDB movies for genre ${genreId}:`, err);
      return [];
    }
  }

  /**
   * Search multi-media (Movies & TV Shows) from TMDB
   */
  static async searchMulti(query: string, page = 1): Promise<SearchResponse> {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return {
        query: '',
        results: [],
        totalResults: 0,
        page: 1,
        totalPages: 0,
      };
    }

    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    
    // Feature: Intercept Genre Searches (e.g. "Thriller")
    const GENRE_MAP: Record<string, number> = {
      'action': 28, 'adventure': 12, 'animation': 16, 'comedy': 35, 
      'crime': 80, 'documentary': 99, 'drama': 18, 'family': 10751, 
      'fantasy': 14, 'history': 36, 'horror': 27, 'music': 10402, 
      'mystery': 9648, 'romance': 10749, 'science fiction': 878, 
      'sci-fi': 878, 'scifi': 878, 'tv movie': 10770, 'thriller': 53, 
      'war': 10752, 'western': 37
    };
    
    const matchedGenreId = GENRE_MAP[trimmedQuery.toLowerCase()];
    
    let url = '';
    if (matchedGenreId) {
      // If the user typed a genre, fetch top movies for that genre instead of a text search
      url = `${env.tmdb.baseUrl}/discover/movie?api_key=${apiKey}&with_genres=${matchedGenreId}&page=${page}&sort_by=popularity.desc`;
    } else {
      url = `${env.tmdb.baseUrl}/search/multi?api_key=${apiKey}&query=${encodeURIComponent(trimmedQuery)}&page=${page}`;
    }

    const res = await this.fetchWithRetry(url, {
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      console.error(`TMDB API Error [${res.status}]:`, errorText);
      throw new Error(`TMDB API failed with status ${res.status}: ${errorText}`);
    }

    const data: RawTmdbSearchResponse = await res.json();

    const isDiscover = Boolean(matchedGenreId);

    const filteredResults = (data.results || []).filter(
      (item) => isDiscover || item.media_type === 'movie' || item.media_type === 'tv'
    );

    const transformedResults: SearchResultItem[] = filteredResults.map((item) => {
      const movie = this.mapTmdbItemToMovie({ ...item, media_type: isDiscover ? 'movie' : item.media_type });
      return {
        ...movie,
        mediaKind: isDiscover ? 'movie' : (item.media_type === 'tv' ? 'tv' : 'movie'),
      };
    });

    return {
      query: trimmedQuery,
      results: transformedResults.sort((a, b) => b.voteAverage - a.voteAverage), // Sort by rating
      totalResults: data.total_results || 0,
      page: data.page || 1,
      totalPages: data.total_pages || 0,
    };
  }

  static async getMovieDetails(id: string): Promise<MovieDetails | null> {
    try {
      const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
      const url = `${env.tmdb.baseUrl}/movie/${id}?api_key=${apiKey}&append_to_response=credits,images,recommendations,similar&include_image_language=en,ja,null`;

      const res = await this.fetchWithRetry(url, {
        next: { revalidate: 3600 },
      });

      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error(`TMDB API failed with status ${res.status}`);
      }

      const data = await res.json();
      const releaseYear = data.release_date ? new Date(data.release_date).getFullYear() : 2025;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const director = data.credits?.crew?.find((c: any) => c.job === 'Director')?.name;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const enLogo = data.images?.logos?.find((l: any) => l.iso_639_1 === 'en') || data.images?.logos?.find((l: any) => l.iso_639_1 === null) || data.images?.logos?.find((l: any) => l.iso_639_1 === 'ja') || data.images?.logos?.[0];
      const logoPath = enLogo?.file_path ? this.getPosterUrl(enLogo.file_path) : undefined;

      return {
        id: data.id.toString(),
        title: data.title || data.original_title,
        overview: data.overview,
        posterPath: this.getPosterUrl(data.poster_path),
        backdropPath: this.getBackdropUrl(data.backdrop_path),
        logoPath,
        releaseYear: isNaN(releaseYear) ? 2025 : releaseYear,
        voteAverage: data.vote_average ? Number(data.vote_average.toFixed(1)) : 0,
        voteCount: data.vote_count || 0,
        originalLanguage: data.original_language?.toUpperCase() || 'EN',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        genres: data.genres?.map((g: any) => g.name) || [],
        durationMinutes: data.runtime,
        qualityBadge: data.vote_average && data.vote_average >= 8 ? '4K' : 'HD',
        mediaKind: 'movie',
        tagline: data.tagline,
        status: data.status,
        budget: data.budget,
        revenue: data.revenue,
        homepage: data.homepage,
        director,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cast: data.credits?.cast?.slice(0, 10).map((c: any) => ({
          id: c.id,
          name: c.name,
          character: c.character,
          profilePath: c.profile_path ? this.getPosterUrl(c.profile_path) : ''
        })) || [],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        recommendations: (data.recommendations?.results?.length ? data.recommendations.results : data.similar?.results || [])
          .slice(0, 18)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((item: any) => this.mapTmdbItemToMovie({ ...item, media_type: 'movie' }))
      };
    } catch (err) {
      console.error(`Error fetching movie details for id ${id}:`, err);
      return null;
    }
  }

  static async getTvDetails(id: string): Promise<TvDetails | null> {
    try {
      const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
      const url = `${env.tmdb.baseUrl}/tv/${id}?api_key=${apiKey}&append_to_response=credits,images,recommendations,similar&include_image_language=en,ja,null`;

      const res = await this.fetchWithRetry(url, {
        next: { revalidate: 3600 },
      });

      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error(`TMDB API failed with status ${res.status}`);
      }

      const data = await res.json();
      const releaseYear = data.first_air_date ? new Date(data.first_air_date).getFullYear() : 2025;
      const creator = data.created_by?.[0]?.name;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const enLogo = data.images?.logos?.find((l: any) => l.iso_639_1 === 'en') || data.images?.logos?.find((l: any) => l.iso_639_1 === null) || data.images?.logos?.find((l: any) => l.iso_639_1 === 'ja') || data.images?.logos?.[0];
      const logoPath = enLogo?.file_path ? this.getPosterUrl(enLogo.file_path) : undefined;

      return {
        id: data.id.toString(),
        title: data.name || data.original_name,
        overview: data.overview,
        posterPath: this.getPosterUrl(data.poster_path),
        backdropPath: this.getBackdropUrl(data.backdrop_path),
        logoPath,
        releaseYear: isNaN(releaseYear) ? 2025 : releaseYear,
        voteAverage: data.vote_average ? Number(data.vote_average.toFixed(1)) : 0,
        voteCount: data.vote_count || 0,
        originalLanguage: data.original_language?.toUpperCase() || 'EN',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        networks: data.networks?.map((n: any) => n.name) || [],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        seasons: data.seasons?.filter((s: any) => s.season_number > 0).map((s: any) => ({
          id: s.id,
          name: s.name,
          seasonNumber: s.season_number,
          episodeCount: s.episode_count,
          posterPath: s.poster_path ? this.getPosterUrl(s.poster_path) : ''
        })) || [],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        genres: data.genres?.map((g: any) => g.name) || [],
        durationMinutes: data.episode_run_time?.[0],
        qualityBadge: data.vote_average && data.vote_average >= 8 ? '4K' : 'HD',
        mediaKind: 'tv',
        tagline: data.tagline,
        status: data.status,
        numberOfEpisodes: data.number_of_episodes,
        numberOfSeasons: data.number_of_seasons,
        homepage: data.homepage,
        creator,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cast: data.credits?.cast?.slice(0, 10).map((c: any) => ({
          id: c.id,
          name: c.name,
          character: c.character,
          profilePath: c.profile_path ? this.getPosterUrl(c.profile_path) : ''
        })) || [],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        recommendations: (data.recommendations?.results?.length ? data.recommendations.results : data.similar?.results || [])
          .slice(0, 18)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((item: any) => {
            const movie = this.mapTmdbItemToMovie({ ...item, media_type: 'tv' });
            if (item.original_language === 'ja' && item.genre_ids?.includes(16)) {
              movie.mediaKind = 'anime';
            }
            return movie;
          })
      };
    } catch (err) {
      console.error(`Error fetching TV details for id ${id}:`, err);
      return null;
    }
  }

  /**
   * Fetch details for a specific TV season
   */
  static async getTvSeasonDetails(tvId: string, seasonNumber: number): Promise<TvEpisode[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const url = `${env.tmdb.baseUrl}/tv/${tvId}/season/${seasonNumber}?api_key=${apiKey}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 3600 } });
      if (!res.ok) return [];

      const data = await res.json();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (data.episodes || []).map((ep: any) => ({
        id: ep.id,
        name: ep.name,
        overview: ep.overview,
        episodeNumber: ep.episode_number,
        seasonNumber: ep.season_number,
        stillPath: ep.still_path ? this.getPosterUrl(ep.still_path) : undefined,
        voteAverage: ep.vote_average ? Number(ep.vote_average.toFixed(1)) : 0,
        runtime: ep.runtime,
        airDate: ep.air_date
      }));
    } catch (err) {
      console.error(`Error fetching TV season ${seasonNumber}:`, err);
      return [];
    }
  }

  /**
   * Concurrently fetch all episodes across given seasons for the heatmap
   */
  static async getAllTvEpisodes(tvId: string, seasons: TvSeason[]): Promise<TvEpisode[]> {
    const validSeasons = seasons.filter(s => s.seasonNumber > 0 && s.episodeCount > 0);
    const results: TvEpisode[][] = [];
    
    try {
      // Fetch in batches of 3 to avoid TMDB rate limits and ECONNRESET for long-running anime/shows
      const batchSize = 3;
      for (let i = 0; i < validSeasons.length; i += batchSize) {
        const batch = validSeasons.slice(i, i + batchSize);
        const promises = batch.map(s => this.getTvSeasonDetails(tvId, s.seasonNumber));
        const batchResults = await Promise.all(promises);
        results.push(...batchResults);
        
        // Add a small delay between batches to prevent TMDB from dropping connections
        if (i + batchSize < validSeasons.length) {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }
      return results.flat();
    } catch (err) {
      console.error('Error fetching all TV episodes:', err);
      return [];
    }
  }

  /**
   * Fetch Anime (TV with language=ja & genre=16)
   */
  static async getTrendingAnime(page = 1): Promise<Movie[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const animeList: Movie[] = [];
    const limit = 20;
    // Fetch concurrently, but keep TMDB ranking and the original cutoff on failure.
    const pages = await Promise.all(Array.from({ length: 5 }, async (_, offset) => {
      const url = `${env.tmdb.baseUrl}/trending/tv/week?api_key=${apiKey}&page=${page + offset}`;
      try {
        const res = await this.fetchWithRetry(url);
        if (!res.ok) return null;
        const data: RawTmdbSearchResponse = await res.json();
        return (data.results || [])
          .filter(item => 'original_language' in item && item.original_language === 'ja' && item.genre_ids?.includes(16))
          .map(item => this.mapTmdbItemToMovie({ ...item, media_type: 'tv' }));
      } catch (err) {
        console.error('Error fetching TMDB trending anime:', err);
        return null;
      }
    }));

    for (const results of pages) {
      if (!results || animeList.length >= limit) break;
      for (const movie of results) animeList.push({ ...movie, mediaKind: 'anime' });
    }

    // Deduplicate by ID
    const uniqueList = Array.from(new Map(animeList.map(item => [item.id, item])).values());
    return uniqueList.slice(0, limit);
  }

  static async getPopularAnime(page = 1): Promise<Movie[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    // To make it different from trending, we could sort by vote_average or just next page
    const url = `${env.tmdb.baseUrl}/discover/tv?api_key=${apiKey}&with_original_language=ja&with_genres=16&sort_by=vote_average.desc&vote_count.gte=1000&page=${page}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 3600 } });
      if (!res.ok) return [];

      const data: RawTmdbSearchResponse = await res.json();
      const rawList = (data.results || []).map((item) => {
        const movie = this.mapTmdbItemToMovie({ ...item, media_type: 'tv' });
        movie.mediaKind = 'anime';
        return movie;
      });
      return Array.from(new Map(rawList.map(item => [item.id, item])).values());
    } catch (err) {
      console.error('Error fetching TMDB popular anime:', err);
      return [];
    }
  }

  static async getAnimeGenres(): Promise<{ id: number; name: string }[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const url = `${env.tmdb.baseUrl}/genre/tv/list?api_key=${apiKey}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 86400 } });
      if (!res.ok) return [];

      const data = await res.json();
      return (data.genres || []).filter((g: { id: number; name: string }) => g.id !== 16);
    } catch (err) {
      console.error('Error fetching TMDB anime genres:', err);
      return [];
    }
  }

  static async getAnimeByGenre(genreId: string, page = 1): Promise<Movie[]> {
    const apiKey = env.tmdb.apiKey || '62513680a70453f584b71ef5945ccc61';
    const url = `${env.tmdb.baseUrl}/discover/tv?api_key=${apiKey}&with_original_language=ja&with_genres=16,${genreId}&sort_by=popularity.desc&page=${page}`;

    try {
      const res = await this.fetchWithRetry(url, { next: { revalidate: 3600 } });
      if (!res.ok) return [];

      const data: RawTmdbSearchResponse = await res.json();
      const rawList = (data.results || []).map((item) => {
        const movie = this.mapTmdbItemToMovie({ ...item, media_type: 'tv' });
        movie.mediaKind = 'anime';
        return movie;
      });
      return Array.from(new Map(rawList.map(item => [item.id, item])).values());
    } catch (err) {
      console.error(`Error fetching TMDB anime for genre ${genreId}:`, err);
      return [];
    }
  }
}
