import type { SyntheticEvent } from 'react';
import type { CurrentWeatherResult, TemperatureUnit } from '../api/weather';
import type { CityCandidate, CitySearchState } from '../hooks/useCitySearch';
import styles from './WeatherSections.module.css';

export type Units = 'metric' | 'imperial';
export type WeatherStatus = 'idle' | 'loading' | 'success' | 'error';

export interface WeatherTarget {
  city: CityCandidate;
  units: Units;
  key: string;
}

export interface WeatherViewState {
  city: CityCandidate | null;
  units: Units;
  status: WeatherStatus;
  data: CurrentWeatherResult | null;
  error: string | null;
}

export function toTemperatureUnit(units: Units): TemperatureUnit {
  return units === 'imperial' ? 'fahrenheit' : 'celsius';
}

export function formatTemperature(tempC: number, units: Units): string {
  if (units === 'imperial') {
    return `${(tempC * (9 / 5) + 32).toFixed(1)} °F`;
  }
  return `${tempC.toFixed(1)} °C`;
}

export function formatCityLocation(city: CityCandidate): string {
  const parts = [city.admin1, city.country].filter(
    (part): part is string => typeof part === 'string' && part.trim().length > 0,
  );
  return parts.length > 0 ? parts.join(', ') : 'Unknown region';
}

export function SearchForm(props: {
  draftQuery: string;
  draftUnits: Units;
  onQueryChange: (value: string) => void;
  onUnitsChange: (value: Units) => void;
  onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className={styles.searchForm} onSubmit={props.onSubmit}>
      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="city-search-input">
          City
        </label>
        <input
          className={styles.input}
          id="city-search-input"
          type="text"
          value={props.draftQuery}
          onChange={(e) => props.onQueryChange(e.target.value)}
          placeholder="Enter city name"
        />
      </div>
      <div className={styles.unitsGroup}>
        <label className={styles.label} htmlFor="units-select">
          Units
        </label>
        <select
          className={styles.select}
          id="units-select"
          value={props.draftUnits}
          onChange={(e) => props.onUnitsChange(e.target.value as Units)}
        >
          <option value="metric">metric (°C)</option>
          <option value="imperial">imperial (°F)</option>
        </select>
      </div>
      <button className={styles.submitButton} type="submit">
        Search
      </button>
    </form>
  );
}

export function CandidateList(props: {
  searchState: CitySearchState;
  onSelectCity: (city: CityCandidate) => void;
}) {
  if (props.searchState.status === 'loading') {
    return <p className={styles.statusText}>Searching cities...</p>;
  }
  if (props.searchState.status === 'error') {
    return (
      <p className={styles.errorText} role="alert">
        {props.searchState.errorMessage}
      </p>
    );
  }
  if (props.searchState.status === 'empty') {
    return <p className={styles.statusText}>No matching cities found.</p>;
  }
  if (props.searchState.status !== 'success' || props.searchState.candidates.length <= 1) {
    return null;
  }
  return (
    <ul className={styles.candidateList}>
      {props.searchState.candidates.map((city) => (
        <li key={city.id}>
          <button
            className={styles.candidateButton}
            type="button"
            onClick={() => props.onSelectCity(city)}
          >
            <strong>{city.name}</strong> — {formatCityLocation(city)}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function WeatherPanel({ state }: { state: WeatherViewState }) {
  if (!state.city) {
    return null;
  }
  return (
    <section className={styles.weatherPanel} aria-label="Selected city weather">
      <h2 className={styles.weatherHeading}>
        {state.city.name} ({formatCityLocation(state.city)})
      </h2>
      <p className={styles.weatherMeta}>Units: {state.units}</p>
      {state.status === 'loading' && <p className={styles.statusText}>Loading weather...</p>}
      {state.status === 'error' && (
        <p className={styles.errorText} role="alert">
          {state.error}
        </p>
      )}
      {state.status === 'success' && state.data && (
        <p className={styles.weatherTemp}>
          Temperature: {formatTemperature(state.data.tempC, state.units)} (code: {state.data.code})
        </p>
      )}
    </section>
  );
}
