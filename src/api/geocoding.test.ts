import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../vitest.setup';
import { searchCities } from './geocoding';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

const PARIS_RESULTS = [
  { id: 2988507, name: 'Paris', latitude: 48.8534, longitude: 2.3488, country: 'France' },
  { id: 4717560, name: 'Paris', latitude: 33.6609, longitude: -95.5555, country: 'United States' },
];

describe('searchCities matches and empty', () => {
  it('returns multiple matching cities with distinct ids', async () => {
    let requestedName: string | null = null;
    server.use(
      http.get(GEOCODING_URL, ({ request }) => {
        requestedName = new URL(request.url).searchParams.get('name');
        return HttpResponse.json({ results: PARIS_RESULTS });
      }),
    );

    const cities = await searchCities('Paris');

    expect(requestedName).toBe('Paris');
    expect(cities).toHaveLength(2);
    expect(cities.map((city) => city.id)).toEqual([2988507, 4717560]);
  });

  it('returns an empty array when response has no results field', async () => {
    let requestedName: string | null = null;
    server.use(
      http.get(GEOCODING_URL, ({ request }) => {
        requestedName = new URL(request.url).searchParams.get('name');
        return HttpResponse.json({ generationtime_ms: 0.25 });
      }),
    );

    await expect(searchCities('UnknownPlace')).resolves.toEqual([]);
    expect(requestedName).toBe('UnknownPlace');
  });
});

describe('searchCities errors', () => {
  it('rejects when response has results set to null', async () => {
    server.use(http.get(GEOCODING_URL, () => HttpResponse.json({ results: null })));

    await expect(searchCities('Paris')).rejects.toThrow();
  });

  it('rejects on HTTP 503 with non-empty JSON body', async () => {
    server.use(
      http.get(GEOCODING_URL, () =>
        HttpResponse.json({ error: 'Service unavailable' }, { status: 503 }),
      ),
    );

    await expect(searchCities('Paris')).rejects.toThrow();
  });
});
