import { useCallback, useEffect, useRef } from 'react';
import { fetchCurrentWeather, type CurrentWeatherResult } from '../api/weather';
import { toTemperatureUnit } from '../components/WeatherSections';
import type { SavedLocation } from '../reducers/savedLocationsReducer';
import { REFETCH_ERROR_MESSAGE } from './savedLocationsHelpers';

export interface SavedLocationRefreshOptions {
  items: SavedLocation[];
  activeRequestIdsById: Record<string, number>;
  onSuccess: (id: string, requestId: number, weather: CurrentWeatherResult) => void;
  onError: (id: string, requestId: number, error: string) => void;
}

interface RefreshTrackers {
  controllers: Map<string, AbortController>;
  startedRequestIds: Map<string, number>;
}

function clearTrackedRequest(
  trackers: RefreshTrackers,
  id: string,
  controller: AbortController,
  requestId: number,
): void {
  if (trackers.controllers.get(id) === controller) {
    trackers.controllers.delete(id);
  }
  if (trackers.startedRequestIds.get(id) === requestId) {
    trackers.startedRequestIds.delete(id);
  }
}

function abortObsoleteRequests(
  items: readonly SavedLocation[],
  activeRequestIdsById: Record<string, number | undefined>,
  trackers: RefreshTrackers,
): void {
  for (const [id, controller] of trackers.controllers.entries()) {
    const targetItem = items.find((item) => item.id === id);
    const activeRequestId = activeRequestIdsById[id];
    const startedRequestId = trackers.startedRequestIds.get(id);

    if (
      !targetItem ||
      targetItem.status !== 'loading' ||
      activeRequestId === undefined ||
      activeRequestId !== startedRequestId
    ) {
      controller.abort();
      trackers.controllers.delete(id);
      trackers.startedRequestIds.delete(id);
    }
  }
}

function startLocationRefresh(
  item: SavedLocation,
  requestId: number,
  trackers: RefreshTrackers,
  onSuccess: SavedLocationRefreshOptions['onSuccess'],
  onError: SavedLocationRefreshOptions['onError'],
): void {
  const previousController = trackers.controllers.get(item.id);
  if (previousController) {
    previousController.abort();
  }

  const controller = new AbortController();
  trackers.controllers.set(item.id, controller);
  trackers.startedRequestIds.set(item.id, requestId);

  fetchCurrentWeather(
    item.latitude,
    item.longitude,
    toTemperatureUnit(item.units),
    controller.signal,
  )
    .then((weather) => {
      if (controller.signal.aborted) {
        return;
      }
      clearTrackedRequest(trackers, item.id, controller, requestId);
      onSuccess(item.id, requestId, weather);
    })
    .catch(() => {
      if (controller.signal.aborted) {
        return;
      }
      clearTrackedRequest(trackers, item.id, controller, requestId);
      onError(item.id, requestId, REFETCH_ERROR_MESSAGE);
    });
}

function syncLocationRefreshes(
  items: readonly SavedLocation[],
  activeRequestIdsById: Record<string, number>,
  trackers: RefreshTrackers,
  onSuccess: SavedLocationRefreshOptions['onSuccess'],
  onError: SavedLocationRefreshOptions['onError'],
): void {
  abortObsoleteRequests(items, activeRequestIdsById, trackers);

  for (const item of items) {
    const requestId = activeRequestIdsById[item.id];
    if (
      item.status !== 'loading' ||
      requestId === undefined ||
      trackers.startedRequestIds.get(item.id) === requestId
    ) {
      continue;
    }
    startLocationRefresh(item, requestId, trackers, onSuccess, onError);
  }
}

function abortAllTrackedRequests(trackers: RefreshTrackers): void {
  for (const controller of trackers.controllers.values()) {
    controller.abort();
  }
  trackers.controllers.clear();
  trackers.startedRequestIds.clear();
}

export function useSavedLocationRefreshes({
  items,
  activeRequestIdsById,
  onSuccess,
  onError,
}: SavedLocationRefreshOptions) {
  const controllersByIdRef = useRef(new Map<string, AbortController>());
  const startedRequestIdsByIdRef = useRef(new Map<string, number>());

  const abortLocationRequest = useCallback((id: string) => {
    const existingController = controllersByIdRef.current.get(id);
    if (existingController) {
      existingController.abort();
      controllersByIdRef.current.delete(id);
    }
    startedRequestIdsByIdRef.current.delete(id);
  }, []);

  useEffect(() => {
    syncLocationRefreshes(
      items,
      activeRequestIdsById,
      {
        controllers: controllersByIdRef.current,
        startedRequestIds: startedRequestIdsByIdRef.current,
      },
      onSuccess,
      onError,
    );
  }, [items, activeRequestIdsById, onSuccess, onError]);

  useEffect(() => {
    const trackers: RefreshTrackers = {
      controllers: controllersByIdRef.current,
      startedRequestIds: startedRequestIdsByIdRef.current,
    };

    return () => abortAllTrackedRequests(trackers);
  }, []);

  return { abortLocationRequest };
}
