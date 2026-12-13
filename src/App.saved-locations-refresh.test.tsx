import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as weatherApi from './api/weather';
import App from './App';
import {
  createDeferred,
  createForecastPayload,
  FORECAST_URL,
  GEOCODING_URL,
  submitCitySearch,
} from './citySearchTestHelpers';
import { SAVED_LOCATIONS_STORAGE_KEY } from './hooks/savedLocationsHelpers';
import { server } from '../vitest.setup';

const STORED_PARIS = {
  id: '501',
  name: 'Paris, Ile-de-France, France',
  latitude: 48.8566,
  longitude: 2.3522,
  units: 'metric',
  status: 'idle',
  weather: { tempC: 15, code: 1, fetchedAt: 100 },
};

const STORED_NY = {
  id: '502',
  name: 'New York, New York, United States',
  latitude: 40.7128,
  longitude: -74.006,
  units: 'imperial',
  status: 'idle',
  weather: { tempC: 10, code: 2, fetchedAt: 100 },
};

const PARIS_CITY = {
  id: 501,
  name: 'Paris',
  admin1: 'Ile-de-France',
  country: 'France',
  latitude: 48.8566,
  longitude: 2.3522,
};

function seedLocations(items: unknown[]) {
  window.localStorage.setItem(SAVED_LOCATIONS_STORAGE_KEY, JSON.stringify(items));
}

function readStoredLocations(): Array<{ id: string; units: string; weather?: { tempC: number } }> {
  return JSON.parse(window.localStorage.getItem(SAVED_LOCATIONS_STORAGE_KEY) ?? '[]');
}

function mockAbortableForecast() {
  const deferred = createDeferred<Response>();
  const state = { aborted: false };
  server.use(
    http.get(FORECAST_URL, ({ request }) => {
      request.signal.addEventListener('abort', () => {
        state.aborted = true;
      });
      return deferred.promise;
    }),
  );
  return { deferred, state };
}

function getCityRow(pattern: RegExp): HTMLElement {
  const row = screen.getByText(pattern).closest('li');
  if (!row) {
    throw new Error(`Row not found for ${pattern}`);
  }
  return row;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

function mockParisAndNyRefresh() {
  const parisDeferred = createDeferred<Response>();
  const nyDeferred = createDeferred<Response>();
  const requests: Array<{ lat: string | null; lon: string | null; unit: string | null }> = [];
  server.use(
    http.get(FORECAST_URL, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const lat = params.get('latitude');
      const lon = params.get('longitude');
      requests.push({ lat, lon, unit: params.get('temperature_unit') });
      if (lat === '48.8566' && lon === '2.3522') {
        return parisDeferred.promise;
      }
      if (lat === '40.7128' && lon === '-74.006') {
        return nyDeferred.promise;
      }
      return new HttpResponse('Unexpected coordinates', { status: 400 });
    }),
  );
  return { parisDeferred, nyDeferred, requests };
}

describe('Per-city refresh units and loading', () => {
  it('refreshes each city in its saved units, isolates loading, and persists updated weather', async () => {
    const { parisDeferred, nyDeferred, requests } = mockParisAndNyRefresh();
    seedLocations([STORED_PARIS, STORED_NY]);
    const user = userEvent.setup();
    render(<App />);

    const parisRow = getCityRow(/paris/iu);
    const nyRow = getCityRow(/new york/iu);

    await user.click(within(parisRow).getByRole('button', { name: /refresh paris/iu }));
    expect(within(parisRow).getByText(/refreshing/iu)).toBeInTheDocument();
    expect(within(parisRow).getByRole('button', { name: /refresh paris/iu })).toBeDisabled();
    expect(within(nyRow).queryByText(/refreshing/iu)).not.toBeInTheDocument();

    await user.click(within(nyRow).getByRole('button', { name: /refresh new york/iu }));
    await waitFor(() => expect(requests).toHaveLength(2));

    parisDeferred.resolve(HttpResponse.json(createForecastPayload(22, '°C', 0)));
    await within(parisRow).findByText(/22\.0 °C/iu);
    expect(within(nyRow).getByText(/refreshing/iu)).toBeInTheDocument();

    nyDeferred.resolve(HttpResponse.json(createForecastPayload(77, '°F', 3)));
    await within(nyRow).findByText(/77\.0 °F/iu);
    expect(requests).toEqual([
      { lat: '48.8566', lon: '2.3522', unit: 'celsius' },
      { lat: '40.7128', lon: '-74.006', unit: 'fahrenheit' },
    ]);
    expect(readStoredLocations()[0]?.weather?.tempC).toBe(22);
    expect(readStoredLocations()[1]?.weather?.tempC).toBeCloseTo(25, 1);
  });
});

describe('Per-city refresh errors and retry', () => {
  it('shows refresh errors only on the failed row and allows retrying', async () => {
    let attempts = 0;
    server.use(
      http.get(FORECAST_URL, () => {
        attempts += 1;
        return attempts === 1
          ? new HttpResponse('Server Error', { status: 500 })
          : HttpResponse.json(createForecastPayload(24, '°C', 1));
      }),
    );

    seedLocations([STORED_PARIS, STORED_NY]);
    const user = userEvent.setup();
    render(<App />);

    const parisRow = getCityRow(/paris/iu);
    const nyRow = getCityRow(/new york/iu);

    await user.click(within(parisRow).getByRole('button', { name: /refresh paris/iu }));
    expect(await within(parisRow).findByRole('alert')).toHaveTextContent(/could not load/iu);
    expect(within(nyRow).queryByRole('alert')).not.toBeInTheDocument();

    await user.click(within(parisRow).getByRole('button', { name: /refresh paris/iu }));
    await within(parisRow).findByText(/24\.0 °C/iu);
    expect(within(parisRow).queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('Refresh cleanup on remove and unmount', () => {
  it('aborts and ignores a late response when a city is removed during refresh', async () => {
    const { deferred, state } = mockAbortableForecast();
    seedLocations([STORED_PARIS]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /refresh paris/iu }));
    await screen.findByText(/refreshing/iu);
    await user.click(screen.getByRole('button', { name: /remove paris/iu }));
    await waitFor(() => expect(state.aborted).toBe(true));

    deferred.resolve(HttpResponse.json(createForecastPayload(30, '°C', 0)));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: /saved locations/iu })).not.toBeInTheDocument(),
    );
    expect(readStoredLocations()).toEqual([]);
  });

  it('aborts an in-flight refresh on unmount without updating localStorage', async () => {
    const { deferred, state } = mockAbortableForecast();
    seedLocations([STORED_PARIS]);
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.click(screen.getByRole('button', { name: /refresh paris/iu }));
    await screen.findByText(/refreshing/iu);
    unmount();
    await waitFor(() => expect(state.aborted).toBe(true));

    deferred.resolve(HttpResponse.json(createForecastPayload(33, '°C', 0)));
    await Promise.resolve();
    expect(readStoredLocations()[0]?.weather?.tempC).toBe(15);
  });
});

describe('Refresh cleanup on re-save', () => {
  it('aborts and ignores a late response when the same city is re-saved during refresh', async () => {
    const refreshDeferred = createDeferred<Response>();
    let refreshAborted = false;
    let forecastCalls = 0;

    server.use(
      http.get(GEOCODING_URL, () => HttpResponse.json({ results: [PARIS_CITY] })),
      http.get(FORECAST_URL, ({ request }) => {
        forecastCalls += 1;
        if (forecastCalls === 1) {
          request.signal.addEventListener('abort', () => {
            refreshAborted = true;
          });
          return refreshDeferred.promise;
        }
        return HttpResponse.json(createForecastPayload(77, '°F', 2));
      }),
    );

    seedLocations([STORED_PARIS]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /refresh paris/iu }));
    await screen.findByText(/refreshing/iu);
    await submitCitySearch(user, 'Paris', 'imperial');
    await screen.findByText(/77\.0 °F/iu);
    await user.click(screen.getByRole('button', { name: /^save$/iu }));
    await waitFor(() => expect(refreshAborted).toBe(true));

    refreshDeferred.resolve(HttpResponse.json(createForecastPayload(5, '°C', 0)));
    const savedSection = screen.getByRole('region', { name: /saved locations/iu });
    await waitFor(() =>
      expect(within(savedSection).getByText(/77\.0 °F \(imperial/iu)).toBeInTheDocument(),
    );
    expect(readStoredLocations()[0]?.units).toBe('imperial');
    expect(readStoredLocations()[0]?.weather?.tempC).toBeCloseTo(25, 1);
  });
});

describe('Refresh stale-response protection despite abort', () => {
  it('ignores a delivered late forecast after re-saving the same city', async () => {
    const lateRefresh = createDeferred<weatherApi.CurrentWeatherResult>();
    let calls = 0;
    server.use(http.get(GEOCODING_URL, () => HttpResponse.json({ results: [PARIS_CITY] })));
    vi.spyOn(weatherApi, 'fetchCurrentWeather').mockImplementation(() => {
      calls += 1;
      return calls === 1
        ? lateRefresh.promise
        : Promise.resolve({ tempC: 25, code: 2, fetchedAt: 400 });
    });

    seedLocations([STORED_PARIS]);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /refresh paris/iu }));
    await screen.findByText(/refreshing/iu);
    await submitCitySearch(user, 'Paris', 'imperial');
    await screen.findByText(/77\.0 °F/iu);
    await user.click(screen.getByRole('button', { name: /^save$/iu }));

    lateRefresh.resolve({ tempC: 5, code: 9, fetchedAt: 150 });
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    const savedSection = screen.getByRole('region', { name: /saved locations/iu });
    expect(within(savedSection).getByText(/77\.0 °F \(imperial, code: 2\)/iu)).toBeInTheDocument();
    expect(readStoredLocations()[0]?.units).toBe('imperial');
    expect(readStoredLocations()[0]?.weather?.tempC).toBe(25);
  });
});
