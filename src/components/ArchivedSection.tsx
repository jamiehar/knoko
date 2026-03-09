'use client';

import { useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import type { Place } from '@/types/place';

interface ArchivedSectionProps {
  archived: Place[];
  onRestore: (place: Place) => void;
}

export function ArchivedSection({ archived, onRestore }: Readonly<ArchivedSectionProps>) {
  const [expanded, setExpanded] = useState(false);
  const count = archived.length;

  return (
    <div className="rounded-2xl border border-sand">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-xs text-ghost transition-colors hover:text-muted lowercase"
      >
        <span>{count} archived {count === 1 ? 'place' : 'places'}</span>
        <ChevronDown
          size={14}
          className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div className="border-t border-sand px-4 pb-3">
          <div className="flex flex-col divide-y divide-sand">
            {archived.map((place) => {
              const displayName = place.name_romanized || place.name_ko;
              return (
                <div
                  key={place.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-muted">{displayName}</p>
                    {place.archive_note && (
                      <p className="mt-0.5 text-xs text-ghost italic">
                        &ldquo;{place.archive_note}&rdquo;
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => onRestore(place)}
                    className="shrink-0 flex items-center gap-1 rounded-full border border-sand px-2.5 py-1 text-xs text-ghost transition-colors hover:border-ink hover:text-ink lowercase"
                    title="Restore to active list"
                  >
                    <RotateCcw size={11} />
                    restore
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
