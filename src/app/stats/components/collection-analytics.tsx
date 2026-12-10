'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { CollectionWithItems } from '@/features/collections/types';
import { WatchlistItem } from '@/features/watchlist/types';
import { Folder, ArrowUpRight } from 'lucide-react';

interface CollectionAnalyticsProps {
  collections: CollectionWithItems[];
  items: WatchlistItem[];
}

export function CollectionAnalytics({ collections, items }: CollectionAnalyticsProps) {
  const data = useMemo(() => {
    if (collections.length === 0) return null;

    const sortedCollections = [...collections].sort((a, b) => b.items.length - a.items.length);

    const itemCollectionCounts = new Map<string, number>();
    collections.forEach(c => {
      c.items.forEach(item => {
        itemCollectionCounts.set(item.mediaId, (itemCollectionCounts.get(item.mediaId) || 0) + 1);
      });
    });

    let mostCollectedId: string | null = null;
    let maxCollections = 0;
    Array.from(itemCollectionCounts.entries()).forEach(([id, count]) => {
      if (count > maxCollections) {
        maxCollections = count;
        mostCollectedId = id;
      }
    });

    const mostCollectedItem = mostCollectedId
      ? items.find(i => String(i.mediaId) === String(mostCollectedId))
      : null;

    return {
      total: collections.length,
      topCollections: sortedCollections.slice(0, 4),
      mostCollectedItem,
      maxCollections,
    };
  }, [collections, items]);

  if (!data) return null;

  return (
    <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6 flex flex-col lg:flex-row gap-6 items-stretch">
      <div className="flex-1">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-white tracking-tight">Collections</h2>
            <p className="text-sm text-zinc-400">
              {data.total} curated {data.total === 1 ? 'list' : 'lists'} in your library
            </p>
          </div>
          <Link
            href="/collections"
            className="text-xs font-medium text-zinc-300 hover:text-white inline-flex items-center gap-1"
          >
            View all
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {data.topCollections.map(col => (
            <Link
              key={col.id}
              href={`/collections/${col.id}`}
              className="flex items-center justify-between rounded-xl bg-zinc-950/60 border border-white/5 px-3.5 py-2.5 hover:border-white/15 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Folder className="h-4 w-4 text-zinc-400 shrink-0" />
                <span className="text-sm font-medium text-white truncate">{col.name}</span>
              </div>
              <span className="text-xs font-mono tabular-nums text-zinc-400 shrink-0 ml-2">
                {col.items.length}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {data.mostCollectedItem && data.maxCollections > 1 && (
        <Link
          href={
            data.mostCollectedItem.mediaKind === 'movie'
              ? `/movies/${data.mostCollectedItem.mediaId}`
              : `/tv/${data.mostCollectedItem.mediaId}`
          }
          className="lg:w-72 shrink-0 flex items-center gap-4 bg-zinc-950/70 p-4 rounded-xl border border-white/8 hover:border-white/20 transition-colors"
        >
          <div className="w-12 aspect-[2/3] rounded-md overflow-hidden border border-white/10 shrink-0 bg-zinc-800">
            <img
              src={data.mostCollectedItem.posterPath}
              alt={data.mostCollectedItem.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-400 mb-0.5">Most Collected</div>
            <div className="text-sm font-semibold text-white truncate">
              {data.mostCollectedItem.title}
            </div>
            <div className="text-xs text-red-400 font-mono tabular-nums mt-1">
              In {data.maxCollections} collections
            </div>
          </div>
        </Link>
      )}
    </div>
  );
}
