import type { CurrentWeatherResult } from '../api/weather';
import type { DisplayUnits, SavedLocation } from '../reducers/savedLocationsReducer';
import type { CityCandidate } from './useCitySearch';

export const SAVED_LOCATIONS_STORAGE_KEY = 'weather-dashboard.saved-locations';
export const REFETCH_ERROR_MESSAGE = 'Could not load the weather. Please try again.';

type LocationStatus = SavedLocation['status'];

function isValidUnits(value: unknown): value is DisplayUnits {
  return value === 'metric' || value === 'imperial';
}

function isValidStatus(value: unknown): value is LocationStatus {
  return value === 'idle' || value === 'loading' || value === 'success' || value === 'error';
}

function isValidWeather(value: unknown): value is CurrentWeatherResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.tempC === 'number' &&
    Number.isFinite(candidate.tempC) &&
    typeof candidate.code === 'number' &&
    Number.isFinite(candidate.code) &&
    typeof candidate.fetchedAt === 'number' &&
    Number.isFinite(candidate.fetchedAt)
  );
}

function isSavedLocationCandidate(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.latitude === 'number' &&
    Number.isFinite(candidate.latitude) &&
    typeof candidate.longitude === 'number' &&
    Number.isFinite(candidate.longitude) &&
    isValidUnits(candidate.units)
  );
}

export function isSavedLocationsRawArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function normalizeSavedLocations(raw: unknown): SavedLocation[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seenIds = new Set<string>();
  const normalized: SavedLocation[] = [];

  for (const item of raw) {
    if (!isSavedLocationCandidate(item)) {
      continue;
    }

    const id = item.id as string;
    if (seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const rawStatus: LocationStatus = isValidStatus(item.status) ? item.status : 'idle';
    const shouldResetToIdle = rawStatus === 'loading' || rawStatus === 'error';
    const status: LocationStatus = shouldResetToIdle ? 'idle' : rawStatus;

    const weather = isValidWeather(item.weather) ? item.weather : undefined;

    normalized.push({
      id,
      name: item.name as string,
      latitude: item.latitude as number,
      longitude: item.longitude as number,
      units: item.units as DisplayUnits,
      status,
      ...(weather ? { weather } : {}),
    });
  }

  return normalized;
}

function formatCoords(city: CityCandidate, precision: number): string {
  return `${city.latitude.toFixed(precision)}, ${city.longitude.toFixed(precision)}`;
}

function buildLocationLabel(
  city: CityCandidate,
  precision: number | null,
  extraTag?: string,
): string {
  const baseName = city.name.trim();
  const region = city.admin1?.trim();
  const country = city.country?.trim();
  const parts = [baseName];

  if (region) {
    parts.push(region);
  }
  if (country) {
    parts.push(country);
  }

  let label = parts.join(', ');

  if (precision !== null) {
    label = `${label} (${formatCoords(city, precision)})`;
  }
  if (extraTag) {
    label = `${label} [${extraTag}]`;
  }

  return label;
}

function resolveUniqueLocationName(
  city: CityCandidate,
  id: string,
  existingItems: readonly SavedLocation[],
): string {
  const isTaken = (candidate: string) =>
    existingItems.some((item) => item.id !== id && item.name === candidate);

  const hasRegionOrCountry = Boolean(city.admin1?.trim() || city.country?.trim());
  const baseLabel = buildLocationLabel(city, hasRegionOrCountry ? null : 4);

  if (!isTaken(baseLabel)) {
    return baseLabel;
  }

  for (const precision of [4, 6]) {
    const withCoords = buildLocationLabel(city, precision);
    if (!isTaken(withCoords)) {
      return withCoords;
    }
  }

  return buildLocationLabel(city, 6, id);
}

export function buildSavedLocationSnapshot(
  city: CityCandidate,
  weather: CurrentWeatherResult,
  units: DisplayUnits,
  existingItems: readonly SavedLocation[] = [],
): SavedLocation {
  const id = String(city.id);

  return {
    id,
    name: resolveUniqueLocationName(city, id, existingItems),
    latitude: city.latitude,
    longitude: city.longitude,
    units,
    status: 'success',
    weather,
  };
}

export function upsertLocation(
  items: readonly SavedLocation[],
  nextLocation: SavedLocation,
): SavedLocation[] {
  const existingIndex = items.findIndex((item) => item.id === nextLocation.id);
  if (existingIndex === -1) {
    return [...items, nextLocation];
  }
  return items.map((item, index) => (index === existingIndex ? nextLocation : item));
}

export function deleteLocation(items: readonly SavedLocation[], id: string): SavedLocation[] {
  return items.filter((item) => item.id !== id);
}

export function applyRefetchSuccess(
  items: readonly SavedLocation[],
  id: string,
  weather: CurrentWeatherResult,
): SavedLocation[] {
  return items.map((item) =>
    item.id === id ? { ...item, status: 'success', error: undefined, weather } : item,
  );
}

export function canStartLocationRefetch(
  items: readonly SavedLocation[],
  activeRequestIdsById: Record<string, number>,
  id: string,
): boolean {
  const target = items.find((item) => item.id === id);
  if (!target) {
    return false;
  }
  return target.status !== 'loading' && activeRequestIdsById[id] === undefined;
}

export function omitActiveRequestId(
  map: Record<string, number>,
  id: string,
): Record<string, number> {
  if (!(id in map)) {
    return map;
  }
  const next = { ...map };
  delete next[id];
  return next;
}
