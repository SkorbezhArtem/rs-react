import { cleanup, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import {
  createForecastPayload,
  FORECAST_URL,
  GEOCODING_URL,
  renderAndSubmitCity,
  submitCitySearch,
} from './citySearchTestHelpers';
import { SAVED_LOCATIONS_STORAGE_KEY } from './hooks/savedLocationsHelpers';
import { server } from '../vitest.setup';

const PARIS = {
  id: 501,
  name: 'Paris',
  admin1: 'Ile-de-France',
  country: 'France',
  latitude: 48.8566,
  longitude: 2.3522,
};

const MINSK = {
  id: 502,
  name: 'Minsk',
  admin1: 'Minsk Region',
  country: 'Belarus',
  latitude: 53.9,
  longitude: 27.5667,
};

const CORRUPTED_STORAGE_FIXTURE = [
  {
    id: '501',
    name: 'Paris, Ile-de-France, France',
    latitude: 48.8566,
    longitude: 2.3522,
    units: 'metric',
    status: 'loading',
    weather: { tempC: 19, code: 1, fetchedAt: 100 },
  },
  {
    id: '501',
    name: 'Duplicate Paris',
    latitude: 48.8566,
    longitude: 2.3522,
    units: 'imperial',
    status: 'success',
  },
  {
    id: '502',
    name: 'Minsk, Minsk Region, Belarus',
    latitude: 53.9,
    longitude: 27.5667,
    units: 'imperial',
    status: 'error',
    error: 'Old error',
    weather: { tempC: 20, code: 2, fetchedAt: 100 },
  },
];

function seedSavedLocations(items: unknown[]) {
  window.localStorage.setItem(SAVED_LOCATIONS_STORAGE_KEY, JSON.stringify(items));
}

function mockParisAndMinsk() {
  server.use(
    http.get(GEOCODING_URL, ({ request }) => {
      const name = new URL(request.url).searchParams.get('name');
      return HttpResponse.json({ results: [name === 'Minsk' ? MINSK : PARIS] });
    }),
    http.get(FORECAST_URL, ({ request }) => {
      const unit = new URL(request.url).searchParams.get('temperature_unit');
      const payload =
        unit === 'fahrenheit'
          ? createForecastPayload(68, '°F', 2)
          : createForecastPayload(18, '°C', 1);
      return HttpResponse.json(payload);
    }),
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('Saved locations list', () => {
  it('saves in forecast units, updates on re-save without duplicates, and removes only the chosen row', async () => {
    mockParisAndMinsk();
    const user = await renderAndSubmitCity('Paris', 'metric');
    await screen.findByText(/18\.0 °C/iu);
    await user.selectOptions(screen.getByLabelText(/units/iu), 'imperial');
    await user.click(screen.getByRole('button', { name: /^save$/iu }));

    const savedSection = screen.getByRole('region', { name: /saved locations/iu });
    expect(within(savedSection).getAllByRole('listitem')).toHaveLength(1);
    expect(within(savedSection).getByText(/18\.0 °C \(metric/iu)).toBeInTheDocument();

    await submitCitySearch(user, 'Paris', 'imperial');
    await screen.findByText(/68\.0 °F/iu);
    await user.click(screen.getByRole('button', { name: /^save$/iu }));
    expect(within(savedSection).getAllByRole('listitem')).toHaveLength(1);
    expect(within(savedSection).getByText(/68\.0 °F \(imperial/iu)).toBeInTheDocument();

    await submitCitySearch(user, 'Minsk', 'metric');
    await screen.findByText(/18\.0 °C/iu);
    await user.click(screen.getByRole('button', { name: /^save$/iu }));
    expect(within(savedSection).getAllByRole('listitem')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /remove paris/iu }));
    expect(within(savedSection).getAllByRole('listitem')).toHaveLength(1);
    expect(within(savedSection).queryByText(/paris/iu)).not.toBeInTheDocument();
    expect(within(savedSection).getByText(/minsk/iu)).toBeInTheDocument();
  });
});

describe('Storage and reload', () => {
  it('restores cached cities without network calls and resets stale loading or error states', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    let networkRequests = 0;
    server.use(
      http.get(GEOCODING_URL, () => {
        networkRequests += 1;
        return HttpResponse.json({ results: [PARIS] });
      }),
      http.get(FORECAST_URL, () => {
        networkRequests += 1;
        return HttpResponse.json(createForecastPayload(10, '°C', 0));
      }),
    );

    seedSavedLocations(CORRUPTED_STORAGE_FIXTURE);
    render(<App />);
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    const savedSection = screen.getByRole('region', { name: /saved locations/iu });
    expect(within(savedSection).getAllByRole('listitem')).toHaveLength(2);
    expect(within(savedSection).getByText(/19\.0 °C/iu)).toBeInTheDocument();
    expect(within(savedSection).getByText(/68\.0 °F/iu)).toBeInTheDocument();
    expect(within(savedSection).queryByText(/refreshing/iu)).not.toBeInTheDocument();
    expect(within(savedSection).queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(networkRequests).toBe(0);
  });

  it('persists saved cities and removing the last city across remounts', async () => {
    mockParisAndMinsk();
    const user = await renderAndSubmitCity('Paris', 'metric');
    await screen.findByText(/18\.0 °C/iu);
    await user.click(screen.getByRole('button', { name: /^save$/iu }));
    cleanup();

    render(<App />);
    const savedSection = screen.getByRole('region', { name: /saved locations/iu });
    expect(within(savedSection).getByText(/paris, ile-de-france, france/iu)).toBeInTheDocument();
    expect(within(savedSection).getByText(/18\.0 °C \(metric, code: 1\)/iu)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /remove paris/iu }));
    expect(screen.queryByRole('region', { name: /saved locations/iu })).not.toBeInTheDocument();
    cleanup();

    render(<App />);
    expect(screen.queryByRole('region', { name: /saved locations/iu })).not.toBeInTheDocument();
  });
});
