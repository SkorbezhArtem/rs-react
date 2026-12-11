import { useState, type Dispatch, type SetStateAction, type SyntheticEvent } from 'react';
import {
  CandidateList,
  SearchForm,
  WeatherPanel,
  type Units,
  type WeatherTarget,
  type WeatherViewState,
} from './components/WeatherSections';
import { useCitySearch, type CityCandidate, type CitySearchState } from './hooks/useCitySearch';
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
  searchId: number,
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
    submittedSearch: { query: trimmed, units: prev.draftUnits, requestId: searchId + 1 },
  }));
}

function useWeatherDashboard() {
  const [form, setForm] = useState<SearchFormState>({
    draftQuery: '',
    draftUnits: 'metric',
    submittedSearch: null,
  });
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

  const handleSearchSubmit = (e: SyntheticEvent<HTMLFormElement>) =>
    submitSearchRequest(e, form, searchId, searchState, weatherState, setForm, setManualSelection);

  const handleSelectCity = (city: CityCandidate) => {
    const isDup =
      chosenCity?.id === city.id &&
      weatherState.units === activeUnits &&
      weatherState.status === 'loading';
    if (!isDup) {
      const nextSeq =
        manualSelection && manualSelection.searchId === searchId
          ? manualSelection.selectionSeq + 1
          : 1;
      setManualSelection({ city, searchId, selectionSeq: nextSeq });
    }
  };

  return {
    draftQuery: form.draftQuery,
    draftUnits: form.draftUnits,
    setDraftQuery: (draftQuery: string) => setForm((prev) => ({ ...prev, draftQuery })),
    setDraftUnits: (draftUnits: Units) => setForm((prev) => ({ ...prev, draftUnits })),
    searchState,
    weatherState,
    handleSearchSubmit,
    handleSelectCity,
  };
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
      <CandidateList searchState={d.searchState} onSelectCity={d.handleSelectCity} />
      <WeatherPanel state={d.weatherState} />
    </main>
  );
}

export default App;
