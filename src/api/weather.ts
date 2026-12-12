export type Units = 'metric' | 'imperial';
export type TemperatureUnit = 'celsius' | 'fahrenheit';

export function toTemperatureUnit(units: Units): TemperatureUnit {
  return units === 'imperial' ? 'fahrenheit' : 'celsius';
}

export interface ForecastResponse {
  current: {
    time: string;
    temperature_2m: number;
    weather_code: number;
  };
  current_units: {
    temperature_2m: string;
  };
}

export interface CurrentWeatherResult {
  tempC: number;
  code: number;
  fetchedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCelsius(value: number, unit: string): number {
  if (unit === '°C') {
    return value;
  }

  if (unit === '°F') {
    return (value - 32) * (5 / 9);
  }

  throw new RangeError(`Unsupported temperature unit: ${unit}`);
}

function parseForecastResponse(payload: unknown): {
  rawTemp: number;
  unit: string;
  code: number;
} {
  if (!isRecord(payload)) {
    throw new TypeError('Invalid forecast response: expected an object');
  }

  const { current, current_units: currentUnits } = payload;

  if (!isRecord(current) || !isRecord(currentUnits)) {
    throw new TypeError('Invalid forecast response: missing current or current_units');
  }

  const { temperature_2m: rawTemp, weather_code: code } = current;
  const { temperature_2m: unit } = currentUnits;

  if (typeof rawTemp !== 'number' || !Number.isFinite(rawTemp)) {
    throw new TypeError('Invalid forecast response: temperature_2m must be a finite number');
  }

  if (typeof code !== 'number' || !Number.isFinite(code)) {
    throw new TypeError('Invalid forecast response: weather_code must be a finite number');
  }

  if (typeof unit !== 'string') {
    throw new TypeError('Invalid forecast response: current_units.temperature_2m must be a string');
  }

  return { rawTemp, unit, code };
}

export async function fetchCurrentWeather(
  latitude: number,
  longitude: number,
  temperatureUnit: TemperatureUnit,
  signal?: AbortSignal,
): Promise<CurrentWeatherResult> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('current', 'temperature_2m,weather_code');
  url.searchParams.set('temperature_unit', temperatureUnit);

  const response = await fetch(url.toString(), { signal });

  if (!response.ok) {
    throw new Error(`Forecast request failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  const { rawTemp, unit, code } = parseForecastResponse(payload);
  const tempC = toCelsius(rawTemp, unit);

  return {
    tempC,
    code,
    fetchedAt: Date.now(),
  };
}
