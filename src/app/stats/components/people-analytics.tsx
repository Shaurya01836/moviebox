'use client';

import React, { useMemo } from 'react';
import { WatchlistItem, Person } from '@/features/watchlist/types';

interface PeopleAnalyticsProps {
  items: WatchlistItem[];
}

export function PeopleAnalytics({ items }: PeopleAnalyticsProps) {
  const actorsData = useMemo(() => {
    const map = new Map<string, { person: Person; count: number; totalRating: number; ratedCount: number }>();

    items.forEach(item => {
      (item.favoriteActors || []).forEach(actor => {
        const existing = map.get(actor.id) || { person: actor, count: 0, totalRating: 0, ratedCount: 0 };
        existing.count++;
        if (typeof item.userRating === 'number') {
          existing.totalRating += item.userRating;
          existing.ratedCount++;
        }
        map.set(actor.id, existing);
      });
    });

    return Array.from(map.values())
      .map(d => ({
        ...d,
        avgRating: d.ratedCount > 0 ? (d.totalRating / d.ratedCount).toFixed(1) : null,
      }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  const charsData = useMemo(() => {
    const map = new Map<string, { person: Person; count: number }>();

    items.forEach(item => {
      (item.favoriteCharacters || []).forEach(char => {
        const existing = map.get(char.id) || { person: char, count: 0 };
        existing.count++;
        map.set(char.id, existing);
      });
    });

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [items]);

  if (actorsData.length === 0 && charsData.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {actorsData.length > 0 && (
        <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white tracking-tight">Favorite Actors</h2>
            <p className="text-sm text-zinc-400">Performers you revisit most often.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {actorsData.slice(0, 6).map(data => (
              <div
                key={data.person.id}
                className="flex items-center gap-3 rounded-xl bg-zinc-950/60 border border-white/5 p-2.5"
              >
                <div className="w-11 h-11 rounded-lg overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                  {data.person.profilePath ? (
                    <img
                      src={data.person.profilePath}
                      alt={data.person.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 font-semibold text-sm">
                      {data.person.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">{data.person.name}</div>
                  <div className="text-xs text-zinc-400 font-mono tabular-nums">
                    {data.count}× {data.avgRating ? `· ${data.avgRating}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {charsData.length > 0 && (
        <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white tracking-tight">Favorite Characters</h2>
            <p className="text-sm text-zinc-400">Fictional icons you connected with.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {charsData.slice(0, 12).map(data => (
              <div
                key={data.person.id}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-950/60 border border-white/5 px-3 py-2 text-sm"
              >
                <span className="font-medium text-white">{data.person.name}</span>
                <span className="text-xs font-mono tabular-nums text-zinc-400">{data.count}×</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
