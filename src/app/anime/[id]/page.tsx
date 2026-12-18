import { notFound } from 'next/navigation';
import { TmdbService } from '@/services/tmdb.service';
import { HeroDetails } from '@/features/details/components/hero-details';
import { CastSlider } from '@/features/details/components/cast-slider';
import { TvEpisodes } from '@/features/details/components/tv-episodes';
import { RelatedMediaSlider } from '@/features/details/components/related-media-slider';
import { Metadata } from 'next';

export async function generateMetadata({ params }: AnimeDetailsPageProps): Promise<Metadata> {
  const { id } = await params;
  const animeShow = await TmdbService.getTvDetails(id);

  if (!animeShow) {
    return { title: 'Anime Not Found' };
  }

  const title = `${animeShow.title} (${animeShow.releaseYear})`;
  const description = animeShow.overview || `Watch and track ${animeShow.title} on Cinefolio.`;
  const image = animeShow.backdropPath || animeShow.posterPath;

  return {
    title,
    description,
    alternates: {
      canonical: `/anime/${id}`,
    },
    openGraph: {
      title,
      description,
      type: 'video.tv_show',
      images: image ? [{ url: image, alt: animeShow.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export const revalidate = 3600;

interface AnimeDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AnimeDetailsPage({ params }: AnimeDetailsPageProps) {
  const { id } = await params;
  const animeShow = await TmdbService.getTvDetails(id);

  if (!animeShow) {
    notFound();
  }

  // Fetch all episodes concurrently if seasons exist
  const validSeasons = animeShow.seasons?.filter(s => s.seasonNumber > 0 && s.episodeCount > 0) || [];
  const allEpisodes = validSeasons.length > 0 
    ? await TmdbService.getAllTvEpisodes(id, validSeasons) 
    : [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    name: animeShow.title,
    description: animeShow.overview,
    image: animeShow.posterPath,
    datePublished: `${animeShow.releaseYear}`,
    genre: animeShow.genres,
    numberOfSeasons: animeShow.numberOfSeasons,
    numberOfEpisodes: animeShow.numberOfEpisodes,
    aggregateRating: animeShow.voteCount > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: animeShow.voteAverage,
      bestRating: 10,
      ratingCount: animeShow.voteCount,
    } : undefined,
  };

  return (
    <main className="min-h-screen bg-[#10161a] pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroDetails media={animeShow} mediaKind="anime" />
      <CastSlider cast={animeShow.cast} />
      
      {validSeasons.length > 0 && (
        <TvEpisodes tmdbId={id} seasons={validSeasons} allEpisodes={allEpisodes} fallbackImage={animeShow.backdropPath} mediaKind="anime" />
      )}

      <RelatedMediaSlider items={animeShow.recommendations} />
    </main>
  );
}
