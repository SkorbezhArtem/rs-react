import type { CurrentWeatherResult } from '../api/weather';

export type DisplayUnits = 'metric' | 'imperial';

export type LocationRequestStatus = 'idle' | 'loading' | 'success' | 'error';

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: DisplayUnits;
  status: LocationRequestStatus;
  error?: string;
  weather?: CurrentWeatherResult;
}

export interface SavedLocationsState {
  items: SavedLocation[];
  activeRequestIdsById: Record<string, number>;
}

export type SavedLocationAction =
  | {
      type: 'save';
      location: SavedLocation;
    }
  | {
      type: 'remove';
      id: string;
    }
  | {
      type: 'requestStart';
      id: string;
      requestId: number;
    }
  | {
      type: 'requestSuccess';
      id: string;
      requestId: number;
      weather: CurrentWeatherResult;
    }
  | {
      type: 'requestError';
      id: string;
      requestId: number;
      error: string;
    };

export const initialSavedLocationsState: SavedLocationsState = {
  items: [],
  activeRequestIdsById: {},
};

function omitRequestId(map: Record<string, number>, id: string): Record<string, number> {
  if (!(id in map)) {
    return map;
  }

  const next = { ...map };
  delete next[id];
  return next;
}

function mapLocation(
  items: SavedLocation[],
  id: string,
  updater: (item: SavedLocation) => SavedLocation,
): SavedLocation[] {
  return items.map((item) => (item.id === id ? updater(item) : item));
}

function applySave(state: SavedLocationsState, location: SavedLocation): SavedLocationsState {
  const exists = state.items.some((item) => item.id === location.id);
  const nextItems = exists
    ? mapLocation(state.items, location.id, () => location)
    : [...state.items, location];

  return {
    items: nextItems,
    activeRequestIdsById: omitRequestId(state.activeRequestIdsById, location.id),
  };
}

function applyRequestStart(
  state: SavedLocationsState,
  id: string,
  requestId: number,
): SavedLocationsState {
  const exists = state.items.some((item) => item.id === id);

  if (!exists) {
    return state;
  }

  return {
    items: mapLocation(state.items, id, (item) => ({
      ...item,
      status: 'loading',
      error: undefined,
    })),
    activeRequestIdsById: {
      ...state.activeRequestIdsById,
      [id]: requestId,
    },
  };
}

function applyRequestCompletion(
  state: SavedLocationsState,
  id: string,
  requestId: number,
  updater: (item: SavedLocation) => SavedLocation,
): SavedLocationsState {
  if (state.activeRequestIdsById[id] !== requestId) {
    return state;
  }

  return {
    items: mapLocation(state.items, id, updater),
    activeRequestIdsById: omitRequestId(state.activeRequestIdsById, id),
  };
}

export function savedLocationsReducer(
  state: SavedLocationsState,
  action: SavedLocationAction,
): SavedLocationsState {
  switch (action.type) {
    case 'save':
      return applySave(state, action.location);

    case 'remove':
      return {
        items: state.items.filter((item) => item.id !== action.id),
        activeRequestIdsById: omitRequestId(state.activeRequestIdsById, action.id),
      };

    case 'requestStart':
      return applyRequestStart(state, action.id, action.requestId);

    case 'requestSuccess':
      return applyRequestCompletion(state, action.id, action.requestId, (item) => ({
        ...item,
        status: 'success',
        error: undefined,
        weather: action.weather,
      }));

    case 'requestError':
      return applyRequestCompletion(state, action.id, action.requestId, (item) => ({
        ...item,
        status: 'error',
        error: action.error,
      }));

    default:
      return state;
  }
}
