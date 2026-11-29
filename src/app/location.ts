import type { LngLat, Place } from '../../shared/types';
import { nearestPlace } from './geo';

export type Located = { place: Place; km: number } | { error: string };

/** Asks the browser where you are, then picks the nearest Hop stop. */
export function locateNearest(places: Place[]): Promise<Located> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve({ error: 'This browser can’t share your location. Pick a start from the list.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here: LngLat = [pos.coords.longitude, pos.coords.latitude];
        const near = nearestPlace(here, places);
        if (!near) resolve({ error: 'Couldn’t match your location to a stop. Pick a start from the list.' });
        else if (near.km > 40) resolve({ error: 'You’re outside Lagos, and Hop covers Lagos for now. Pick a start from the list.' });
        else resolve(near);
      },
      (err) =>
        resolve({
          error: err.code === err.PERMISSION_DENIED ? 'Location is off for Hop. Allow it in your browser settings, or pick a start.' : 'Couldn’t find your location just now. Pick a start from the list.',
        }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}

export const locatedMessage = (r: { place: Place; km: number }) =>
  r.km < 0.4 ? `Starting from ${r.place.name}.` : `Starting from ${r.place.name}, the nearest stop, ${r.km.toFixed(1)} km away.`;
