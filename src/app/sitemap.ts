import type { MetadataRoute } from 'next';
import { TmdbService } from '@/services/tmdb.service';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://cinefolio.tusharsharmabs05.workers.dev';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${siteUrl}/anime`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/search`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${siteUrl}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ];

  try {
    const [trendingMovies, popularMovies, trendingAnime, popularAnime] = await Promise.all([
      TmdbService.getTrendingMovies(),
      TmdbService.getPopularMovies(),
      TmdbService.getTrendingAnime(1),
      TmdbService.getPopularAnime(1),
    ]);

    const seen = new Set<string>();
    const mediaRoutes: MetadataRoute.Sitemap = [];

    for (const item of [...trendingMovies, ...popularMovies]) {
      const path = item.mediaKind === 'tv' ? `/tv/${item.id}` : `/movies/${item.id}`;
      if (!seen.has(path)) {
        seen.add(path);
        mediaRoutes.push({
          url: `${siteUrl}${path}`,
          lastModified: now,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    }

    for (const item of [...trendingAnime, ...popularAnime]) {
      const path = `/anime/${item.id}`;
      if (!seen.has(path)) {
        seen.add(path);
        mediaRoutes.push({
          url: `${siteUrl}${path}`,
          lastModified: now,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    }

    return [...staticRoutes, ...mediaRoutes];
  } catch {
    return staticRoutes;
  }
}
