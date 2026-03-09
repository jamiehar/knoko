'use client';

import { useState } from 'react';
import { MapPin, ExternalLink, CheckCircle, Archive } from 'lucide-react';
import { getKakaoMapUrl } from '@/lib/kakao';
import type { Place } from '@/types/place';

interface PlaceCardProps {
  place: Place;
  onToggleVisited: () => void;
  onToggleStatus: () => void;
  onArchive: (note?: string) => void;
}

export function PlaceCard({
  place,
  onToggleVisited,
  onToggleStatus,
  onArchive,
}: Readonly<PlaceCardProps>) {
  const kakaoUrl = getKakaoMapUrl(place);
  const displayName = place.name_romanized || place.name_ko;
  const hasKorean = place.name_ko && place.name_ko !== place.name_romanized;
  const [archiveHovered, setArchiveHovered] = useState(false);

  function handleArchiveClick() {
    const raw = globalThis.prompt('Add a note about why you\'re archiving this place? (optional)');
    if (raw === null) return; // user cancelled
    onArchive(raw || undefined);
  }

  return (
    <article
      className="place-card group relative flex flex-col gap-3 rounded-2xl border border-sand bg-beige p-4"
    >
      {/* Archive button — appears on hover */}
      <button
        onClick={handleArchiveClick}
        onMouseEnter={() => setArchiveHovered(true)}
        onMouseLeave={() => setArchiveHovered(false)}
        className="absolute right-3 top-3 rounded-full p-1 text-ghost opacity-0 transition-all group-hover:opacity-100 hover:bg-stone hover:text-ink"
        aria-label="Archive place"
        title="Archive this place"
      >
        <Archive size={13} className={archiveHovered ? 'text-ink' : ''} />
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-2 pr-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold leading-tight text-ink">
            {displayName}
          </h2>
          {hasKorean && (
            <p className="mt-0.5 text-sm text-muted">{place.name_ko}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onToggleVisited}
            className="transition-colors hover:scale-110"
            aria-label={place.visited ? 'Mark as not visited' : 'Mark as visited'}
            title={place.visited ? 'Mark as not visited' : 'Mark as visited'}
          >
            <CheckCircle
              size={14}
              className={place.visited ? 'text-matcha' : 'text-sand hover:text-matcha'}
            />
          </button>
          <StatusBadge status={place.status} onToggle={onToggleStatus} />
        </div>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <MapPin size={12} />
          {place.neighborhood}
        </span>
        <span>
          {place.category}
          {place.subcategory && (
            <span className="text-ghost"> · {place.subcategory}</span>
          )}
        </span>
        {place.priority > 0 && (
          <PriorityDots priority={place.priority} />
        )}
      </div>

      {/* Known for */}
      {place.known_for && (
        <p className="line-clamp-2 text-sm text-ink">{place.known_for}</p>
      )}

      {/* Tags */}
      {place.tags.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {place.tags.map((tag) => (
            <span
              key={tag}
              className="shrink-0 rounded-full bg-stone px-2 py-0.5 text-xs text-muted lowercase"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <a
        href={kakaoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto flex items-center justify-center gap-1.5 rounded-xl bg-kakao px-3 py-2 text-xs font-medium text-kakao-fg hover:brightness-95 transition-all"
      >
        <ExternalLink size={12} />
        Open in KakaoMap
      </a>
    </article>
  );
}

function StatusBadge({
  status,
  onToggle,
}: Readonly<{ status: Place['status']; onToggle: () => void }>) {
  const label = status === 'saved' ? 'saved' : 'suggested';
  const next = status === 'saved' ? 'suggested' : 'saved';

  return (
    <button
      onClick={onToggle}
      title={`Click to move to ${next}`}
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium lowercase transition-all hover:opacity-75 ${
        status === 'saved'
          ? 'bg-ink text-white'
          : 'border border-sand text-muted hover:border-ink'
      }`}
    >
      {label}
    </button>
  );
}

function PriorityDots({ priority }: Readonly<{ priority: number }>) {
  return (
    <span className="flex items-center gap-0.5" title={`Priority ${priority}/5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 w-1.5 rounded-full ${i < priority ? 'bg-tomato' : 'bg-sand'}`}
        />
      ))}
    </span>
  );
}
