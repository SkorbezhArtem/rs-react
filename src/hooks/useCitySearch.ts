import { useEffect, useState } from 'react';

export interface CityCandidate {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export type SearchStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export interface ActiveSearchQuery {
  query: string;
  requestId: number;
}

export interface CitySearchState {
  status: SearchStatus;
  candidates: CityCandidate[];
  errorMessage: string | null;
}

interface CompletedSearchResult {
  key: string;
  status: Exclude<SearchStatus, 'idle' | 'loading'>;
  candidates: CityCandidate[];
  errorMessage: string | null;
}

const IDLE_STATE: CitySearchState = { status: 'idle', candidates: [], errorMessage: null };
const LOADING_STATE: CitySearchState = { status: 'loading', candidates: [], errorMessage: null };
const CITY_SEARCH_ERROR_MESSAGE = 'Could not search cities. Please try again.';

function isValidCityCandidate(item: unknown): item is CityCandidate {
  if (typeof item !== 'object' || item === null) {
    return false;
  }
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'number' &&
    Number.isFinite(r.id) &&
    typeof r.name === 'string' &&
    r.name.trim().length > 0 &&
    typeof r.latitude === 'number' &&
    Number.isFinite(r.latitude) &&
    typeof r.longitude === 'number' &&
    Number.isFinite(r.longitude) &&
    (r.country === undefined || typeof r.country === 'string') &&
    (r.admin1 === undefined || typeof r.admin1 === 'string')
  );
}

function parseGeocodingPayload(payload: unknown): CityCandidate[] {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new TypeError(CITY_SEARCH_ERROR_MESSAGE);
  }
  const { results } = payload as { results?: unknown };
  if (results === undefined) {
    return [];
  }
  if (!Array.isArray(results)) {
    throw new TypeError(CITY_SEARCH_ERROR_MESSAGE);
  }
  return results.map((item) => {
    if (!isValidCityCandidate(item)) {
      throw new TypeError(CITY_SEARCH_ERROR_MESSAGE);
    }
    return item;
  });
}

async function fetchCities(query: string, signal: AbortSignal): Promise<CityCandidate[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', query);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    throw new Error(CITY_SEARCH_ERROR_MESSAGE);
  }
  const payload: unknown = await response.json();
  return parseGeocodingPayload(payload);
}

function startCitySearch(
  query: string,
  searchKey: string,
  onComplete: (result: CompletedSearchResult) => void,
): () => void {
  const controller = new AbortController();
  let cancelled = false;

  fetchCities(query, controller.signal)
    .then((results) => {
      if (!cancelled && !controller.signal.aborted) {
        onComplete({
          key: searchKey,
          status: results.length === 0 ? 'empty' : 'success',
          candidates: results,
          errorMessage: null,
        });
      }
    })
    .catch(() => {
      if (!cancelled && !controller.signal.aborted) {
        onComplete({
          key: searchKey,
          status: 'error',
          candidates: [],
          errorMessage: CITY_SEARCH_ERROR_MESSAGE,
        });
      }
    });

  return () => {
    cancelled = true;
    controller.abort();
  };
}

export function useCitySearch(search: ActiveSearchQuery | null): CitySearchState {
  const trimmedQuery = search?.query.trim() ?? '';
  const requestId = search?.requestId ?? 0;
  const searchKey = trimmedQuery ? `${requestId}:${trimmedQuery}` : '';
  const [completed, setCompleted] = useState<CompletedSearchResult | null>(null);

  useEffect(() => {
    if (!searchKey) {
      return;
    }
    return startCitySearch(trimmedQuery, searchKey, setCompleted);
  }, [searchKey, trimmedQuery]);

  if (!searchKey) {
    return IDLE_STATE;
  }
  if (!completed || completed.key !== searchKey) {
    return LOADING_STATE;
  }
  return {
    status: completed.status,
    candidates: completed.candidates,
    errorMessage: completed.errorMessage,
  };
}
