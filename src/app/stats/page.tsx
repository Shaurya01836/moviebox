'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BarChart3, ChevronDown, Star, X } from 'lucide-react';
import { useWatchlist } from '@/features/watchlist/context/watchlist-context';
import { useCollections } from '@/features/collections/context/collections-context';
import { useAuth } from '@/features/auth/context/auth-context';
import { AuthModal } from '@/features/auth/components/auth-modal';
import { Button } from '@/components/ui/button';
import { TimelineChart, TimelineSelection } from './components/timeline-chart';
import { RatingDistribution, RatingBucketSelection } from './components/rating-distribution';
import { GenreAnalytics } from './components/genre-analytics';
import { MoodAnalytics } from './components/mood-analytics';
import { PeopleAnalytics } from './components/people-analytics';
import { RecordsAnalytics } from './components/records-analytics';
import { CollectionAnalytics } from './components/collection-analytics';
import { WatchStatus, WATCH_STATUS_CONFIG, WatchlistItem } from '@/features/watchlist/types';

type MediaFilter = 'all' | 'movie' | 'series' | 'anime';

const MEDIA_FILTERS: { id: MediaFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'movie', label: 'Movies' },
  { id: 'series', label: 'Series' },
  { id: 'anime', label: 'Anime' },
];

const STATUS_BAR_COLORS: Record<WatchStatus, string> = {
  watched: 'bg-emerald-500',
  watching: 'bg-amber-400',
  watchlist: 'bg-blue-500',
  paused: 'bg-zinc-400',
  dropped: 'bg-red-500',
};

function matchesMediaType(item: WatchlistItem, filter: MediaFilter) {
  if (filter === 'all') return true;
  const isAnime = item.genres?.includes('Animation');
  if (filter === 'anime') return Boolean(isAnime);
  if (filter === 'movie') return item.mediaKind === 'movie' && !isAnime;
  return item.mediaKind === 'tv' && !isAnime;
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { items, isLoading: isWatchlistLoading } = useWatchlist();
  const { collections, isLoading: isCollectionsLoading } = useCollections();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<'all' | number>('all');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [statusFilter, setStatusFilter] = useState<WatchStatus | 'all'>('all');

  // Chart drill-down selections
  const [selectedPeriod, setSelectedPeriod] = useState<TimelineSelection | null>(null);
  const [selectedBucket, setSelectedBucket] = useState<RatingBucketSelection | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    items.forEach(item => {
      if (!item.createdAt) return;
      const date = new Date(item.createdAt);
      if (!isNaN(date.getTime())) years.add(date.getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [items]);

  // Top-level filtered items (Year + Media Type + Status)
  const activeItems = useMemo(() => {
    return items.filter(item => {
      if (selectedYear !== 'all') {
        if (!item.createdAt) return false;
        const date = new Date(item.createdAt);
        if (isNaN(date.getTime()) || date.getFullYear() !== selectedYear) return false;
      }
      if (!matchesMediaType(item, mediaFilter)) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
  }, [items, selectedYear, mediaFilter, statusFilter]);

  // Status counts for the composition bar (before statusFilter, so all segments remain clickable)
  const statusBreakdown = useMemo(() => {
    const baseItems = items.filter(item => {
      if (selectedYear !== 'all') {
        if (!item.createdAt) return false;
        const date = new Date(item.createdAt);
        if (isNaN(date.getTime()) || date.getFullYear() !== selectedYear) return false;
      }
      return matchesMediaType(item, mediaFilter);
    });

    const counts: Record<WatchStatus, number> = {
      watched: 0,
      watching: 0,
      watchlist: 0,
      paused: 0,
      dropped: 0,
    };

    baseItems.forEach(item => {
      if (counts[item.status] !== undefined) {
        counts[item.status]++;
      }
    });

    return { total: baseItems.length, counts };
  }, [items, selectedYear, mediaFilter]);

  const stats = useMemo(() => {
    const movies = activeItems.filter(i => i.mediaKind === 'movie' && !i.genres?.includes('Animation'));
    const series = activeItems.filter(i => i.mediaKind === 'tv' && !i.genres?.includes('Animation'));
    const anime = activeItems.filter(i => i.genres?.includes('Animation'));

    const rated = activeItems.filter(i => typeof i.userRating === 'number');
    const avgRating =
      rated.length > 0
        ? (rated.reduce((sum, i) => sum + i.userRating!, 0) / rated.length).toFixed(1)
        : '—';

    const watchedCount = activeItems.filter(i => i.status === 'watched').length;
    const completionRate =
      activeItems.length > 0 ? Math.round((watchedCount / activeItems.length) * 100) : 0;

    return {
      total: activeItems.length,
      movies: movies.length,
      series: series.length,
      anime: anime.length,
      avgRating,
      ratedCount: rated.length,
      watchedCount,
      completionRate,
    };
  }, [activeItems]);

  const hasDrilldown = Boolean(
    selectedPeriod || selectedBucket || selectedGenre || selectedMood
  );

  // Titles matching active chart drill-down selections
  const drilldownItems = useMemo(() => {
    if (!hasDrilldown) return [];

    return activeItems.filter(item => {
      if (selectedPeriod) {
        if (!item.createdAt) return false;
        const d = new Date(item.createdAt);
        if (isNaN(d.getTime())) return false;
        const key =
          selectedPeriod.mode === 'years'
            ? d.getFullYear().toString()
            : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (key !== selectedPeriod.key) return false;
      }

      if (selectedBucket) {
        if (typeof item.userRating !== 'number') return false;
        if (item.userRating < selectedBucket.min || item.userRating > selectedBucket.max) {
          return false;
        }
      }

      if (selectedGenre && !item.genres?.includes(selectedGenre)) {
        return false;
      }

      if (selectedMood && !item.moods?.includes(selectedMood)) {
        return false;
      }

      return true;
    });
  }, [activeItems, hasDrilldown, selectedPeriod, selectedBucket, selectedGenre, selectedMood]);

  const clearDrilldown = () => {
    setSelectedPeriod(null);
    setSelectedBucket(null);
    setSelectedGenre(null);
    setSelectedMood(null);
  };

  const resetAllFilters = () => {
    setSelectedYear('all');
    setMediaFilter('all');
    setStatusFilter('all');
    clearDrilldown();
  };

  const isLoading = isWatchlistLoading || isCollectionsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#090B10]">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-zinc-800 border-t-red-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col min-h-screen bg-[#090B10] px-4 items-center justify-center">
        <div className="max-w-md w-full text-center space-y-5 border border-white/10 bg-zinc-900/60 p-8 rounded-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20 text-red-500">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Viewing Analytics
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Sign in to explore your watch activity, rating distribution, and genre preferences.
            </p>
          </div>
          <Button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full rounded-xl bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
          >
            Sign in to view
          </Button>
        </div>
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          defaultMode="login"
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col min-h-screen bg-[#090B10] px-4 items-center justify-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 mb-5">
          <BarChart3 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">No watch data yet</h1>
        <p className="text-sm text-zinc-400 max-w-md mb-6">
          Add movies, series, or anime to your library to unlock your viewing analytics.
        </p>
        <Link href="/search">
          <Button variant="primary" className="rounded-xl px-6 font-semibold">
            Browse catalog
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#090B10] pb-24 pt-20 sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full space-y-8">
        {/* HEADER & FILTER TOOLBAR */}
        <header className="flex flex-col gap-6 border-b border-white/8 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Viewing Analytics
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 mt-1">
                Interactive breakdown of your watch history, ratings, and library habits.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Media Type Segmented Control */}
              <div className="inline-flex items-center rounded-xl bg-zinc-900/80 p-1 border border-white/8">
                {MEDIA_FILTERS.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMediaFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                      mediaFilter === tab.id
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Year Filter */}
              {availableYears.length > 0 && (
                <div className="relative inline-flex">
                  <select
                    aria-label="Filter by year"
                    value={selectedYear}
                    onChange={e =>
                      setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="appearance-none bg-zinc-900/80 border border-white/8 rounded-xl py-2 pl-3.5 pr-9 text-xs font-medium text-white hover:bg-zinc-800 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500/50 cursor-pointer"
                  >
                    <option value="all">All time</option>
                    {availableYears.map(year => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
                </div>
              )}
            </div>
          </div>

          {/* KPI STRIP + INTERACTIVE STATUS BAR */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-xl border border-white/8 bg-zinc-900/50 p-4">
              <div className="text-xs font-medium text-zinc-400">Library</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1">
                {stats.total}
              </div>
              <div className="text-xs text-zinc-500 font-mono tabular-nums mt-1">
                {stats.movies}M · {stats.series}S · {stats.anime}A
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-zinc-900/50 p-4">
              <div className="text-xs font-medium text-zinc-400">Completed</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1">
                {stats.watchedCount}
              </div>
              <div className="text-xs text-emerald-400 font-mono tabular-nums mt-1">
                {stats.completionRate}% completion rate
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-zinc-900/50 p-4">
              <div className="text-xs font-medium text-zinc-400">Average Score</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-amber-400 mt-1">
                {stats.avgRating}
              </div>
              <div className="text-xs text-zinc-500 font-mono tabular-nums mt-1">
                {stats.ratedCount} rated titles
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-zinc-900/50 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-400">Status Mix</span>
                {statusFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Segmented Status Bar */}
              <div className="h-2.5 w-full rounded-full bg-zinc-950 overflow-hidden flex gap-0.5 my-2">
                {(Object.keys(WATCH_STATUS_CONFIG) as WatchStatus[]).map(statusKey => {
                  const count = statusBreakdown.counts[statusKey];
                  if (count === 0 || statusBreakdown.total === 0) return null;
                  const pct = (count / statusBreakdown.total) * 100;
                  const isActive = statusFilter === statusKey;
                  const isDimmed = statusFilter !== 'all' && !isActive;

                  return (
                    <button
                      key={statusKey}
                      type="button"
                      title={`${WATCH_STATUS_CONFIG[statusKey].label}: ${count}`}
                      onClick={() => setStatusFilter(isActive ? 'all' : statusKey)}
                      className={`h-full transition-opacity cursor-pointer ${STATUS_BAR_COLORS[statusKey]} ${
                        isDimmed ? 'opacity-30 hover:opacity-75' : 'opacity-100'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                {(Object.keys(WATCH_STATUS_CONFIG) as WatchStatus[]).map(statusKey => {
                  const count = statusBreakdown.counts[statusKey];
                  if (count === 0) return null;
                  const isActive = statusFilter === statusKey;
                  return (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setStatusFilter(isActive ? 'all' : statusKey)}
                      className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                        isActive ? 'text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${STATUS_BAR_COLORS[statusKey]}`} />
                      {WATCH_STATUS_CONFIG[statusKey].label} {count}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        {/* EMPTY FILTER STATE */}
        {activeItems.length === 0 ? (
          <div className="rounded-2xl border border-white/8 bg-zinc-900/50 p-12 text-center">
            <p className="text-base font-medium text-white">No titles match the current filters.</p>
            <p className="text-sm text-zinc-400 mt-1 mb-5">
              Try switching the media type, year, or watch status.
            </p>
            <Button
              onClick={resetAllFilters}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium px-4 py-2 cursor-pointer"
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <>
            {/* ACTIVE DRILL-DOWN EXPLORER */}
            {hasDrilldown && (
              <section className="rounded-2xl border border-red-500/25 bg-zinc-900/70 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      Filtered Titles ({drilldownItems.length})
                    </span>
                    {selectedPeriod && (
                      <button
                        type="button"
                        onClick={() => setSelectedPeriod(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/15 border border-red-500/30 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/25 cursor-pointer"
                      >
                        {selectedPeriod.label}
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    {selectedBucket && (
                      <button
                        type="button"
                        onClick={() => setSelectedBucket(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        Rated {selectedBucket.label}
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    {selectedGenre && (
                      <button
                        type="button"
                        onClick={() => setSelectedGenre(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 text-xs text-blue-300 hover:bg-blue-500/25 cursor-pointer"
                      >
                        {selectedGenre}
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    {selectedMood && (
                      <button
                        type="button"
                        onClick={() => setSelectedMood(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-xs text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                      >
                        {selectedMood}
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={clearDrilldown}
                    className="text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Clear selection
                  </button>
                </div>

                {drilldownItems.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-2">
                    No titles match all selected chart filters together.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
                    {drilldownItems.slice(0, 12).map(item => (
                      <Link
                        key={item.id}
                        href={item.mediaKind === 'movie' ? `/movies/${item.mediaId}` : `/tv/${item.mediaId}`}
                        className="group rounded-xl bg-zinc-950/70 border border-white/8 p-2 hover:border-white/20 transition-colors"
                      >
                        <div className="aspect-[2/3] w-full rounded-lg overflow-hidden bg-zinc-800 mb-2">
                          <img
                            src={item.posterPath}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="text-xs font-medium text-white truncate group-hover:text-red-400 transition-colors">
                          {item.title}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                          <span>{item.releaseYear || '—'}</span>
                          {typeof item.userRating === 'number' && (
                            <span className="inline-flex items-center gap-0.5 text-amber-400">
                              <Star className="h-2.5 w-2.5 fill-amber-400" />
                              {item.userRating.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* TIMELINE */}
            <TimelineChart
              items={activeItems}
              selectedPeriod={selectedPeriod}
              onSelectPeriod={setSelectedPeriod}
            />

            {/* RATINGS & GENRES */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <RatingDistribution
                  items={activeItems}
                  selectedBucket={selectedBucket}
                  onSelectBucket={setSelectedBucket}
                />
              </div>
              <div className="lg:col-span-2">
                <GenreAnalytics
                  items={activeItems}
                  selectedGenre={selectedGenre}
                  onSelectGenre={setSelectedGenre}
                />
              </div>
            </section>

            {/* MILESTONES */}
            <RecordsAnalytics items={activeItems} />

            {/* MOODS */}
            <MoodAnalytics
              items={activeItems}
              selectedMood={selectedMood}
              onSelectMood={setSelectedMood}
            />

            {/* PEOPLE */}
            <PeopleAnalytics items={activeItems} />

            {/* COLLECTIONS */}
            <CollectionAnalytics collections={collections} items={activeItems} />
          </>
        )}
      </div>
    </div>
  );
}
