'use client';

import React, { useMemo } from 'react';
import { WatchlistItem } from '@/features/watchlist/types';
import Link from 'next/link';
import { Star, History, Trophy, ArrowDownRight, type LucideIcon } from 'lucide-react';

interface RecordsAnalyticsProps {
  items: WatchlistItem[];
}

export function RecordsAnalytics({ items }: RecordsAnalyticsProps) {
  const records = useMemo(() => {
    if (items.length === 0) return null;

    const ratedItems = items
      .filter(i => typeof i.userRating === 'number')
      .sort((a, b) => b.userRating! - a.userRating!);
    const highestRated = ratedItems.length > 0 ? ratedItems[0] : null;
    const lowestRated = ratedItems.length > 1 ? ratedItems[ratedItems.length - 1] : null;

    const timeItems = [...items]
      .filter(i => i.createdAt)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const firstWatched = timeItems.length > 0 ? timeItems[0] : null;
    const recentlyWatched = timeItems.length > 1 ? timeItems[timeItems.length - 1] : null;

    return { highestRated, lowestRated, firstWatched, recentlyWatched };
  }, [items]);

  if (!records) return null;

  const cards: { title: string; item: WatchlistItem | null; icon: LucideIcon; accent: string }[] = [
    { title: 'Highest Rated', item: records.highestRated, icon: Trophy, accent: 'text-amber-400' },
    { title: 'Lowest Rated', item: records.lowestRated, icon: ArrowDownRight, accent: 'text-zinc-400' },
    { title: 'First Logged', item: records.firstWatched, icon: History, accent: 'text-blue-400' },
    { title: 'Most Recent', item: records.recentlyWatched, icon: History, accent: 'text-emerald-400' },
  ];

  const visibleCards = cards.filter(c => c.item !== null);
  if (visibleCards.length === 0) return null;

  return (
    <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white tracking-tight">Library Milestones</h2>
        <p className="text-sm text-zinc-400">Standout entries across your watch history.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visibleCards.map(({ title, item, icon: Icon, accent }) => {
          if (!item) return null;
          const href = item.mediaKind === 'movie' ? `/movies/${item.mediaId}` : `/tv/${item.mediaId}`;

          return (
            <Link
              key={title}
              href={href}
              className="group flex gap-3.5 rounded-xl border border-white/8 bg-zinc-950/70 p-3.5 hover:border-white/20 hover:bg-zinc-900 transition-colors"
            >
              <div className="w-16 shrink-0 aspect-[2/3] rounded-lg overflow-hidden border border-white/10 bg-zinc-800">
                <img
                  src={item.posterPath}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex flex-col justify-between min-w-0 py-0.5">
                <div>
                  <div className={`flex items-center gap-1.5 text-xs font-medium mb-1 ${accent}`}>
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{title}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-white line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                    {item.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-400 mt-2">
                  {typeof item.userRating === 'number' && (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                      <Star className="h-3 w-3 fill-amber-400" />
                      {item.userRating.toFixed(1)}
                    </span>
                  )}
                  {item.releaseYear && <span>{item.releaseYear}</span>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
