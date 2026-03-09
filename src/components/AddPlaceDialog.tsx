'use client';

import { useState, useTransition } from 'react';
import { Search, X, MapPin, Plus } from 'lucide-react';
import { PLACE_CATEGORIES, CATEGORY_TAXONOMY, type PlaceCategory } from '@/types/place';
import { searchKakaoPlaces, addPlace, type KakaoResult } from '@/app/actions/places';

interface AddPlaceDialogProps {
  onClose: () => void;
}

type Step = 'search' | 'categorize';

export function AddPlaceDialog({ onClose }: Readonly<AddPlaceDialogProps>) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<KakaoResult[]>([]);
  const [selected, setSelected] = useState<KakaoResult | null>(null);
  const [step, setStep] = useState<Step>('search');
  const [category, setCategory] = useState<PlaceCategory>('Shopping');
  const [subcategory, setSubcategory] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [searched, setSearched] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSearch() {
    if (!query.trim()) return;
    startTransition(async () => {
      const res = await searchKakaoPlaces(query);
      setResults(res);
      setSearched(true);
    });
  }

  function handleSelect(result: KakaoResult) {
    setSelected(result);
    setStep('categorize');
    // Pre-fill neighborhood from address
    const parts = (result.road_address_name || result.address_name).split(' ');
    setNeighborhood(parts[2] ?? '');
  }

  function handleAdd() {
    if (!selected) return;
    startTransition(async () => {
      await addPlace(selected, category, subcategory, neighborhood);
      onClose();
    });
  }

  const subcats = CATEGORY_TAXONOMY[category] ?? [];

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-md rounded-t-3xl bg-cream sm:rounded-3xl shadow-2xl animate-fade-up">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand px-5 py-4">
          <h2 className="font-accent text-xl text-ink lowercase">
            {step === 'search' ? 'add a place' : 'categorize'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-ghost hover:bg-stone hover:text-ink transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5">
          {step === 'search' ? (
            <>
              {/* Search input */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ghost pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="search kakao map..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                    autoFocus
                    className="w-full rounded-full border border-sand bg-stone py-2.5 pl-9 pr-4 text-sm text-ink outline-none focus:border-tomato transition-colors placeholder:text-ghost lowercase"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={isPending || !query.trim()}
                  className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-all hover:bg-muted disabled:opacity-40 lowercase"
                >
                  {isPending ? '…' : 'search'}
                </button>
              </div>

              {/* Results */}
              {searched && results.length === 0 && (
                <p className="mt-4 text-center text-sm text-ghost lowercase">no results found</p>
              )}
              {results.length > 0 && (
                <div className="mt-3 flex flex-col gap-1.5 max-h-72 overflow-y-auto">
                  {results.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleSelect(r)}
                      className="flex flex-col gap-0.5 rounded-xl border border-sand bg-beige px-4 py-3 text-left transition-all hover:border-tomato hover:bg-cream"
                    >
                      <span className="text-sm font-medium text-ink">{r.place_name}</span>
                      <span className="flex items-center gap-1 text-xs text-muted">
                        <MapPin size={10} />
                        {r.road_address_name || r.address_name}
                      </span>
                      {r.category_name && (
                        <span className="text-xs text-ghost">{r.category_name}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Selected place summary */}
              <div className="mb-4 rounded-xl border border-sand bg-beige px-4 py-3">
                <p className="text-sm font-medium text-ink">{selected?.place_name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                  <MapPin size={10} />
                  {selected?.road_address_name || selected?.address_name}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                {/* Neighborhood */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium uppercase tracking-wider text-ghost">neighborhood</span>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="e.g. Seongsu"
                    className="rounded-xl border border-sand bg-stone px-3 py-2 text-sm text-ink outline-none focus:border-tomato transition-colors placeholder:text-ghost"
                  />
                </label>

                {/* Category */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium uppercase tracking-wider text-ghost">category</span>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value as PlaceCategory);
                      setSubcategory('');
                    }}
                    className="rounded-xl border border-sand bg-stone px-3 py-2 text-sm text-ink outline-none focus:border-tomato transition-colors"
                  >
                    {PLACE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>

                {/* Subcategory */}
                {subcats.length > 0 && (
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium uppercase tracking-wider text-ghost">subcategory</span>
                    <select
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      className="rounded-xl border border-sand bg-stone px-3 py-2 text-sm text-ink outline-none focus:border-tomato transition-colors"
                    >
                      <option value="">— none —</option>
                      {subcats.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  onClick={() => setStep('search')}
                  className="flex-1 rounded-xl border border-sand py-2.5 text-sm text-muted transition-colors hover:text-ink lowercase"
                >
                  back
                </button>
                <button
                  onClick={handleAdd}
                  disabled={isPending}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink py-2.5 text-sm font-medium text-white transition-all hover:bg-muted disabled:opacity-40 lowercase"
                >
                  <Plus size={14} />
                  {isPending ? 'adding…' : 'add to saved'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
