import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TmdbService } from '@/services/tmdb.service';
import { HeroDetails } from '@/features/details/components/hero-details';
import { CastSlider } from '@/features/details/components/cast-slider';
import { TvEpisodes } from '@/features/details/components/tv-episodes';
import { RelatedMediaSlider } from '@/features/details/components/related-media-slider';

export const revalidate = 3600;

interface TvPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: TvPageProps): Promise<Metadata> {
  const { id } = await params;
  const tvShow = await TmdbService.getTvDetails(id);

  if (!tvShow) {
    return { title: 'TV Show Not Found' };
  }

  const title = `${tvShow.title} (${tvShow.releaseYear})`;
  const description = tvShow.overview || `Watch and track ${tvShow.title} on Cinefolio.`;
  const image = tvShow.backdropPath || tvShow.posterPath;

  return {
    title,
    description,
    alternates: {
      canonical: `/tv/${id}`,
    },
    openGraph: {
      title,
      description,
      type: 'video.tv_show',
      images: image ? [{ url: image, alt: tvShow.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function TvPage({ params }: TvPageProps) {
  const { id } = await params;
  const tvShow = await TmdbService.getTvDetails(id);

  if (!tvShow) {
    notFound();
  }

  // Fetch all episodes concurrently if seasons exist
  const validSeasons = tvShow.seasons?.filter(s => s.seasonNumber > 0 && s.episodeCount > 0) || [];
  const allEpisodes = validSeasons.length > 0 
    ? await TmdbService.getAllTvEpisodes(id, validSeasons) 
    : [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    name: tvShow.title,
    description: tvShow.overview,
    image: tvShow.posterPath,
    datePublished: `${tvShow.releaseYear}`,
    genre: tvShow.genres,
    numberOfSeasons: tvShow.numberOfSeasons,
    numberOfEpisodes: tvShow.numberOfEpisodes,
    aggregateRating: tvShow.voteCount > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: tvShow.voteAverage,
      bestRating: 10,
      ratingCount: tvShow.voteCount,
    } : undefined,
  };

  return (
    <div className="min-h-screen bg-[#10161a] pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroDetails media={tvShow} mediaKind="tv" />
      <CastSlider cast={tvShow.cast} />
      
      {validSeasons.length > 0 && (
        <TvEpisodes tmdbId={id} seasons={validSeasons} allEpisodes={allEpisodes} fallbackImage={tvShow.backdropPath} />
      )}

      <RelatedMediaSlider items={tvShow.recommendations} />
    </div>
  );
}
