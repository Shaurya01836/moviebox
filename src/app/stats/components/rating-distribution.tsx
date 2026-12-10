'use client';

import React, { useMemo } from 'react';
import { WatchlistItem, AspectRatings } from '@/features/watchlist/types';

export interface RatingBucketSelection {
  label: string;
  min: number;
  max: number;
}

interface RatingDistributionProps {
  items: WatchlistItem[];
  selectedBucket: RatingBucketSelection | null;
  onSelectBucket: (bucket: RatingBucketSelection | null) => void;
}

const ASPECT_LABELS: { key: keyof AspectRatings; label: string }[] = [
  { key: 'story', label: 'Story' },
  { key: 'characters', label: 'Characters' },
  { key: 'acting', label: 'Acting' },
  { key: 'visuals', label: 'Visuals' },
  { key: 'music', label: 'Music' },
  { key: 'rewatchability', label: 'Rewatch' },
];

export function RatingDistribution({
  items,
  selectedBucket,
  onSelectBucket,
}: RatingDistributionProps) {
  const { buckets, totalRated, userAvg, tmdbAvg, aspects } = useMemo(() => {
    const bucketList = [
      { label: '10', min: 10.0, max: 10.0, count: 0 },
      { label: '9', min: 9.0, max: 9.9, count: 0 },
      { label: '8', min: 8.0, max: 8.9, count: 0 },
      { label: '7', min: 7.0, max: 7.9, count: 0 },
      { label: '6', min: 6.0, max: 6.9, count: 0 },
      { label: '5', min: 5.0, max: 5.9, count: 0 },
      { label: '<5', min: 0.0, max: 4.9, count: 0 },
    ];

    let userSum = 0;
    let userCount = 0;
    let tmdbSum = 0;
    let tmdbCount = 0;

    const aspectTotals: Record<keyof AspectRatings, { sum: number; count: number }> = {
      story: { sum: 0, count: 0 },
      characters: { sum: 0, count: 0 },
      acting: { sum: 0, count: 0 },
      visuals: { sum: 0, count: 0 },
      music: { sum: 0, count: 0 },
      rewatchability: { sum: 0, count: 0 },
    };

    items.forEach(item => {
      if (typeof item.userRating === 'number') {
        userSum += item.userRating;
        userCount++;

        if (typeof item.voteAverage === 'number' && item.voteAverage > 0) {
          tmdbSum += item.voteAverage;
          tmdbCount++;
        }

        for (const b of bucketList) {
          if (item.userRating >= b.min && item.userRating <= b.max) {
            b.count++;
            break;
          }
        }
      }

      if (item.aspects) {
        ASPECT_LABELS.forEach(({ key }) => {
          const val = item.aspects?.[key];
          if (typeof val === 'number' && val > 0) {
            aspectTotals[key].sum += val;
            aspectTotals[key].count++;
          }
        });
      }
    });

    const aspectList = ASPECT_LABELS.map(({ key, label }) => ({
      key,
      label,
      avg: aspectTotals[key].count > 0 ? aspectTotals[key].sum / aspectTotals[key].count : null,
      count: aspectTotals[key].count,
    })).filter(a => a.avg !== null);

    return {
      buckets: bucketList,
      totalRated: userCount,
      userAvg: userCount > 0 ? userSum / userCount : null,
      tmdbAvg: tmdbCount > 0 ? tmdbSum / tmdbCount : null,
      aspects: aspectList,
    };
  }, [items]);

  if (totalRated === 0) {
    return (
      <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6 h-full flex flex-col justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-tight">Rating Distribution</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Rate titles in your library to see your score curve and taste comparison.
          </p>
        </div>
        <div className="mt-6 py-8 text-center border border-dashed border-white/10 rounded-xl text-xs text-zinc-500">
          No ratings logged for this filter yet.
        </div>
      </div>
    );
  }

  const maxVal = Math.max(...buckets.map(d => d.count), 1);
  const delta = userAvg !== null && tmdbAvg !== null ? userAvg - tmdbAvg : null;

  return (
    <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6 h-full flex flex-col justify-between gap-6">
      <div>
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-white tracking-tight">Rating Distribution</h2>
            <p className="text-sm text-zinc-400">Click a score row to filter titles</p>
          </div>
          {delta !== null && (
            <div className="text-right shrink-0">
              <div className="text-xs font-mono tabular-nums text-zinc-400">
                vs TMDB{' '}
                <span className={delta >= 0 ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                  {delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {buckets.map(bucket => {
            const widthPct = (bucket.count / maxVal) * 100;
            const isSelected = selectedBucket?.label === bucket.label;
            const isDimmed = selectedBucket !== null && !isSelected;

            return (
              <button
                key={bucket.label}
                type="button"
                disabled={bucket.count === 0}
                onClick={() => {
                  if (bucket.count === 0) return;
                  onSelectBucket(
                    isSelected
                      ? null
                      : { label: bucket.label, min: bucket.min, max: bucket.max }
                  );
                }}
                aria-pressed={isSelected}
                className={`flex items-center gap-3 py-1 px-1.5 -mx-1.5 rounded-lg transition-colors text-left ${
                  bucket.count > 0 ? 'cursor-pointer hover:bg-white/5' : 'cursor-default opacity-50'
                } ${isSelected ? 'bg-white/8 ring-1 ring-emerald-500/40' : ''}`}
              >
                <span className="w-7 shrink-0 text-right text-xs font-mono tabular-nums text-zinc-400">
                  {bucket.label}
                </span>
                <div className="flex-1 h-5 bg-zinc-950 rounded-md overflow-hidden border border-white/5">
                  <div
                    className={`h-full rounded-md transition-all duration-500 ${
                      isSelected
                        ? 'bg-emerald-400'
                        : isDimmed
                          ? 'bg-emerald-500/30'
                          : 'bg-emerald-500/80'
                    }`}
                    style={{
                      width: `${widthPct}%`,
                      minWidth: bucket.count > 0 ? '6px' : '0',
                    }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-xs font-mono tabular-nums text-zinc-200">
                  {bucket.count > 0 ? bucket.count : '—'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {aspects.length > 0 && (
        <div className="pt-4 border-t border-white/8">
          <div className="text-xs font-medium text-zinc-400 mb-3">Aspect Averages</div>
          <div className="grid grid-cols-3 gap-2">
            {aspects.map(aspect => (
              <div
                key={aspect.key}
                className="rounded-lg bg-zinc-950/70 border border-white/5 px-2.5 py-2"
              >
                <div className="text-[11px] text-zinc-400 truncate">{aspect.label}</div>
                <div className="text-sm font-mono tabular-nums font-semibold text-white mt-0.5">
                  {aspect.avg!.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
