import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import {
  createDeferred,
  createForecastPayload,
  FORECAST_URL,
  GEOCODING_URL,
  renderAndSubmitCity,
  submitCitySearch,
} from './citySearchTestHelpers';
import { SAVED_LOCATIONS_STORAGE_KEY } from './hooks/savedLocationsHelpers';
import { server } from '../vitest.setup';

const PARIS = {
  id: 601,
  name: 'Paris',
  admin1: 'Ile-de-France',
  country: 'France',
  latitude: 48.8566,
  longitude: 2.3522,
};

const MINSK = {
  id: 602,
  name: 'Minsk',
  admin1: 'Minsk Region',
  country: 'Belarus',
  latitude: 53.9,
  longitude: 27.5667,
};

const STORED_MINSK = {
  id: '602',
  name: 'Minsk, Minsk Region, Belarus',
  latitude: 53.9,
  longitude: 27.5667,
  units: 'metric',
  status: 'idle',
  weather: { tempC: 10, code: 1, fetchedAt: 100 },
};

function mockTwoStageParisSearch() {
  const secondGeocoding = createDeferred<Response>();
  const secondForecast = createDeferred<Response>();
  const counts = { geocoding: 0, forecast: 0 };

  server.use(
    http.get(GEOCODING_URL, () => {
      counts.geocoding += 1;
      return counts.geocoding === 1
        ? HttpResponse.json({ results: [PARIS] })
        : secondGeocoding.promise;
    }),
    http.get(FORECAST_URL, () => {
      counts.forecast += 1;
      return counts.forecast === 1
        ? HttpResponse.json(createForecastPayload(18, '°C', 1))
        : secondForecast.promise;
    }),
  );

  return { secondGeocoding, secondForecast, counts };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('Error Boundary fallback and logging', () => {
  it('shows fallback, logs the render error, and keeps search form and saved list interactive', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    window.localStorage.setItem(SAVED_LOCATIONS_STORAGE_KEY, JSON.stringify([STORED_MINSK]));

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /trigger render error/iu }));

    const errorRegion = screen.getByRole('region', { name: /results error/iu });
    expect(within(errorRegion).getByRole('alert')).toHaveTextContent(/something went wrong/iu);
    expect(within(errorRegion).getByRole('button', { name: /^retry$/iu })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /city/iu })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /remove minsk/iu }));
    expect(screen.queryByRole('region', { name: /saved locations/iu })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: /results error/iu })).toBeInTheDocument();

    expect(
      consoleErrorSpy.mock.calls.some(
        (args) =>
          args[0] === 'Results render error:' &&
          args[1] instanceof Error &&
          args[1].message === 'Test render error triggered by user',
      ),
    ).toBe(true);
  });
});

describe('Error Boundary Retry recovery without stale cache', () => {
  it('recovers without reload and waits for fresh geocoding and forecast on repeat search', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reloadSpy = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload: reloadSpy });
    const { secondGeocoding, secondForecast, counts } = mockTwoStageParisSearch();

    const user = await renderAndSubmitCity('Paris', 'metric');
    await screen.findByText(/18\.0 °C/iu);

    await user.click(screen.getByRole('button', { name: /trigger render error/iu }));
    await user.click(screen.getByRole('button', { name: /^retry$/iu }));

    expect(reloadSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: /results error/iu })).not.toBeInTheDocument();
    expect(screen.queryByText(/18\.0 °C/iu)).not.toBeInTheDocument();

    await submitCitySearch(user, 'Paris', 'metric');
    await waitFor(() => expect(counts.geocoding).toBe(2));
    expect(counts.forecast).toBe(1);
    expect(screen.queryByText(/18\.0 °C/iu)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^save$/iu })).not.toBeInTheDocument();

    secondGeocoding.resolve(HttpResponse.json({ results: [PARIS] }));
    await waitFor(() => expect(counts.forecast).toBe(2));
    expect(screen.queryByText(/18\.0 °C/iu)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^save$/iu })).not.toBeInTheDocument();

    secondForecast.resolve(HttpResponse.json(createForecastPayload(27, '°C', 0)));
    expect(await screen.findByText(/27\.0 °C/iu)).toBeInTheDocument();
  });
});

describe('Error Boundary recovery via new search', () => {
  it('clears the fallback and displays new results when searching directly from the error screen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    server.use(
      http.get(GEOCODING_URL, () => HttpResponse.json({ results: [MINSK] })),
      http.get(FORECAST_URL, () => HttpResponse.json(createForecastPayload(12, '°C', 2))),
    );

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /trigger render error/iu }));
    expect(screen.getByRole('region', { name: /results error/iu })).toBeInTheDocument();

    await submitCitySearch(user, 'Minsk', 'metric');
    expect(await screen.findByText(/12\.0 °C/iu)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /results error/iu })).not.toBeInTheDocument();
  });
});
