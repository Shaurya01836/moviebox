import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://cinefolio.tusharsharmabs05.workers.dev';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/anime', '/movies/', '/tv/', '/search', '/privacy', '/terms'],
        disallow: ['/api/', '/play/', '/history', '/watchlist', '/stats', '/collections/', '/reset-password'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
