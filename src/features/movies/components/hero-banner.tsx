'use client';

import { useState, useEffect, useRef, type PointerEvent } from 'react';
import { usePathname } from 'next/navigation';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { Play, Plus, Info, Star, Calendar, Film, Check } from 'lucide-react';
import { Movie } from '@/types/movie';
import { WatchlistModal } from '@/features/watchlist/components/watchlist-modal';
import { useWatchlist } from '@/features/watchlist/context/watchlist-context';

interface HeroBannerProps {
  movies: Movie[];
}

export function HeroBanner({ movies }: HeroBannerProps) {
  const hasLoop = movies.length > 1;
  const slides = hasLoop ? [movies[movies.length - 1], ...movies, movies[0]] : movies;

  const [trackIndex, setTrackIndex] = useState(hasLoop ? 1 : 0);
  const [disableTransition, setDisableTransition] = useState(false);
  const [modalPosition, setModalPosition] = useState<{ x: number; y: number; align?: 'top' | 'bottom' } | null>(null);
  const { getByMediaId } = useWatchlist();
  const pathname = usePathname();

  const activeIndex = hasLoop
    ? ((trackIndex - 1) % movies.length + movies.length) % movies.length
    : 0;

  const hero = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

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
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
    }

    track.current?.style.setProperty('--hero-drag', `${dx}px`);
  }

  function endGesture(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    if (!start.dragging) return;

    // Let React restore the transition and clear the offset in the same commit.
    setIsDragging(false);
    if (event.type !== 'pointerup') return;

    const dx = event.clientX - start.x;
    if (Math.abs(dx) >= 50) {
      setTrackIndex((index) => {
        const next = index + (dx < 0 ? 1 : -1);
        return Math.max(0, Math.min(slides.length - 1, next));
      });
    }
  }

  function handleTransitionEnd() {
    if (!hasLoop) return;
    if (trackIndex === 0) {
      setDisableTransition(true);
      setTrackIndex(movies.length);
    } else if (trackIndex === movies.length + 1) {
      setDisableTransition(true);
      setTrackIndex(1);
    }
  }

  useEffect(() => {
    if (!disableTransition) return;
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setDisableTransition(false));
    });
    return () => cancelAnimationFrame(raf);
  }, [disableTransition]);

  useEffect(() => {
    const element = hero.current;
    if (!element || movies.length <= 1 || isDragging || modalPosition) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    function updateTimer() {
      clearInterval(timer);
      if (!isVisible || document.hidden || motion.matches) return;

      timer = setInterval(() => {
        if (gesture.current || element?.contains(document.activeElement)) return;
        setTrackIndex((index) => (index >= slides.length - 1 ? 1 : index + 1));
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
  }, [movies.length, slides.length, trackIndex, isDragging, modalPosition]);

  if (!movies || movies.length === 0) return null;

  return (
    <section
      ref={hero}
      className="relative w-full overflow-hidden bg-zinc-950 select-none [touch-action:pan-y_pinch-zoom]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endGesture}
      onPointerCancel={endGesture}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) endGesture(event);
      }}
      onPointerLeave={(event) => {
        if (!gesture.current?.dragging) endGesture(event);
      }}
    >
      <div
        ref={track}
        onTransitionEnd={handleTransitionEnd}
        className={`flex w-full ${isDragging || disableTransition ? '' : 'transition-transform duration-500 ease-out motion-reduce:transition-none'}`}
        style={{ transform: `translateX(calc(-${trackIndex * 100}% + ${isDragging ? 'var(--hero-drag, 0px)' : '0px'}))` }}
      >
        {slides.map((movie, slideIdx) => {
          const index = hasLoop ? ((slideIdx - 1) % movies.length + movies.length) % movies.length : slideIdx;
          const genreText = movie.genres.length > 0 ? movie.genres.join(', ') : 'Action';
          const isLogged = Boolean(getByMediaId(movie.id));

          const imageOptions = {
            alt: '',
            fill: true,
            sizes: '100vw',
            loading: slideIdx === (hasLoop ? 1 : 0) ? 'eager' as const : 'lazy' as const,
          };
          const { props: backdrop } = getImageProps({
            ...imageOptions,
            src: movie.backdropPath,
            className: 'object-cover object-center md:object-top pointer-events-none',
            fetchPriority: slideIdx === (hasLoop ? 1 : 0) ? 'high' : undefined,
          });
          const poster = movie.posterPath && getImageProps({ ...imageOptions, src: movie.posterPath }).props;

          return (
            <div key={`${movie.id}-${slideIdx}`} inert={slideIdx !== trackIndex} className="relative w-full shrink-0 flex items-end">
              <picture>
                {poster && <source media="(width < 48rem)" srcSet={poster.srcSet ?? poster.src} sizes={poster.sizes} />}
                {/* getImageProps generates the responsive sources for the picture element. */}
                <img {...backdrop} alt="" draggable={false} />
              </picture>

              {/* Cinematic Vignette Overlay Gradients */}
              <div className="absolute inset-0 z-0 bg-gradient-to-t from-zinc-950 via-zinc-950/60 md:via-zinc-950/10 to-transparent pointer-events-none" />
              <div className="absolute inset-0 z-0 bg-gradient-to-r from-zinc-950/80 via-zinc-950/20 to-transparent md:w-2/3 pointer-events-none" />

              {/* Content Container */}
              <div className="relative z-10 flex min-h-[85svh] md:min-h-[580px] lg:min-h-[680px] flex-col justify-end px-4 sm:px-10 lg:px-16 pb-16 pt-[calc(5.5rem+env(safe-area-inset-top))] sm:pt-32 max-md:landscape:pt-[calc(4rem+env(safe-area-inset-top))] mx-auto max-w-7xl w-full">
                <div className={`max-w-2xl w-full flex flex-col items-center md:items-start text-center md:text-left space-y-3 sm:space-y-5 max-md:landscape:space-y-2 transition-opacity duration-300 ${index === activeIndex ? 'opacity-100' : 'opacity-0'}`}>
                  {/* Title */}
                  {movie.logoPath ? (
                    <div className="relative h-20 w-48 sm:h-28 sm:w-72 max-md:landscape:h-16 md:h-32 md:w-80 lg:h-40 lg:w-[450px] mb-1 sm:mb-2 drop-shadow-2xl pointer-events-none">
                      <Image
                        src={movie.logoPath}
                        alt={movie.title}
                        fill
                        className="object-contain object-center md:object-left"
                        sizes="(max-width: 768px) 240px, 450px"
                        loading={index === 0 ? 'eager' : 'lazy'}
                      />
                    </div>
                  ) : (
                    <h1 className="text-3xl xs:text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight text-white drop-shadow-lg leading-tight break-words max-w-full max-md:landscape:text-2xl pointer-events-none">
                      {movie.title}
                    </h1>
                  )}

                  {/* Metadata Row */}
                  <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 sm:gap-3 text-[11px] sm:text-sm font-semibold text-zinc-200 drop-shadow pointer-events-none">
                    <div className="flex items-center gap-1.5 text-amber-400 bg-amber-400/15 px-2 py-0.5 sm:py-1 rounded-md md:backdrop-blur-sm">
                      <Star className="h-3 w-3 sm:h-4 sm:w-4 fill-amber-400 text-amber-400" />
                      <span className="text-white font-bold">{movie.voteAverage}/10</span>
                    </div>
                    <span className="text-zinc-500">•</span>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-zinc-400" />
                      <span>{movie.releaseYear}</span>
                    </div>
                    <span className="text-zinc-500 hidden sm:inline">•</span>
                    <div className="flex items-center gap-1.5">
                      <Film className="h-3 w-3 sm:h-4 sm:w-4 text-zinc-400" />
                      <span className="truncate max-w-[140px] sm:max-w-none">{genreText}</span>
                    </div>
                  </div>

                  {/* Overview */}
                  <p className="hidden sm:block max-md:landscape:hidden line-clamp-2 sm:line-clamp-3 text-xs sm:text-base text-zinc-300 leading-relaxed max-w-xl drop-shadow pointer-events-none">
                    {movie.overview}
                  </p>

                  <div className="flex items-center justify-center md:justify-start gap-3 sm:gap-4 pt-3 sm:pt-4 w-full">
                    <Link href={`/play/${(movie.mediaKind || 'movie') === 'movie' ? 'movie' : movie.mediaKind}/${movie.id}${(movie.mediaKind || 'movie') !== 'movie' ? '/1/1' : ''}?from=${encodeURIComponent(pathname)}`} draggable={false}
                      className="flex min-h-11 flex-1 md:flex-none items-center justify-center gap-2 rounded-full bg-white px-5 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-sm font-bold text-zinc-950 hover:bg-zinc-200 transition-all shadow-lg hover:scale-105 active:scale-95 cursor-pointer select-none"
                    >
                      <Play className="h-4 w-4 fill-zinc-950 text-zinc-950 ml-0.5" />
                      Play
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => {
                        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                        setModalPosition({
                          x: rect.left,
                          y: rect.top - 8,
                          align: 'bottom'
                        });
                      }}
                      className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-md shrink-0 ${isLogged
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-500/30'
                        : 'bg-zinc-900/85 border-white/10 text-white hover:bg-zinc-800 hover:border-white/30 md:backdrop-blur-md'
                        }`}
                      title="Add to Watchlist"
                    >
                      {isLogged ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                    </button>

                    <Link href={`/${(movie.mediaKind || 'movie') === 'movie' ? 'movies' : movie.mediaKind}/${movie.id}`} draggable={false}
                      className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-zinc-900/85 border border-white/10 text-white hover:bg-zinc-800 hover:border-white/30 transition-all hover:scale-105 active:scale-95 cursor-pointer md:backdrop-blur-md shadow-md shrink-0"
                      aria-label="Details"
                    >
                      <Info className="h-5 w-5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide pagination with animated progress bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5 z-20 md:left-auto md:translate-x-0 md:bottom-14 md:right-12">
        {movies.map((_, index) => {
          const isActive = index === activeIndex;
          const isCompleted = index < activeIndex;

          return (
            <button
              key={index}
              type="button"
              onClick={() => setTrackIndex(hasLoop ? index + 1 : index)}
              className="grid h-8 px-1 place-items-center cursor-pointer group/dot"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={isActive ? 'true' : undefined}
            >
              {isActive ? (
                <span className="relative h-1.5 w-6 sm:h-2 sm:w-7 rounded-full bg-white/35 overflow-hidden">
                  <span
                    key={activeIndex}
                    className="block h-full w-full rounded-full bg-white origin-left animate-hero-progress"
                    style={{ animationPlayState: isDragging ? 'paused' : 'running' }}
                  />
                </span>
              ) : (
                <span
                  className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full transition-colors ${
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
          logoPath: movies[activeIndex].logoPath,
          releaseYear: movies[activeIndex].releaseYear,
          voteAverage: movies[activeIndex].voteAverage,
          genres: movies[activeIndex].genres,
        } : null}
      />
    </section>
  );
}
