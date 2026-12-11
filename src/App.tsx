import { useState, type Dispatch, type SetStateAction, type SyntheticEvent } from 'react';
import { ErrorBoundary, RenderErrorTrigger } from './components/ErrorBoundary';
import {
  CandidateList,
  formatTemperature,
  SearchForm,
  WeatherPanel,
  type Units,
  type WeatherTarget,
  type WeatherViewState,
} from './components/WeatherSections';
import { useCitySearch, type CityCandidate, type CitySearchState } from './hooks/useCitySearch';
import { useSavedLocations, type SavedLocation } from './hooks/useSavedLocations';
import { useWeatherSearch } from './hooks/useWeatherSearch';

interface SubmittedSearch {
  query: string;
  units: Units;
  requestId: number;
}

interface SearchFormState {
  draftQuery: string;
  draftUnits: Units;
  submittedSearch: SubmittedSearch | null;
  nextSearchId: number;
}

interface ManualSelection {
  city: CityCandidate;
  searchId: number;
  selectionSeq: number;
}

function resolveWeatherTarget(
  searchState: CitySearchState,
  manualSelection: ManualSelection | null,
  searchId: number,
  activeUnits: Units,
): { chosenCity: CityCandidate | null; weatherTarget: WeatherTarget | null } {
  const autoCity =
    searchState.status === 'success' && searchState.candidates.length === 1
      ? searchState.candidates[0]
      : null;
  const activeManual =
    manualSelection && manualSelection.searchId === searchId ? manualSelection : null;
  const chosenCity = activeManual ? activeManual.city : autoCity;
  const selectionSeq = activeManual ? activeManual.selectionSeq : 0;
  const weatherTarget: WeatherTarget | null = chosenCity
    ? {
        city: chosenCity,
        units: activeUnits,
        key: `${searchId}:${selectionSeq}:${chosenCity.id}:${activeUnits}`,
      }
    : null;
  return { chosenCity, weatherTarget };
}

function submitSearchRequest(
  event: SyntheticEvent<HTMLFormElement>,
  form: SearchFormState,
  searchState: CitySearchState,
  weatherState: WeatherViewState,
  setForm: Dispatch<SetStateAction<SearchFormState>>,
  setManualSelection: Dispatch<SetStateAction<ManualSelection | null>>,
): void {
  event.preventDefault();
  const trimmed = form.draftQuery.trim();
  const isSame =
    form.submittedSearch?.query === trimmed && form.submittedSearch.units === form.draftUnits;
  const isInFlight = searchState.status === 'loading' || weatherState.status === 'loading';
  if (!trimmed || (isSame && isInFlight)) {
    return;
  }
  setManualSelection(null);
  setForm((prev) => ({
    ...prev,
    submittedSearch: { query: trimmed, units: prev.draftUnits, requestId: prev.nextSearchId },
    nextSearchId: prev.nextSearchId + 1,
  }));
}

function selectCityCandidate(
  city: CityCandidate,
  chosenCity: CityCandidate | null,
  weatherState: WeatherViewState,
  activeUnits: Units,
  manualSelection: ManualSelection | null,
  searchId: number,
  setManualSelection: Dispatch<SetStateAction<ManualSelection | null>>,
): void {
  const isDup =
    chosenCity?.id === city.id &&
    weatherState.units === activeUnits &&
    weatherState.status === 'loading';
  if (isDup) {
    return;
  }
  const nextSeq =
    manualSelection && manualSelection.searchId === searchId ? manualSelection.selectionSeq + 1 : 1;
  setManualSelection({ city, searchId, selectionSeq: nextSeq });
}

function saveWeatherSnapshot(
  weatherState: WeatherViewState,
  saveLocation: (
    city: CityCandidate,
    weather: NonNullable<WeatherViewState['data']>,
    units: Units,
  ) => void,
): void {
  if (!weatherState.city || !weatherState.data || weatherState.status !== 'success') {
    return;
  }
  saveLocation(weatherState.city, weatherState.data, weatherState.units);
}

const INITIAL_SEARCH_FORM: SearchFormState = {
  draftQuery: '',
  draftUnits: 'metric',
  submittedSearch: null,
  nextSearchId: 1,
};

function resetSearchResults(
  setForm: Dispatch<SetStateAction<SearchFormState>>,
  setManualSelection: Dispatch<SetStateAction<ManualSelection | null>>,
): void {
  setManualSelection(null);
  setForm((prev) => ({ ...prev, submittedSearch: null }));
}

function useWeatherDashboard() {
  const [form, setForm] = useState<SearchFormState>(INITIAL_SEARCH_FORM);
  const [manualSelection, setManualSelection] = useState<ManualSelection | null>(null);
  const searchState = useCitySearch(form.submittedSearch);
  const activeUnits = form.submittedSearch?.units ?? form.draftUnits;
  const searchId = form.submittedSearch?.requestId ?? 0;
  const { chosenCity, weatherTarget } = resolveWeatherTarget(
    searchState,
    manualSelection,
    searchId,
    activeUnits,
  );
  const weatherState = useWeatherSearch(weatherTarget);
  const { savedLocations, saveLocation, removeLocation, refetchLocation } = useSavedLocations();
  const canSave =
    weatherState.status === 'success' && weatherState.city !== null && weatherState.data !== null;
  const onSubmit = (e: SyntheticEvent<HTMLFormElement>) =>
    submitSearchRequest(e, form, searchState, weatherState, setForm, setManualSelection);
  const onSelectCity = (city: CityCandidate) =>
    selectCityCandidate(
      city,
      chosenCity,
      weatherState,
      activeUnits,
      manualSelection,
      searchId,
      setManualSelection,
    );

  return {
    draftQuery: form.draftQuery,
    draftUnits: form.draftUnits,
    searchId,
    setDraftQuery: (draftQuery: string) => setForm((prev) => ({ ...prev, draftQuery })),
    setDraftUnits: (draftUnits: Units) => setForm((prev) => ({ ...prev, draftUnits })),
    searchState,
    weatherState,
    savedLocations,
    canSave,
    handleSearchSubmit: onSubmit,
    handleSelectCity: onSelectCity,
    handleSaveCurrent: () => saveWeatherSnapshot(weatherState, saveLocation),
    handleResetResults: () => resetSearchResults(setForm, setManualSelection),
    removeLocation,
    refetchLocation,
  };
}

function SavedLocationsSection(props: {
  items: SavedLocation[];
  onRemove: (id: string) => void;
  onRefetch: (id: string) => void;
}) {
  if (props.items.length === 0) {
    return null;
  }
  return (
    <section aria-label="Saved locations">
      <h2>Saved locations</h2>
      <ul>
        {props.items.map((item) => {
          const isLoading = item.status === 'loading';
          const errorMessage = item.status === 'error' ? item.error : undefined;

          return (
            <li key={item.id}>
              <span>
                <strong>{item.name}</strong>
                {item.weather
                  ? ` — ${formatTemperature(item.weather.tempC, item.units)} (${item.units}, code: ${item.weather.code})`
                  : ` (${item.units})`}
              </span>
              {isLoading && <span aria-live="polite"> Refreshing...</span>}
              {errorMessage && <span role="alert"> {errorMessage}</span>}
              <button
                type="button"
                aria-label={`Refresh ${item.name}`}
                disabled={isLoading}
                onClick={() => props.onRefetch(item.id)}
              >
                Refresh
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() => props.onRemove(item.id)}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function App() {
  const d = useWeatherDashboard();

  return (
    <main>
      <h1>Weather Dashboard</h1>
      <SearchForm
        draftQuery={d.draftQuery}
        draftUnits={d.draftUnits}
        onQueryChange={d.setDraftQuery}
        onUnitsChange={d.setDraftUnits}
        onSubmit={d.handleSearchSubmit}
      />
      <ErrorBoundary key={d.searchId} onReset={d.handleResetResults}>
        <CandidateList searchState={d.searchState} onSelectCity={d.handleSelectCity} />
        <WeatherPanel state={d.weatherState} />
        {d.canSave && (
          <button type="button" onClick={d.handleSaveCurrent}>
            Save
          </button>
        )}
        <RenderErrorTrigger />
      </ErrorBoundary>
      <SavedLocationsSection
        items={d.savedLocations}
        onRemove={d.removeLocation}
        onRefetch={d.refetchLocation}
      />
    </main>
  );
}

export default App;
