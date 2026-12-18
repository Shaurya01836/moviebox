import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TmdbService } from '@/services/tmdb.service';
import { HeroDetails } from '@/features/details/components/hero-details';
import { CastSlider } from '@/features/details/components/cast-slider';
import { RelatedMediaSlider } from '@/features/details/components/related-media-slider';

export const revalidate = 3600;

interface MoviePageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const movie = await TmdbService.getMovieDetails(id);

  if (!movie) {
    return { title: 'Movie Not Found' };
  }

  const title = `${movie.title} (${movie.releaseYear})`;
  const description = movie.overview || `Watch and track ${movie.title} on Cinefolio.`;
  const image = movie.backdropPath || movie.posterPath;

  return {
    title,
    description,
    alternates: {
      canonical: `/movies/${id}`,
    },
    openGraph: {
      title,
      description,
      type: 'video.movie',
      images: image ? [{ url: image, alt: movie.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const movie = await TmdbService.getMovieDetails(id);

  if (!movie) {
    notFound();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie.title,
    description: movie.overview,
    image: movie.posterPath,
    datePublished: `${movie.releaseYear}`,
    genre: movie.genres,
    director: movie.director ? { '@type': 'Person', name: movie.director } : undefined,
    aggregateRating: movie.voteCount > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: movie.voteAverage,
      bestRating: 10,
      ratingCount: movie.voteCount,
    } : undefined,
  };

  return (
    <div className="min-h-screen bg-[#10161a] pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroDetails media={movie} mediaKind="movie" />
      <CastSlider cast={movie.cast} />
      <RelatedMediaSlider items={movie.recommendations} />
    </div>
  );
}
