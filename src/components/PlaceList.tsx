import type { Place } from '@/types/place';
import { PlaceCard } from './PlaceCard';

interface PlaceListProps {
  places: Place[];
  totalCount: number;
  onToggleVisited: (place: Place) => void;
  onToggleStatus: (place: Place) => void;
  onArchive: (place: Place, note?: string) => void;
}

export function PlaceList({
  places,
  totalCount,
  onToggleVisited,
  onToggleStatus,
  onArchive,
}: Readonly<PlaceListProps>) {
  if (totalCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-24 text-center text-ghost">
        <p className="font-accent text-2xl text-muted">no places yet.</p>
        <p className="text-xs">Add a place using the button below, or add rows to the CSV files in <code className="rounded bg-stone px-1">data/</code>.</p>
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-24 text-center text-ghost">
        <p className="font-accent text-2xl text-muted">nothing matches.</p>
        <p className="text-xs">try broadening your search or clearing some filters.</p>
      </div>
    );
  }

  return (
    <div className="editorial-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {places.map((place) => (
        <PlaceCard
          key={place.id}
          place={place}
          onToggleVisited={() => onToggleVisited(place)}
          onToggleStatus={() => onToggleStatus(place)}
          onArchive={(note) => onArchive(place, note)}
        />
      ))}
    </div>
  );
}
