'use client';

import { useState } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';
import { type Place, type PlaceCategory, CATEGORY_TAXONOMY } from '@/types/place';

export interface FilterState {
  search: string;
  neighborhoods: string[];
  categories: PlaceCategory[];
  subcategories: string[];
  tags: string[];
  status: 'saved' | 'both' | 'suggested';
}

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  neighborhoods: [],
  categories: [],
  subcategories: [],
  tags: [],
  status: 'both',
};

export function hasActiveFilters(f: FilterState): boolean {
  return (
    f.search !== '' ||
    f.neighborhoods.length > 0 ||
    f.categories.length > 0 ||
    f.subcategories.length > 0 ||
    f.tags.length > 0 ||
    f.status !== 'both'
  );
}

function toggle<T>(arr: T[], val: T): T[] {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

interface FiltersProps {
  places: Place[];
  filters: FilterState;
  onChange: (next: FilterState) => void;
}

export function Filters({ places, filters, onChange }: Readonly<FiltersProps>) {
  const neighborhoods = [
    ...new Set(places.map((p) => p.neighborhood).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  const allTags = [...new Set(places.flatMap((p) => p.tags))].sort((a, b) =>
    a.localeCompare(b)
  );

  const categoriesWithPlaces = new Set(places.map((p) => p.category));
  const subcatsInData = new Set(places.map((p) => p.subcategory).filter(Boolean));

  const activeCount = [
    filters.neighborhoods.length,
    filters.categories.length,
    filters.subcategories.length,
    filters.tags.length,
  ].reduce((a, b) => a + b, 0);

  function handleCategoryToggle(cat: PlaceCategory) {
    const catSubcats = CATEGORY_TAXONOMY[cat] ?? [];
    if (filters.categories.includes(cat)) {
      onChange({
        ...filters,
        categories: filters.categories.filter((c) => c !== cat),
        subcategories: filters.subcategories.filter((s) => !catSubcats.includes(s)),
      });
    } else {
      const newSubcats = catSubcats.filter(
        (s) => subcatsInData.has(s) && !filters.subcategories.includes(s)
      );
      onChange({
        ...filters,
        categories: [...filters.categories, cat],
        subcategories: [...filters.subcategories, ...newSubcats],
      });
    }
  }

  function handleSubcatToggle(cat: PlaceCategory, sub: string) {
    const catSubcats = CATEGORY_TAXONOMY[cat] ?? [];
    const newSubcats = toggle(filters.subcategories, sub);
    const anySubcatActive = catSubcats.some((s) => newSubcats.includes(s));
    let newCategories: PlaceCategory[];
    if (!anySubcatActive) {
      newCategories = filters.categories.filter((c) => c !== cat);
    } else if (filters.categories.includes(cat)) {
      newCategories = filters.categories;
    } else {
      newCategories = [...filters.categories, cat];
    }
    onChange({ ...filters, subcategories: newSubcats, categories: newCategories });
  }

  return (
    <aside className="flex flex-col gap-5">
      {/* Search */}
      <div className="relative">
        <Search
          size={15}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ghost pointer-events-none"
        />
        <input
          id="place-search"
          name="place-search"
          type="text"
          placeholder="search places..."
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="w-full rounded-full border border-sand bg-cream py-2.5 pl-10 pr-9 text-sm text-ink outline-none focus:border-tomato transition-colors placeholder:text-ghost lowercase"
        />
        {filters.search && (
          <button
            onClick={() => onChange({ ...filters, search: '' })}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ghost hover:text-ink transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Status toggle */}
      <div className="flex rounded-full border border-sand p-0.5 text-xs font-medium">
        {(['saved', 'both', 'suggested'] as const).map((s) => (
          <button
            key={s}
            onClick={() => onChange({ ...filters, status: s })}
            className={`flex-1 rounded-full py-1.5 transition-colors lowercase ${
              filters.status === s ? 'bg-ink text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Categories (nested) */}
      <FilterSection label="category">
        <div className="flex flex-col gap-0.5">
          {(Object.keys(CATEGORY_TAXONOMY) as PlaceCategory[])
            .filter((cat) => categoriesWithPlaces.has(cat))
            .map((cat) => (
              <CategoryRow
                key={cat}
                cat={cat}
                filters={filters}
                subcatsInData={subcatsInData}
                onCategoryToggle={handleCategoryToggle}
                onSubcatToggle={handleSubcatToggle}
              />
            ))}
        </div>
      </FilterSection>

      {/* Neighborhood */}
      {neighborhoods.length > 0 && (
        <FilterSection label="neighborhood">
          <div className="flex flex-col gap-1">
            {neighborhoods.map((n) => (
              <CheckItem
                key={n}
                label={n}
                checked={filters.neighborhoods.includes(n)}
                onChange={() =>
                  onChange({
                    ...filters,
                    neighborhoods: toggle(filters.neighborhoods, n),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      )}

      {/* Tags */}
      {allTags.length > 0 && (
        <FilterSection label="tags">
          <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
            {allTags.map((tag) => (
              <CheckItem
                key={tag}
                label={tag}
                checked={filters.tags.includes(tag)}
                onChange={() =>
                  onChange({ ...filters, tags: toggle(filters.tags, tag) })
                }
              />
            ))}
          </div>
        </FilterSection>
      )}

      {/* Clear all */}
      {activeCount > 0 && (
        <button
          onClick={() => onChange(DEFAULT_FILTERS)}
          className="text-xs text-ghost hover:text-ink text-left transition-colors lowercase"
        >
          clear all filters ({activeCount})
        </button>
      )}
    </aside>
  );
}

function CategoryRow({
  cat,
  filters,
  subcatsInData,
  onCategoryToggle,
  onSubcatToggle,
}: Readonly<{
  cat: PlaceCategory;
  filters: FilterState;
  subcatsInData: Set<string>;
  onCategoryToggle: (cat: PlaceCategory) => void;
  onSubcatToggle: (cat: PlaceCategory, sub: string) => void;
}>) {
  const catSubcats = (CATEGORY_TAXONOMY[cat] ?? []).filter((s) => subcatsInData.has(s));
  const isCatChecked = filters.categories.includes(cat);
  const [expanded, setExpanded] = useState(isCatChecked);
  const hasSubcats = catSubcats.length > 0;

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <label className="flex flex-1 cursor-pointer items-center gap-2 py-0.5 text-sm text-ink hover:text-muted transition-colors">
          <input
            type="checkbox"
            checked={isCatChecked}
            onChange={() => {
              onCategoryToggle(cat);
              if (!isCatChecked) setExpanded(true);
            }}
            className="h-3.5 w-3.5 rounded border-sand accent-tomato"
          />
          {cat}
        </label>
        {hasSubcats && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="p-0.5 text-ghost hover:text-ink transition-colors"
            aria-label={expanded ? 'Collapse subcategories' : 'Expand subcategories'}
          >
            <ChevronDown
              size={12}
              className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {hasSubcats && expanded && (
        <div className="ml-5 mt-0.5 flex flex-col gap-0.5 border-l border-sand pl-3">
          {catSubcats.map((sub) => (
            <label
              key={sub}
              className="flex cursor-pointer items-center gap-2 py-0.5 text-xs text-muted hover:text-ink transition-colors"
            >
              <input
                type="checkbox"
                checked={filters.subcategories.includes(sub)}
                onChange={() => onSubcatToggle(cat, sub)}
                className="h-3 w-3 rounded border-sand accent-tomato"
              />
              {sub}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterSection({
  label,
  children,
}: Readonly<{
  label: string;
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wider text-ghost">{label}</p>
      {children}
    </div>
  );
}

function CheckItem({
  label,
  checked,
  onChange,
}: Readonly<{
  label: string;
  checked: boolean;
  onChange: () => void;
}>) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink hover:text-muted transition-colors">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-3.5 w-3.5 rounded border-sand accent-tomato"
      />
      {label}
    </label>
  );
}
