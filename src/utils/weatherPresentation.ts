export type WeatherTheme = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';

export interface WeatherPresentation {
  label: string;
  icon: string;
  theme: WeatherTheme;
}

export function describeWeatherCode(code: number): WeatherPresentation {
  if (code === 0) {
    return { label: 'Clear sky', icon: '☀️', theme: 'clear' };
  }
  if (code >= 1 && code <= 3) {
    return code === 3
      ? { label: 'Overcast', icon: '☁️', theme: 'cloudy' }
      : { label: 'Partly cloudy', icon: '⛅', theme: 'cloudy' };
  }
  if (code === 45 || code === 48) {
    return { label: 'Fog', icon: '🌫️', theme: 'fog' };
  }
  if (code >= 51 && code <= 57) {
    return { label: 'Drizzle', icon: '🌦️', theme: 'rain' };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: 'Rain', icon: '🌧️', theme: 'rain' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: 'Snow', icon: '🌨️', theme: 'snow' };
  }
  if (code >= 95 && code <= 99) {
    return { label: 'Thunderstorm', icon: '⛈️', theme: 'storm' };
  }
  return { label: 'Current weather', icon: '🌤️', theme: 'cloudy' };
}

export function formatUpdatedAt(fetchedAt: number): string {
  return new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
