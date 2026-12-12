import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../vitest.setup';
import { fetchCurrentWeather } from './weather';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

function createForecastBody(temperature: number, unit: string, weatherCode = 61) {
  return {
    current: { time: '2026-12-09T13:15', temperature_2m: temperature, weather_code: weatherCode },
    current_units: { temperature_2m: unit },
  };
}

describe('fetchCurrentWeather units', () => {
  it('keeps celsius temperature unchanged and sends celsius unit', async () => {
    let requestedUnit: string | null = null;
    server.use(
      http.get(FORECAST_URL, ({ request }) => {
        requestedUnit = new URL(request.url).searchParams.get('temperature_unit');
        return HttpResponse.json(createForecastBody(11.9, '\u00B0C', 61));
      }),
    );

    const result = await fetchCurrentWeather(48.85, 2.35, 'celsius');
    expect(requestedUnit).toBe('celsius');
    expect(result.tempC).toBeCloseTo(11.9, 5);
    expect(result.code).toBe(61);
    expect(typeof result.fetchedAt).toBe('number');
  });

  it('converts fahrenheit response to celsius and sends fahrenheit unit', async () => {
    let requestedUnit: string | null = null;
    server.use(
      http.get(FORECAST_URL, ({ request }) => {
        requestedUnit = new URL(request.url).searchParams.get('temperature_unit');
        return HttpResponse.json(createForecastBody(53.4, '\u00B0F', 61));
      }),
    );

    const result = await fetchCurrentWeather(48.85, 2.35, 'fahrenheit');
    expect(requestedUnit).toBe('fahrenheit');
    expect(result.tempC).toBeCloseTo(11.89, 2);
    expect(result.code).toBe(61);
  });
});

describe('fetchCurrentWeather errors', () => {
  it('rejects on unsupported unit, invalid shape, or HTTP 503 with JSON body', async () => {
    server.use(http.get(FORECAST_URL, () => HttpResponse.json(createForecastBody(285, 'K', 61))));
    await expect(fetchCurrentWeather(48.85, 2.35, 'celsius')).rejects.toThrow();

    server.use(http.get(FORECAST_URL, () => HttpResponse.json([])));
    await expect(fetchCurrentWeather(48.85, 2.35, 'celsius')).rejects.toThrow();

    server.use(
      http.get(FORECAST_URL, () =>
        HttpResponse.json(createForecastBody(10, '\u00B0C', 61), { status: 503 }),
      ),
    );
    await expect(fetchCurrentWeather(48.85, 2.35, 'celsius')).rejects.toThrow();
  });
});
