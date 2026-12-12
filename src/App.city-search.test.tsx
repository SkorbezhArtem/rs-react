import { cleanup, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createDeferred,
  createForecastPayload,
  FORECAST_URL,
  GEOCODING_URL,
  mockSingleCityForecast,
  renderAndSubmitCity,
} from './citySearchTestHelpers';
import { server } from '../vitest.setup';

const SPRINGFIELD_CITIES = [
  {
    id: 101,
    name: 'Springfield',
    admin1: 'Illinois',
    country: 'United States',
    latitude: 39.7817,
    longitude: -89.6501,
  },
  {
    id: 102,
    name: 'Springfield',
    admin1: 'Oregon',
    country: 'United States',
    latitude: 44.0462,
    longitude: -123.022,
  },
];
const MINSK_CITY = {
  id: 201,
  name: 'Minsk',
  admin1: 'Minsk Region',
  country: 'Belarus',
  latitude: 53.9,
  longitude: 27.5667,
};
const BERLIN_CITY = {
  id: 301,
  name: 'Berlin',
  admin1: 'Berlin',
  country: 'Germany',
  latitude: 52.52,
  longitude: 13.405,
};

afterEach(() => cleanup());

describe('Multiple and single city matches', () => {
  it('delays weather until selection, checks selected city coordinates and submit units', async () => {
    const weatherCalls: URL[] = [];
    server.use(
      http.get(GEOCODING_URL, () => HttpResponse.json({ results: SPRINGFIELD_CITIES })),
      http.get(FORECAST_URL, ({ request }) => {
        weatherCalls.push(new URL(request.url));
        return HttpResponse.json(createForecastPayload(68, '°F', 1));
      }),
    );
    const user = await renderAndSubmitCity('Springfield', 'imperial');
    expect(
      await screen.findByRole('button', { name: /springfield.*illinois.*united states/iu }),
    ).toBeInTheDocument();
    const secondOption = await screen.findByRole('button', {
      name: /springfield.*oregon.*united states/iu,
    });
    await user.selectOptions(screen.getByLabelText(/units/iu), 'metric');
    expect(weatherCalls).toHaveLength(0);
    await user.click(secondOption);
    await waitFor(() => expect(weatherCalls).toHaveLength(1));
    expect(weatherCalls[0]?.searchParams.get('latitude')).toBe('44.0462');
    expect(weatherCalls[0]?.searchParams.get('longitude')).toBe('-123.022');
    expect(weatherCalls[0]?.searchParams.get('temperature_unit')).toBe('fahrenheit');
    expect(await screen.findByText(/68\.0 °F/iu)).toBeInTheDocument();
  });

  it('automatically fetches weather when there is a single match', async () => {
    let weatherRequests = 0;
    mockSingleCityForecast(MINSK_CITY, 5, () => {
      weatherRequests += 1;
    });
    await renderAndSubmitCity('Minsk');
    expect(await screen.findByText(/5\.0 °C/iu)).toBeInTheDocument();
    expect(weatherRequests).toBe(1);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});

describe('Empty results and loading states', () => {
  it('handles empty search results without requesting weather', async () => {
    let weatherRequests = 0;
    server.use(
      http.get(GEOCODING_URL, () => HttpResponse.json({ results: [] })),
      http.get(FORECAST_URL, () => {
        weatherRequests += 1;
        return HttpResponse.json(createForecastPayload(12, '°C', 0));
      }),
    );
    await renderAndSubmitCity('NowhereCity');
    expect(await screen.findByText(/no matching cities found/iu)).toBeInTheDocument();
    expect(weatherRequests).toBe(0);
  });

  it('shows loading states during city search and weather fetch', async () => {
    const geoDeferred = createDeferred<Response>();
    const weatherDeferred = createDeferred<Response>();
    server.use(
      http.get(GEOCODING_URL, () => geoDeferred.promise),
      http.get(FORECAST_URL, () => weatherDeferred.promise),
    );
    await renderAndSubmitCity('Berlin');
    expect(await screen.findByText(/searching cities/iu)).toBeInTheDocument();
    geoDeferred.resolve(HttpResponse.json({ results: [BERLIN_CITY] }));
    expect(await screen.findByText(/loading weather/iu)).toBeInTheDocument();
    weatherDeferred.resolve(HttpResponse.json(createForecastPayload(9, '°C', 2)));
    expect(await screen.findByText(/9\.0 °C/iu)).toBeInTheDocument();
  });
});
