import { useEffect, useState } from 'react';
import { fetchCurrentWeather, type CurrentWeatherResult } from '../api/weather';
import {
  toTemperatureUnit,
  type Units,
  type WeatherStatus,
  type WeatherTarget,
  type WeatherViewState,
} from '../components/WeatherSections';

export const WEATHER_ERROR_MESSAGE = 'Could not load the weather. Please try again.';

interface WeatherRequestParams {
  key: string;
  latitude: number;
  longitude: number;
  units: Units;
}

interface CompletedWeather {
  key: string;
  status: Exclude<WeatherStatus, 'idle' | 'loading'>;
  data: CurrentWeatherResult | null;
  error: string | null;
}

function startWeatherLoad(
  params: WeatherRequestParams,
  onComplete: (result: CompletedWeather) => void,
): () => void {
  const controller = new AbortController();
  let cancelled = false;

  fetchCurrentWeather(
    params.latitude,
    params.longitude,
    toTemperatureUnit(params.units),
    controller.signal,
  )
    .then((data) => {
      if (!cancelled && !controller.signal.aborted) {
        onComplete({ key: params.key, status: 'success', data, error: null });
      }
    })
    .catch(() => {
      if (!cancelled && !controller.signal.aborted) {
        onComplete({
          key: params.key,
          status: 'error',
          data: null,
          error: WEATHER_ERROR_MESSAGE,
        });
      }
    });

  return () => {
    cancelled = true;
    controller.abort();
  };
}

export function useWeatherSearch(target: WeatherTarget | null): WeatherViewState {
  const [completed, setCompleted] = useState<CompletedWeather | null>(null);
  const targetKey = target?.key ?? '';
  const lat = target?.city.latitude;
  const lon = target?.city.longitude;
  const units = target?.units;

  useEffect(() => {
    if (!targetKey || lat === undefined || lon === undefined || !units) {
      return;
    }
    return startWeatherLoad({ key: targetKey, latitude: lat, longitude: lon, units }, setCompleted);
  }, [targetKey, lat, lon, units]);

  if (!target) {
    return { city: null, units: 'metric', status: 'idle', data: null, error: null };
  }
  if (!completed || completed.key !== target.key) {
    return { city: target.city, units: target.units, status: 'loading', data: null, error: null };
  }
  return {
    city: target.city,
    units: target.units,
    status: completed.status,
    data: completed.data,
    error: completed.error,
  };
}
