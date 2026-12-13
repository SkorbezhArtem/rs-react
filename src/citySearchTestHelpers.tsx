import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import App from './App';
import { server } from '../vitest.setup';

export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const SEARCH_ERROR_TEXT = 'Could not search cities. Please try again.';

export interface MockCity {
  id: number;
  name: string;
  admin1: string;
  country: string;
  latitude: number;
  longitude: number;
}

export function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function createForecastPayload(temp: number, unit: '°C' | '°F' = '°C', code = 0) {
  return {
    current: { temperature_2m: temp, weather_code: code },
    current_units: { temperature_2m: unit },
  };
}

export async function renderAndSubmitCity(
  city: string,
  units?: 'metric' | 'imperial',
): Promise<ReturnType<typeof userEvent.setup>> {
  const user = userEvent.setup();
  render(<App />);
  await submitCitySearch(user, city, units);
  return user;
}

export async function submitCitySearch(
  user: ReturnType<typeof userEvent.setup>,
  city: string,
  units?: 'metric' | 'imperial',
) {
  const input = screen.getByRole('textbox', { name: /city/iu });
  await user.clear(input);
  await user.type(input, city);
  if (units) {
    await user.selectOptions(screen.getByLabelText(/units/iu), units);
  }
  await user.click(screen.getByRole('button', { name: /search/iu }));
}

export function mockSingleCityForecast(city: MockCity, temp: number, onRequest?: () => void) {
  server.use(
    http.get(GEOCODING_URL, () => HttpResponse.json({ results: [city] })),
    http.get(FORECAST_URL, () => {
      onRequest?.();
      return HttpResponse.json(createForecastPayload(temp, '°C', 3));
    }),
  );
}
