'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Movie } from '@/types/movie';
import { MovieCard } from '@/components/shared/movie-card';

interface RelatedMediaSliderProps {
  title?: string;
  items?: Movie[];
}

export function RelatedMediaSlider({ title = 'You Might Also Like', items }: RelatedMediaSliderProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <section className="py-6 sm:py-10">
      <div className="flex items-center justify-between px-4 sm:px-8 lg:px-16 mx-auto max-w-[1600px] mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{title}</h2>
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scroll('left')}
            aria-label="Scroll left"
            className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            aria-label="Scroll right"
            className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="w-full overflow-x-auto scrollbar-none px-4 sm:px-8 lg:px-16 pb-2"
      >
        <div className="flex gap-3.5 sm:gap-5 w-max mx-auto max-w-[1600px]">
          {items.map((item, index) => (
            <div key={item.id} className="w-36 sm:w-44 md:w-48 lg:w-52 shrink-0">
              <MovieCard movie={item} index={index} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
