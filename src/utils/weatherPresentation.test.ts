import { describe, expect, it } from 'vitest';
import { describeWeatherCode, formatUpdatedAt } from './weatherPresentation';

describe('describeWeatherCode', () => {
  it('maps WMO weather codes to human-readable labels, icons, and themes', () => {
    expect(describeWeatherCode(0)).toEqual({ label: 'Clear sky', icon: '☀️', theme: 'clear' });
    expect(describeWeatherCode(2)).toEqual({
      label: 'Partly cloudy',
      icon: '⛅',
      theme: 'cloudy',
    });
    expect(describeWeatherCode(3)).toEqual({ label: 'Overcast', icon: '☁️', theme: 'cloudy' });
    expect(describeWeatherCode(45)).toEqual({ label: 'Fog', icon: '🌫️', theme: 'fog' });
    expect(describeWeatherCode(51)).toEqual({ label: 'Drizzle', icon: '🌦️', theme: 'rain' });
    expect(describeWeatherCode(61)).toEqual({ label: 'Rain', icon: '🌧️', theme: 'rain' });
    expect(describeWeatherCode(80)).toEqual({ label: 'Rain', icon: '🌧️', theme: 'rain' });
    expect(describeWeatherCode(71)).toEqual({ label: 'Snow', icon: '🌨️', theme: 'snow' });
    expect(describeWeatherCode(86)).toEqual({ label: 'Snow', icon: '🌨️', theme: 'snow' });
    expect(describeWeatherCode(95)).toEqual({
      label: 'Thunderstorm',
      icon: '⛈️',
      theme: 'storm',
    });
    expect(describeWeatherCode(999)).toEqual({
      label: 'Current weather',
      icon: '🌤️',
      theme: 'cloudy',
    });
  });
});

describe('formatUpdatedAt', () => {
  it('formats a fetchedAt timestamp into a readable time string', () => {
    const formatted = formatUpdatedAt(new Date(2026, 11, 12, 19, 45).getTime());
    expect(formatted).toMatch(/\d{1,2}:\d{2}/u);
  });
});
