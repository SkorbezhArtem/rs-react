import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createDeferred,
  createForecastPayload,
  FORECAST_URL,
  GEOCODING_URL,
  renderAndSubmitCity,
  SEARCH_ERROR_TEXT,
  submitCitySearch,
} from './citySearchTestHelpers';
import { server } from '../vitest.setup';

const WEATHER_ERROR_TEXT = 'Could not load the weather. Please try again.';

const MINSK_RESULT = {
  results: [
    {
      id: 201,
      name: 'Minsk',
      admin1: 'Minsk Region',
      country: 'Belarus',
      latitude: 53.9,
      longitude: 27.5667,
    },
  ],
};

const LATE_MOSCOW = {
  id: 401,
  name: 'Moscow',
  admin1: 'Moscow',
  country: 'Russia',
  latitude: 55.7558,
  longitude: 37.6173,
};

const FAST_MINSK = {
  id: 402,
  name: 'Minsk',
  admin1: 'Minsk Region',
  country: 'Belarus',
  latitude: 53.9,
  longitude: 27.5667,
};

afterEach(() => cleanup());

describe('City search errors', () => {
  it('renders a friendly error per failed attempt on HTTP 503, network failure, and invalid JSON', async () => {
    let attempts = 0;
    server.use(
      http.get(GEOCODING_URL, () => {
        attempts += 1;
        if (attempts === 1) return new HttpResponse('Service Unavailable', { status: 503 });
        if (attempts === 2) return HttpResponse.error();
        return new HttpResponse('{broken-json', {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
    const user = await renderAndSubmitCity('Paris');
    await waitFor(() => {
      expect(attempts).toBe(1);
      expect(screen.getByRole('alert')).toHaveTextContent(SEARCH_ERROR_TEXT);
    });
    await submitCitySearch(user, 'Rome');
    await waitFor(() => {
      expect(attempts).toBe(2);
      expect(screen.getByRole('alert')).toHaveTextContent(SEARCH_ERROR_TEXT);
    });
    await submitCitySearch(user, 'Oslo');
    await waitFor(() => {
      expect(attempts).toBe(3);
      expect(screen.getByRole('alert')).toHaveTextContent(SEARCH_ERROR_TEXT);
    });
  });
});

describe('Stale search responses', () => {
  it('aborts the first search request and keeps latest city weather when late response settles', async () => {
    const firstSearch = createDeferred<Response>();
    const secondSearch = createDeferred<Response>();
    let callIndex = 0;
    let firstAborted = false;
    server.use(
      http.get(GEOCODING_URL, ({ request }) => {
        callIndex += 1;
        if (callIndex === 1) {
          request.signal.addEventListener('abort', () => {
            firstAborted = true;
          });
          return firstSearch.promise;
        }
        return secondSearch.promise;
      }),
      http.get(FORECAST_URL, ({ request }) => {
        const lat = new URL(request.url).searchParams.get('latitude');
        return HttpResponse.json(createForecastPayload(lat === '55.7558' ? 15 : -10, '°C', 0));
      }),
    );
    const user = await renderAndSubmitCity('Moscow');
    await submitCitySearch(user, 'Minsk');
    await waitFor(() => expect(firstAborted).toBe(true));
    secondSearch.resolve(HttpResponse.json({ results: [FAST_MINSK] }));
    expect(await screen.findByText(/-10\.0 °C/iu)).toBeInTheDocument();
    firstSearch.resolve(HttpResponse.json({ results: [LATE_MOSCOW] }));
    const panel = screen.getByRole('region', { name: /selected city weather/iu });
    expect(within(panel).getByText(/-10\.0 °C/iu)).toBeInTheDocument();
    expect(within(panel).queryByText(/15\.0 °C/iu)).not.toBeInTheDocument();
    expect(within(panel).queryByText(/moscow/iu)).not.toBeInTheDocument();
  });
});

describe('Forecast errors and duplicate actions', () => {
  it('shows weather error in weather panel after forecast request fails', async () => {
    let forecastRequests = 0;
    server.use(
      http.get(GEOCODING_URL, () => HttpResponse.json(MINSK_RESULT)),
      http.get(FORECAST_URL, () => {
        forecastRequests += 1;
        return new HttpResponse('Forecast failure', { status: 500 });
      }),
    );
    await renderAndSubmitCity('Minsk');
    const panel = await screen.findByRole('region', { name: /selected city weather/iu });
    await waitFor(() => {
      expect(forecastRequests).toBe(1);
      expect(within(panel).getByRole('alert')).toHaveTextContent(WEATHER_ERROR_TEXT);
    });
  });

  it('ignores duplicate submit while search is in flight and keeps single request', async () => {
    const inFlightSearch = createDeferred<Response>();
    let geocodingRequests = 0;
    server.use(
      http.get(GEOCODING_URL, () => {
        geocodingRequests += 1;
        return inFlightSearch.promise;
      }),
    );
    const user = await renderAndSubmitCity('Minsk');
    await waitFor(() => expect(geocodingRequests).toBe(1));
    await user.click(screen.getByRole('button', { name: /search/iu }));
    inFlightSearch.resolve(HttpResponse.json({ results: [] }));
    expect(await screen.findByText(/no matching cities found/iu)).toBeInTheDocument();
    expect(geocodingRequests).toBe(1);
  });
});
