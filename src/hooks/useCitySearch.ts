import { useEffect, useState } from 'react';
import { searchCities, type GeocodingCity } from '../api/geocoding';

export type CityCandidate = GeocodingCity;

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

function startCitySearch(
  query: string,
  searchKey: string,
  onComplete: (result: CompletedSearchResult) => void,
): () => void {
  const controller = new AbortController();
  let cancelled = false;

  searchCities(query, controller.signal)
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
