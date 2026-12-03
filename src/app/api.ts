import { useEffect, useState } from 'react';
import type { CarsResponse, Place, PlanResponse, Prefer } from '../../shared/types';
import { useCowry } from './store';

const cache = new Map<string, Promise<unknown>>();

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? 'Something went wrong. Please try again.');
  return body as T;
}

function cached<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = getJson<T>(url);
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

/** Fetches a URL once and keeps the answer for the session. Pass null to skip. */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<{ url: string; data?: T; error?: string } | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    cached<T>(url).then(
      (data) => live && setState({ url, data }),
      (e: Error) => live && setState({ url, error: e.message }),
    );
    return () => {
      live = false;
    };
  }, [url]);
  const current = state?.url === url ? state : null;
  return { data: current?.data, error: current?.error, loading: !!url && !current };
}

export const usePlaces = () => useApi<Place[]>('/api/places');
export const useCars = () => useApi<CarsResponse>('/api/cars');

export interface TripQuery {
  from: string;
  to: string;
  t: string;
  prefer: Prefer;
}

/** `&brt=0` when you've said you have no Cowry card. */
export const brtParam = (cowry: boolean) => (cowry ? '' : '&brt=0');
export const planUrl = (q: TripQuery, cowry = true) => `/api/plan?${new URLSearchParams({ ...q })}${brtParam(cowry)}`;
export function usePlan(q: TripQuery | null) {
  const cowry = useCowry();
  return useApi<PlanResponse>(q ? planUrl(q, cowry) : null);
}
