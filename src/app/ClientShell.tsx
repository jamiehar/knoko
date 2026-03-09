'use client';

import { useState, useMemo, useCallback, useOptimistic, useTransition } from 'react';
import { List, Map as MapIcon, Plus } from 'lucide-react';
import { PLACE_CATEGORIES, type Place, type PlaceCategory } from '@/types/place';
import {
  Filters,
  DEFAULT_FILTERS,
  hasActiveFilters,
  type FilterState,
} from '@/components/Filters';
import { PlaceList } from '@/components/PlaceList';
import { MapView } from '@/components/MapView';
import { ArchivedSection } from '@/components/ArchivedSection';
import { AddPlaceDialog } from '@/components/AddPlaceDialog';
import {
  toggleVisited,
  toggleStatus,
  archivePlace,
  unarchivePlace,
} from '@/app/actions/places';

type View = 'list' | 'map';

interface ClientShellProps {
  places: Place[];
  archived: Place[];
}

export function ClientShell({ places, archived }: Readonly<ClientShellProps>) {
  const [view, setView] = useState<View>('list');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [addOpen, setAddOpen] = useState(false);
  const [, startTransition] = useTransition();

  const [optimisticPlaces, updateOptimistic] = useOptimistic(
    places,
    (prev: Place[], update: { id: string; patch: Partial<Place> } | { remove: string }) => {
      if ('remove' in update) return prev.filter((p) => p.id !== update.remove);
      return prev.map((p) => (p.id === update.id ? { ...p, ...update.patch } : p));
    }
  );

  const handleFilterChange = useCallback(
    (next: FilterState) => {
      if (next.categories !== filters.categories) {
        const validSubcats = new Set(
          places
            .filter(
              (p) =>
                next.categories.length === 0 || next.categories.includes(p.category)
            )
            .map((p) => p.subcategory)
        );
        setFilters({
          ...next,
          subcategories: next.subcategories.filter((s) => validSubcats.has(s)),
        });
        return;
      }
      setFilters(next);
    },
    [filters.categories, places]
  );

  const filtered = useMemo(
    () => applyFilters(optimisticPlaces, filters),
    [optimisticPlaces, filters]
  );

  function handleToggleVisited(place: Place) {
    startTransition(async () => {
      updateOptimistic({ id: place.id, patch: { visited: !place.visited } });
      await toggleVisited(place.id, place.source);
    });
  }

  function handleToggleStatus(place: Place) {
    const next = place.status === 'saved' ? 'suggested' : 'saved';
    startTransition(async () => {
      updateOptimistic({ id: place.id, patch: { status: next } });
      await toggleStatus(place.id, place.status, place.source);
    });
  }

  function handleArchive(place: Place, note?: string) {
    startTransition(async () => {
      updateOptimistic({ remove: place.id });
      await archivePlace(place.id, note, place.source);
    });
  }

  function handleUnarchive(place: Place) {
    startTransition(async () => {
      await unarchivePlace(place.id, place.source);
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-accent text-5xl leading-none text-ink">knoko</h1>
          <p className="mt-1 text-xs text-muted lowercase tracking-wide">know korea · seoul spots</p>
        </div>
        <ViewToggle view={view} onChange={setView} />
      </header>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* Sidebar */}
        <div className="w-full shrink-0 lg:w-56 xl:w-64">
          <Filters places={optimisticPlaces} filters={filters} onChange={handleFilterChange} />
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Floating category bar */}
          <div className="sticky top-4 z-10 mb-5 -mx-1 py-1 overflow-x-auto scrollbar-none">
            <FloatingCategoryBar
              active={filters.categories}
              onChange={(cats) => handleFilterChange({ ...filters, categories: cats })}
            />
          </div>

          {/* Results bar */}
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs text-ghost lowercase">
              {filtered.length === optimisticPlaces.length
                ? `${optimisticPlaces.length} places`
                : `${filtered.length} of ${optimisticPlaces.length} places`}
            </p>
            {hasActiveFilters(filters) && (
              <p className="text-xs text-muted lowercase">filtered</p>
            )}
          </div>

          {view === 'list' ? (
            <PlaceList
              places={filtered}
              totalCount={optimisticPlaces.length}
              onToggleVisited={handleToggleVisited}
              onToggleStatus={handleToggleStatus}
              onArchive={handleArchive}
            />
          ) : (
            <div className="h-[calc(100vh-14rem)] min-h-96">
              <MapView places={filtered} />
            </div>
          )}

          {/* Archived section */}
          {archived.length > 0 && (
            <div className="mt-8">
              <ArchivedSection archived={archived} onRestore={handleUnarchive} />
            </div>
          )}
        </div>
      </div>

      {/* Add place button */}
      <button
        onClick={() => setAddOpen(true)}
        className="fixed bottom-6 right-6 z-20 flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg transition-all hover:bg-muted hover:shadow-xl lowercase"
        aria-label="Add place"
      >
        <Plus size={16} />
        add place
      </button>

      {addOpen && <AddPlaceDialog onClose={() => setAddOpen(false)} />}
    </div>
  );
}

function FloatingCategoryBar({
  active,
  onChange,
}: Readonly<{
  active: PlaceCategory[];
  onChange: (cats: PlaceCategory[]) => void;
}>) {
  const isAll = active.length === 0;

  function toggleCat(cat: PlaceCategory) {
    onChange(active.includes(cat) ? active.filter((c) => c !== cat) : [...active, cat]);
  }

  const chipBase =
    'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium lowercase transition-all shadow-sm';
  const chipInactive = 'bg-cream border border-sand text-muted hover:bg-beige';
  const chipActive = 'bg-ink text-white border-transparent shadow-md';

  return (
    <div className="flex min-w-max gap-2 px-1">
      <button
        onClick={() => onChange([])}
        className={`${chipBase} ${isAll ? chipActive : chipInactive}`}
      >
        all
      </button>
      {PLACE_CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => toggleCat(cat)}
          className={`${chipBase} ${active.includes(cat) ? chipActive : chipInactive}`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

function ViewToggle({ view, onChange }: Readonly<{ view: View; onChange: (v: View) => void }>) {
  return (
    <div className="flex shrink-0 rounded-full border border-sand p-0.5 text-xs font-medium">
      <button
        onClick={() => onChange('list')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors lowercase ${
          view === 'list' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
        }`}
      >
        <List size={13} />
        list
      </button>
      <button
        onClick={() => onChange('map')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors lowercase ${
          view === 'map' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
        }`}
      >
        <MapIcon size={13} />
        map
      </button>
    </div>
  );
}

function applyFilters(places: Place[], filters: FilterState): Place[] {
  return places.filter((place) => {
    if (filters.status !== 'both' && place.status !== filters.status) return false;

    if (filters.search) {
      const q = filters.search.toLowerCase();
      const searchable = [place.name_romanized, place.name_ko, place.known_for, ...place.tags]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    if (
      filters.neighborhoods.length > 0 &&
      !filters.neighborhoods.includes(place.neighborhood)
    )
      return false;

    if (filters.categories.length > 0 && !filters.categories.includes(place.category))
      return false;

    if (
      filters.subcategories.length > 0 &&
      !filters.subcategories.includes(place.subcategory)
    )
      return false;

    if (filters.tags.length > 0 && !filters.tags.some((t) => place.tags.includes(t)))
      return false;

    return true;
  });
}
