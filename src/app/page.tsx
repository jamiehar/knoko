import { loadAllPlaces } from '@/lib/places';
import { ClientShell } from './ClientShell';

export default async function Page() {
  const { active, archived } = await loadAllPlaces();
  return <ClientShell places={active} archived={archived} />;
}
