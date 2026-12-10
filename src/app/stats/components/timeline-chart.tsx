'use client';

import React, { useMemo, useState } from 'react';
import { WatchlistItem } from '@/features/watchlist/types';

export interface TimelineSelection {
  key: string;
  label: string;
  mode: 'months' | 'years';
}

interface TimelineChartProps {
  items: WatchlistItem[];
  selectedPeriod: TimelineSelection | null;
  onSelectPeriod: (selection: TimelineSelection | null) => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function TimelineChart({ items, selectedPeriod, onSelectPeriod }: TimelineChartProps) {
  const [viewMode, setViewMode] = useState<'auto' | 'months' | 'years'>('auto');

  const data = useMemo(() => {
    const yearMonthMap = new Map<string, { total: number; movies: number; series: number; anime: number }>();
    const yearMap = new Map<string, { total: number; movies: number; series: number; anime: number }>();

    items.forEach(item => {
      if (!item.createdAt) return;
      const d = new Date(item.createdAt);
      if (isNaN(d.getTime())) return;

      const year = d.getFullYear().toString();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const key = `${year}-${month}`;

      const isAnime = item.genres?.includes('Animation');
      const bucketType = isAnime ? 'anime' : item.mediaKind === 'movie' ? 'movies' : 'series';

      const ym = yearMonthMap.get(key) || { total: 0, movies: 0, series: 0, anime: 0 };
      ym.total++;
      ym[bucketType]++;
      yearMonthMap.set(key, ym);

      const y = yearMap.get(year) || { total: 0, movies: 0, series: 0, anime: 0 };
      y.total++;
      y[bucketType]++;
      yearMap.set(year, y);
    });

    const years = Array.from(yearMap.keys()).sort();
    if (years.length === 0) return { mode: 'none' as const, bars: [] };

    const resolvedMode: 'months' | 'years' =
      viewMode === 'auto' ? (years.length === 1 ? 'months' : 'years') : viewMode;

    if (resolvedMode === 'months') {
      const targetYear = years[years.length - 1];
      const bars = MONTH_NAMES.map((label, idx) => {
        const key = `${targetYear}-${String(idx + 1).padStart(2, '0')}`;
        const counts = yearMonthMap.get(key) || { total: 0, movies: 0, series: 0, anime: 0 };
        return {
          key,
          label: years.length > 1 ? `${label} '${targetYear.slice(-2)}` : label,
          fullLabel: `${label} ${targetYear}`,
          ...counts,
        };
      });
      return { mode: 'months' as const, targetYear, bars, hasMultipleYears: years.length > 1 };
    }

    const bars = years.map(y => {
      const counts = yearMap.get(y) || { total: 0, movies: 0, series: 0, anime: 0 };
      return {
        key: y,
        label: y,
        fullLabel: y,
        ...counts,
      };
    });
    return { mode: 'years' as const, bars, hasMultipleYears: years.length > 1 };
  }, [items, viewMode]);

  if (data.mode === 'none') {
    return null;
  }

  const maxVal = Math.max(...data.bars.map(b => b.total), 1);
  const totalLogged = data.bars.reduce((sum, b) => sum + b.total, 0);

  return (
    <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-tight">Activity Timeline</h2>
          <p className="text-sm text-zinc-400">
            {totalLogged} logged {totalLogged === 1 ? 'title' : 'titles'} — click any bar to inspect
          </p>
        </div>

        {data.hasMultipleYears && (
          <div className="inline-flex items-center rounded-lg bg-zinc-950 p-1 border border-white/8 self-start">
            <button
              type="button"
              onClick={() => setViewMode('years')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                data.mode === 'years'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Yearly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('months')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                data.mode === 'months'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Monthly
            </button>
          </div>
        )}
      </div>

      <div className="h-52 flex items-end gap-2 sm:gap-3 pt-8 pb-1">
        {data.bars.map(bar => {
          const heightPct = (bar.total / maxVal) * 100;
          const isSelected = selectedPeriod?.key === bar.key;
          const isDimmed = selectedPeriod !== null && !isSelected;

          return (
            <button
              key={bar.key}
              type="button"
              disabled={bar.total === 0}
              onClick={() => {
                if (bar.total === 0) return;
                onSelectPeriod(
                  isSelected
                    ? null
                    : { key: bar.key, label: bar.fullLabel, mode: data.mode }
                );
              }}
              aria-pressed={isSelected}
              aria-label={`${bar.fullLabel}: ${bar.total} titles`}
              className={`flex flex-col items-center flex-1 min-w-[24px] h-full justify-end group focus:outline-none ${
                bar.total > 0 ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="w-full flex-1 flex justify-center items-end relative">
                {/* Hover / Active Value */}
                <div
                  className={`absolute -top-7 px-2 py-0.5 rounded bg-zinc-800 border border-white/10 text-[11px] font-mono tabular-nums text-white whitespace-nowrap pointer-events-none transition-opacity z-10 ${
                    isSelected
                      ? 'opacity-100 border-red-500/40'
                      : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                  }`}
                >
                  {bar.total}
                </div>

                {/* Stacked-feel bar */}
                <div
                  className={`w-full max-w-[36px] rounded-t-md transition-all duration-300 ${
                    isSelected
                      ? 'bg-red-500 ring-2 ring-red-400/50'
                      : isDimmed
                        ? 'bg-red-500/25 group-hover:bg-red-500/60'
                        : bar.total > 0
                          ? 'bg-red-500/75 group-hover:bg-red-500'
                          : 'bg-zinc-800/40'
                  }`}
                  style={{
                    height: bar.total > 0 ? `${Math.max(heightPct, 6)}%` : '2px',
                  }}
                />
              </div>

              <span
                className={`mt-2.5 text-[11px] font-mono tabular-nums transition-colors ${
                  isSelected
                    ? 'text-white font-semibold'
                    : 'text-zinc-500 group-hover:text-zinc-300'
                }`}
              >
                {bar.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
