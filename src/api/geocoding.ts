export interface GeocodingCity {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

export interface GeocodingResponse {
  results?: GeocodingCity[];
  generationtime_ms?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isGeocodingCity(value: unknown): value is GeocodingCity {
  if (!isRecord(value)) {
    return false;
  }

  const hasValidCountry = value.country === undefined || typeof value.country === 'string';
  const hasValidAdmin1 = value.admin1 === undefined || typeof value.admin1 === 'string';

  return (
    typeof value.id === 'number' &&
    Number.isFinite(value.id) &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude) &&
    hasValidCountry &&
    hasValidAdmin1
  );
}

export async function searchCities(name: string, signal?: AbortSignal): Promise<GeocodingCity[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', name);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), { signal });

  if (!response.ok) {
    throw new Error(`Geocoding request failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();

  if (!isRecord(payload)) {
    throw new Error('Invalid geocoding response: expected an object');
  }

  if (!('results' in payload) || payload.results === undefined) {
    return [];
  }

  if (!Array.isArray(payload.results) || !payload.results.every(isGeocodingCity)) {
    throw new Error('Invalid geocoding response: results must be an array of cities');
  }

  return payload.results;
}
