'use client';

import React, { useMemo, useState } from 'react';
import { WatchlistItem } from '@/features/watchlist/types';

interface GenreAnalyticsProps {
  items: WatchlistItem[];
  selectedGenre: string | null;
  onSelectGenre: (genre: string | null) => void;
}

export function GenreAnalytics({
  items,
  selectedGenre,
  onSelectGenre,
}: GenreAnalyticsProps) {
  const [sortBy, setSortBy] = useState<'count' | 'rating'>('count');

  const genreData = useMemo(() => {
    const map = new Map<string, { count: number; totalRating: number; ratedCount: number }>();

    items.forEach(item => {
      (item.genres || []).forEach(genre => {
        const existing = map.get(genre) || { count: 0, totalRating: 0, ratedCount: 0 };
        existing.count++;
        if (typeof item.userRating === 'number') {
          existing.totalRating += item.userRating;
          existing.ratedCount++;
        }
        map.set(genre, existing);
      });
    });

    return Array.from(map.entries()).map(([genre, data]) => ({
      genre,
      count: data.count,
      ratedCount: data.ratedCount,
      avgRating: data.ratedCount >= 1 ? data.totalRating / data.ratedCount : null,
    }));
  }, [items]);

  const sortedGenres = useMemo(() => {
    if (sortBy === 'rating') {
      return [...genreData]
        .filter(g => g.avgRating !== null)
        .sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.count - a.count)
        .slice(0, 8);
    }
    return [...genreData].sort((a, b) => b.count - a.count).slice(0, 8);
  }, [genreData, sortBy]);

  if (genreData.length === 0) return null;

  const maxCount = Math.max(...sortedGenres.map(g => g.count), 1);

  return (
    <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-tight">Genre Breakdown</h2>
          <p className="text-sm text-zinc-400">
            Click a genre to filter matching titles
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg bg-zinc-950 p-1 border border-white/8 self-start">
          <button
            type="button"
            onClick={() => setSortBy('count')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              sortBy === 'count' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Most Watched
          </button>
          <button
            type="button"
            onClick={() => setSortBy('rating')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              sortBy === 'rating' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Highest Rated
          </button>
        </div>
      </div>

      {sortedGenres.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-xs text-zinc-500 border border-dashed border-white/10 rounded-xl">
          No rated titles in these genres yet.
        </div>
      ) : (
        <div className="space-y-2.5 flex-1">
          {sortedGenres.map(data => {
            const widthPct =
              sortBy === 'rating' && data.avgRating !== null
                ? (data.avgRating / 10) * 100
                : (data.count / maxCount) * 100;
            const isSelected = selectedGenre === data.genre;
            const isDimmed = selectedGenre !== null && !isSelected;

            return (
              <button
                key={data.genre}
                type="button"
                onClick={() => onSelectGenre(isSelected ? null : data.genre)}
                aria-pressed={isSelected}
                className={`w-full text-left rounded-xl p-2.5 transition-colors cursor-pointer border ${
                  isSelected
                    ? 'bg-red-500/10 border-red-500/40'
                    : isDimmed
                      ? 'bg-zinc-950/40 border-white/5 opacity-55 hover:opacity-100'
                      : 'bg-zinc-950/60 border-white/5 hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-white">{data.genre}</span>
                  <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
                    {data.avgRating !== null && (
                      <span className="text-amber-400">{data.avgRating.toFixed(1)} avg</span>
                    )}
                    <span className="text-zinc-300 font-semibold">{data.count}</span>
                  </div>
                </div>
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      sortBy === 'rating' ? 'bg-amber-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.max(widthPct, 4)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
