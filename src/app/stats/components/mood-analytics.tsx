'use client';

import React, { useMemo } from 'react';
import { WatchlistItem } from '@/features/watchlist/types';

interface MoodAnalyticsProps {
  items: WatchlistItem[];
  selectedMood: string | null;
  onSelectMood: (mood: string | null) => void;
}

export function MoodAnalytics({
  items,
  selectedMood,
  onSelectMood,
}: MoodAnalyticsProps) {
  const moodsData = useMemo(() => {
    const moodMap = new Map<string, { count: number; totalRating: number; ratedCount: number }>();

    items.forEach(item => {
      (item.moods || []).forEach(mood => {
        const existing = moodMap.get(mood) || { count: 0, totalRating: 0, ratedCount: 0 };
        existing.count++;
        if (typeof item.userRating === 'number') {
          existing.totalRating += item.userRating;
          existing.ratedCount++;
        }
        moodMap.set(mood, existing);
      });
    });

    return Array.from(moodMap.entries())
      .map(([mood, data]) => ({
        mood,
        count: data.count,
        avgRating: data.ratedCount > 0 ? (data.totalRating / data.ratedCount).toFixed(1) : null,
      }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  if (moodsData.length === 0) return null;

  return (
    <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white tracking-tight">Emotional Profile</h2>
        <p className="text-sm text-zinc-400">
          Moods tagged across your watches — click to filter
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {moodsData.slice(0, 8).map(data => {
          const isSelected = selectedMood === data.mood;
          const isDimmed = selectedMood !== null && !isSelected;

          return (
            <button
              key={data.mood}
              type="button"
              onClick={() => onSelectMood(isSelected ? null : data.mood)}
              aria-pressed={isSelected}
              className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-amber-500/12 border-amber-500/40'
                  : isDimmed
                    ? 'bg-zinc-950/40 border-white/5 opacity-55 hover:opacity-100'
                    : 'bg-zinc-950/60 border-white/5 hover:border-white/15'
              }`}
            >
              <div className="min-w-0 pr-2">
                <div className="text-sm font-medium text-white truncate">{data.mood}</div>
                <div className="text-xs text-zinc-400 font-mono tabular-nums mt-0.5">
                  {data.count} {data.count === 1 ? 'title' : 'titles'}
                </div>
              </div>
              {data.avgRating && (
                <div className="text-right shrink-0">
                  <div className="text-base font-mono tabular-nums font-semibold text-amber-400">
                    {data.avgRating}
                  </div>
                  <div className="text-[11px] text-zinc-500">avg</div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
