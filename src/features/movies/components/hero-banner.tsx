'use client';

import { startTransition, Suspense, use, useState, useEffect, useRef, type PointerEvent } from 'react';
import { usePathname } from 'next/navigation';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { Play, Plus, Info, Star, Calendar, Film, Check } from 'lucide-react';
import { Movie } from '@/types/movie';
import { WatchlistModal } from '@/features/watchlist/components/watchlist-modal';
import { useWatchlist } from '@/features/watchlist/context/watchlist-context';

interface HeroBannerProps {
  movies: Movie[];
  logos: Promise<string | undefined>[];
}

function HeroTitle({ title }: { title: string }) {
  return (
    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white drop-shadow-lg leading-tight break-words max-w-full pointer-events-none">
      {title}
    </h1>
  );
}

function HeroLogo({ title, logo, active }: { title: string; logo: Promise<string | undefined>; active: boolean }) {
  const src = use(logo);
  if (!src) return <HeroTitle title={title} />;
  return (
    <div className="relative h-20 w-48 sm:h-28 sm:w-72 md:h-32 md:w-[360px] lg:h-36 lg:w-[410px] mb-1 drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] pointer-events-none">
      <Image
        src={src}
        alt={title}
        fill
        className="object-contain object-center md:object-left"
        sizes="(max-width: 768px) 240px, 410px"
        loading={active ? 'eager' : 'lazy'}
      />
    </div>
  );
}

export function HeroBanner({ movies, logos }: HeroBannerProps) {
  const [firstImageReady, setFirstImageReady] = useState(false);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [modalPosition, setModalPosition] = useState<{ x: number; y: number; align?: 'top' | 'bottom' } | null>(null);
  const { getByMediaId } = useWatchlist();
  const pathname = usePathname();

  const hero = useRef<HTMLElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  function goToSlide(nextIndex: number) {
    if (movies.length === 0) return;
    setOutgoingIndex(activeIndex);
    setActiveIndex(((nextIndex % movies.length) + movies.length) % movies.length);
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || movies.length < 2) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    if (!start.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      start.dragging = true;
      setIsPaused(true);
    }
  }

  function endGesture(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    if (!start.dragging) return;

    setIsPaused(false);
    if (event.type !== 'pointerup') return;

    const dx = event.clientX - start.x;
    if (Math.abs(dx) >= 45) {
      goToSlide(activeIndex + (dx < 0 ? 1 : -1));
    }
  }

  useEffect(() => {
    const element = hero.current;
    if (!element || movies.length <= 1 || isPaused || modalPosition) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    function updateTimer() {
      clearInterval(timer);
      if (!isVisible || document.hidden || motion.matches) return;

      timer = setInterval(() => {
        if (gesture.current || element?.contains(document.activeElement)) return;
        setOutgoingIndex(null);
        setActiveIndex((index) => (index + 1) % movies.length);
      }, 6000);
    }

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      updateTimer();
    });
    observer.observe(element);
    motion.addEventListener('change', updateTimer);
    document.addEventListener('visibilitychange', updateTimer);

    return () => {
      clearInterval(timer);
      observer.disconnect();
      motion.removeEventListener('change', updateTimer);
      document.removeEventListener('visibilitychange', updateTimer);
    };
  }, [movies.length, activeIndex, isPaused, modalPosition]);

  if (!movies || movies.length === 0) return null;

  return (
    <section
      ref={hero}
      className="relative w-full min-h-[85svh] md:min-h-[640px] lg:min-h-[720px] overflow-hidden bg-zinc-950 select-none [touch-action:pan-y_pinch-zoom]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endGesture}
      onPointerCancel={endGesture}
      onPointerLeave={(event) => {
        if (!gesture.current?.dragging) endGesture(event);
      }}
    >
      {/* Crossfading Slides */}
      {movies.map((movie, index) => {
        const isActive = index === activeIndex;
        // Opacity alone still lets the browser download every full-screen slide.
        const distance = (index - activeIndex + movies.length) % movies.length;
        if (!isActive && index !== outgoingIndex && !(firstImageReady && (distance === 1 || distance === movies.length - 1))) return null;
        const genreText = movie.genres.length > 0 ? movie.genres[0] : 'Action';
        const isLogged = Boolean(getByMediaId(movie.id));

        const imageOptions = {
          alt: '',
          fill: true,
          sizes: '100vw',
          loading: isActive ? ('eager' as const) : ('lazy' as const),
        };
        const { props: backdrop } = getImageProps({
          ...imageOptions,
          src: movie.backdropPath.replace('image.tmdb.org/t/p/original/', 'image.tmdb.org/t/p/w1280/'),
          className: 'object-cover object-center md:object-top pointer-events-none',
          fetchPriority: isActive ? 'high' : 'low',
        });
        const poster = movie.posterPath && getImageProps({ ...imageOptions, src: movie.posterPath }).props;

        return (
          <div
            key={movie.id}
            inert={!isActive}
            aria-hidden={!isActive}
            className={`absolute inset-0 w-full h-full flex items-end transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {/* Backdrop / Mobile Poster */}
            <picture className="absolute inset-0 w-full h-full">
              {poster && <source media="(width < 48rem)" srcSet={poster.srcSet ?? poster.src} sizes={poster.sizes} />}
              {/* getImageProps generates the responsive sources for the picture element. */}
              <img {...backdrop} alt="" draggable={false}
                onLoad={() => setFirstImageReady(true)}
                onError={() => setFirstImageReady(true)}
              />
            </picture>

            {/* Cinematic Vignette Overlays */}
            <div className="absolute inset-0 z-0 bg-gradient-to-t from-zinc-950 via-zinc-950/45 md:via-zinc-950/15 to-transparent pointer-events-none" />
            <div className="absolute inset-0 z-0 bg-gradient-to-r from-zinc-950/80 via-zinc-950/30 to-transparent md:w-3/5 pointer-events-none" />

            {/* Content Container aligned with navbar logo */}
            <div className="relative z-10 flex w-full h-full max-w-[1600px] mx-auto flex-col justify-end md:justify-center px-4 sm:px-8 lg:px-12 pb-16 md:pb-8 pt-[calc(5.5rem+env(safe-area-inset-top))] md:pt-20">
              <div
                className={`max-w-[520px] w-full flex flex-col items-center md:items-start text-center md:text-left space-y-3 sm:space-y-4 transition-all duration-700 ease-out motion-reduce:transition-none ${
                  isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                }`}
              >
                {/* Movie Logo / Title */}
                <Suspense fallback={<HeroTitle title={movie.title} />}>
                  <HeroLogo title={movie.title} logo={logos[index]} active={isActive} />
                </Suspense>

                {/* Metadata Row (clean Cinejoy style) */}
                <div className="flex flex-wrap justify-center md:justify-start items-center gap-2.5 text-xs sm:text-[14px] font-medium text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)] pointer-events-none">
                  <div className="flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 fill-white text-white" />
                    <span className="font-semibold">{movie.voteAverage}</span>
                  </div>
                  <span className="text-white/45">•</span>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-white/85" />
                    <span>{movie.releaseYear}</span>
                  </div>
                  <span className="text-white/45">•</span>
                  <div className="flex items-center gap-1.5">
                    <Film className="h-3.5 w-3.5 text-white/85" />
                    <span>{genreText}</span>
                  </div>
                </div>

                {/* Overview */}
                <p className="hidden sm:block line-clamp-3 text-sm sm:text-[15.5px] font-semibold text-white/95 leading-[1.6] max-w-[490px] drop-shadow-[0_1px_8px_rgba(0,0,0,0.75)] pointer-events-none">
                  {movie.overview}
                </p>

                {/* Action Buttons */}
                <div className="flex items-center justify-center md:justify-start gap-2.5 sm:gap-3 pt-2 sm:pt-3 w-full">
                  <Link
                    href={`/play/${(movie.mediaKind || 'movie') === 'movie' ? 'movie' : movie.mediaKind}/${movie.id}${(movie.mediaKind || 'movie') !== 'movie' ? '/1/1' : ''}?from=${encodeURIComponent(pathname)}`}
                    draggable={false}
                    className="flex min-h-11 flex-1 md:flex-none items-center justify-center gap-2 rounded-full bg-white px-6 sm:px-7 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors shadow-lg active:scale-95 cursor-pointer select-none"
                  >
                    <Play className="h-4 w-4 fill-zinc-950 text-zinc-950 ml-0.5" />
                    Play
                  </Link>

                  <div className="flex items-center rounded-full border border-white/20 bg-white/12 md:backdrop-blur-md shadow-md overflow-hidden shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                        startTransition(() => setModalPosition({
                          x: rect.left,
                          y: rect.top - 8,
                          align: 'bottom',
                        }));
                      }}
                      className={`flex h-11 w-11 sm:h-11 sm:w-12 items-center justify-center transition-colors cursor-pointer ${
                        isLogged ? 'text-emerald-400 hover:bg-emerald-500/20' : 'text-white hover:bg-white/10'
                      }`}
                      title="Add to Watchlist"
                    >
                      {isLogged ? <Check className="h-4.5 w-4.5" /> : <Plus className="h-4.5 w-4.5" />}
                    </button>

                    <div className="h-5 w-px bg-white/15" />

                    <Link
                      href={`/${(movie.mediaKind || 'movie') === 'movie' ? 'movies' : movie.mediaKind}/${movie.id}`}
                      draggable={false}
                      className="flex h-11 w-11 sm:h-11 sm:w-12 items-center justify-center text-white hover:bg-white/10 transition-colors"
                      aria-label="Details"
                    >
                      <Info className="h-4.5 w-4.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Slide Pagination Dots aligned vertically with hero action row */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-0.5 z-20 md:left-auto md:translate-x-0 md:bottom-auto md:top-[66%] md:right-8 lg:right-12">
        {movies.map((_, index) => {
          const isActive = index === activeIndex;
          const isCompleted = index < activeIndex;

          return (
            <button
              key={index}
              type="button"
              onClick={() => goToSlide(index)}
              className="grid h-7 px-0.5 place-items-center cursor-pointer group/dot"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={isActive ? 'true' : undefined}
            >
              {isActive ? (
                <span className="relative h-1.5 w-6 sm:w-7 rounded-full bg-white/35 overflow-hidden">
                  <span
                    key={activeIndex}
                    className="block h-full w-full rounded-full bg-white origin-left animate-hero-progress"
                    style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
                  />
                </span>
              ) : (
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    isCompleted ? 'bg-white' : 'bg-white/35 group-hover/dot:bg-white/60'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Watchlist Modal Editor */}
      <WatchlistModal
        isOpen={Boolean(modalPosition)}
        onClose={() => setModalPosition(null)}
        position={modalPosition}
        media={movies[activeIndex] ? {
          mediaId: movies[activeIndex].id,
          mediaKind: movies[activeIndex].mediaKind || 'movie',
          title: movies[activeIndex].title,
          posterPath: movies[activeIndex].posterPath,
          backdropPath: movies[activeIndex].backdropPath,
          logoPath: modalPosition ? use(logos[activeIndex]) : undefined,
          releaseYear: movies[activeIndex].releaseYear,
          voteAverage: movies[activeIndex].voteAverage,
          genres: movies[activeIndex].genres,
        } : null}
      />
    </section>
  );
}
