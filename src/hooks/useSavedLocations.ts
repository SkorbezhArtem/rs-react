import { useCallback, useEffect, useReducer, useRef, type Dispatch, type RefObject } from 'react';
import type { CurrentWeatherResult } from '../api/weather';
import {
  initialSavedLocationsState,
  savedLocationsReducer,
  type DisplayUnits,
  type SavedLocation,
  type SavedLocationAction,
  type SavedLocationsState,
} from '../reducers/savedLocationsReducer';
import {
  applyRefetchSuccess,
  buildSavedLocationSnapshot,
  canStartLocationRefetch,
  deleteLocation,
  isSavedLocationsRawArray,
  normalizeSavedLocations,
  omitActiveRequestId,
  SAVED_LOCATIONS_STORAGE_KEY,
  upsertLocation,
} from './savedLocationsHelpers';
import type { CityCandidate } from './useCitySearch';
import { useLocalStorage } from './useLocalStorage';
import { useSavedLocationRefreshes } from './useSavedLocationRefreshes';

export { buildSavedLocationSnapshot };
export type { DisplayUnits, SavedLocation };

function initSavedLocationsState(rawValue: unknown[]): SavedLocationsState {
  return {
    ...initialSavedLocationsState,
    items: normalizeSavedLocations(rawValue),
    activeRequestIdsById: {},
  };
}

interface LocationActionsParams {
  itemsRef: RefObject<SavedLocation[]>;
  activeRequestIdsRef: RefObject<Record<string, number>>;
  dispatch: Dispatch<SavedLocationAction>;
  writeValue: (nextValue: unknown[]) => void;
  abortLocationRequest: (id: string) => void;
}

function useSavedLocationActions({
  itemsRef,
  activeRequestIdsRef,
  dispatch,
  writeValue,
  abortLocationRequest,
}: LocationActionsParams) {
  const requestSeqRef = useRef<number>(0);

  const saveLocation = useCallback(
    (city: CityCandidate, weather: CurrentWeatherResult, units: DisplayUnits) => {
      const snapshot = buildSavedLocationSnapshot(city, weather, units, itemsRef.current);
      const nextItems = upsertLocation(itemsRef.current, snapshot);
      abortLocationRequest(snapshot.id);
      activeRequestIdsRef.current = omitActiveRequestId(activeRequestIdsRef.current, snapshot.id);
      itemsRef.current = nextItems;
      dispatch({ type: 'save', location: snapshot });
      writeValue(nextItems);
    },
    [abortLocationRequest, activeRequestIdsRef, dispatch, itemsRef, writeValue],
  );

  const removeLocation = useCallback(
    (id: string) => {
      const nextItems = deleteLocation(itemsRef.current, id);
      abortLocationRequest(id);
      activeRequestIdsRef.current = omitActiveRequestId(activeRequestIdsRef.current, id);
      itemsRef.current = nextItems;
      dispatch({ type: 'remove', id });
      writeValue(nextItems);
    },
    [abortLocationRequest, activeRequestIdsRef, dispatch, itemsRef, writeValue],
  );

  const refetchLocation = useCallback(
    (id: string) => {
      if (!canStartLocationRefetch(itemsRef.current, activeRequestIdsRef.current, id)) {
        return;
      }
      const requestId = ++requestSeqRef.current;
      activeRequestIdsRef.current = { ...activeRequestIdsRef.current, [id]: requestId };
      dispatch({ type: 'requestStart', id, requestId });
    },
    [activeRequestIdsRef, dispatch, itemsRef],
  );

  return { saveLocation, removeLocation, refetchLocation };
}

function useRefreshCompletionHandlers(
  itemsRef: RefObject<SavedLocation[]>,
  activeRequestIdsRef: RefObject<Record<string, number>>,
  dispatch: Dispatch<SavedLocationAction>,
  writeValue: (nextValue: unknown[]) => void,
) {
  const onSuccess = useCallback(
    (id: string, requestId: number, weather: CurrentWeatherResult) => {
      if (activeRequestIdsRef.current[id] !== requestId) {
        return;
      }
      activeRequestIdsRef.current = omitActiveRequestId(activeRequestIdsRef.current, id);
      const updatedItems = applyRefetchSuccess(itemsRef.current, id, weather);
      itemsRef.current = updatedItems;
      dispatch({ type: 'requestSuccess', id, requestId, weather });
      writeValue(updatedItems);
    },
    [activeRequestIdsRef, dispatch, itemsRef, writeValue],
  );

  const onError = useCallback(
    (id: string, requestId: number, error: string) => {
      if (activeRequestIdsRef.current[id] !== requestId) {
        return;
      }
      activeRequestIdsRef.current = omitActiveRequestId(activeRequestIdsRef.current, id);
      dispatch({ type: 'requestError', id, requestId, error });
    },
    [activeRequestIdsRef, dispatch],
  );

  return { onSuccess, onError };
}

export function useSavedLocations() {
  const { value: storedRaw, writeValue } = useLocalStorage<unknown[]>(
    SAVED_LOCATIONS_STORAGE_KEY,
    initialSavedLocationsState.items,
    isSavedLocationsRawArray,
  );
  const [state, dispatch] = useReducer(savedLocationsReducer, storedRaw, initSavedLocationsState);
  const itemsRef = useRef<SavedLocation[]>(state.items);
  const activeRequestIdsRef = useRef<Record<string, number>>(state.activeRequestIdsById);

  useEffect(() => {
    itemsRef.current = state.items;
    activeRequestIdsRef.current = state.activeRequestIdsById;
  }, [state.items, state.activeRequestIdsById]);

  const { onSuccess, onError } = useRefreshCompletionHandlers(
    itemsRef,
    activeRequestIdsRef,
    dispatch,
    writeValue,
  );

  const { abortLocationRequest } = useSavedLocationRefreshes({
    items: state.items,
    activeRequestIdsById: state.activeRequestIdsById,
    onSuccess,
    onError,
  });

  const actions = useSavedLocationActions({
    itemsRef,
    activeRequestIdsRef,
    dispatch,
    writeValue,
    abortLocationRequest,
  });

  return { savedLocations: state.items, ...actions };
}
