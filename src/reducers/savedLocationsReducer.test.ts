import { describe, expect, it } from 'vitest';
import {
  initialSavedLocationsState,
  savedLocationsReducer,
  type SavedLocation,
  type SavedLocationsState,
} from './savedLocationsReducer';

function createLocation(
  id: string,
  name: string,
  units: 'metric' | 'imperial' = 'metric',
): SavedLocation {
  return {
    id,
    name,
    latitude: 52.52,
    longitude: 13.4,
    units,
    status: 'idle',
  };
}

describe('savedLocationsReducer — save and remove', () => {
  it('saves duplicate-named cities separately, updates one on re-save, and removes only target', () => {
    const parisA = createLocation('paris-fr', 'Paris', 'metric');
    const parisB = createLocation('paris-tx', 'Paris', 'imperial');

    const s1 = savedLocationsReducer(initialSavedLocationsState, {
      type: 'save',
      location: parisA,
    });
    const s2 = savedLocationsReducer(s1, { type: 'save', location: parisB });
    expect(s2.items.map((item) => item.id)).toEqual(['paris-fr', 'paris-tx']);

    const updatedParisA: SavedLocation = {
      ...parisA,
      units: 'imperial',
      status: 'success',
      weather: { tempC: 18, code: 1, fetchedAt: 1000 },
    };
    const s2Snapshot = structuredClone(s2);

    const s3 = savedLocationsReducer(s2, { type: 'save', location: updatedParisA });
    expect(s3.items).toEqual([updatedParisA, parisB]);
    expect(s2).toEqual(s2Snapshot);

    const s3Snapshot = structuredClone(s3);
    const s4 = savedLocationsReducer(s3, { type: 'remove', id: 'paris-fr' });
    expect(s4.items).toEqual([parisB]);
    expect(s3).toEqual(s3Snapshot);
  });
});

describe('savedLocationsReducer — request lifecycle', () => {
  it('moves target city to loading and then success without mutating prior state', () => {
    const berlin = createLocation('berlin', 'Berlin');
    const madrid = createLocation('madrid', 'Madrid');
    const baseState: SavedLocationsState = { items: [berlin, madrid], activeRequestIdsById: {} };
    const baseSnapshot = structuredClone(baseState);

    const loadingState = savedLocationsReducer(baseState, {
      type: 'requestStart',
      id: 'berlin',
      requestId: 1,
    });
    expect(loadingState.items.map((item) => item.status)).toEqual(['loading', 'idle']);
    expect(loadingState.activeRequestIdsById).toEqual({ berlin: 1 });
    expect(baseState).toEqual(baseSnapshot);

    const weather = { tempC: 14, code: 2, fetchedAt: 2000 };
    const successState = savedLocationsReducer(loadingState, {
      type: 'requestSuccess',
      id: 'berlin',
      requestId: 1,
      weather,
    });
    expect(successState.items[0]).toEqual({ ...berlin, status: 'success', weather });
    expect(successState.activeRequestIdsById).toEqual({});
  });

  it('moves target city to error with message and clears active request id', () => {
    const berlin = createLocation('berlin', 'Berlin');
    const loadingState = savedLocationsReducer(
      { items: [berlin], activeRequestIdsById: {} },
      { type: 'requestStart', id: 'berlin', requestId: 2 },
    );

    const errorState = savedLocationsReducer(loadingState, {
      type: 'requestError',
      id: 'berlin',
      requestId: 2,
      error: 'Network timeout',
    });
    expect(errorState.items[0].status).toBe('error');
    expect(errorState.items[0].error).toBe('Network timeout');
    expect(errorState.activeRequestIdsById).toEqual({});
  });
});

describe('savedLocationsReducer — re-save invalidates active request', () => {
  it('keeps fresh weather when stale response arrives after re-saving during request', () => {
    const london = createLocation('london', 'London');
    const freshWeather = { tempC: 18, code: 1, fetchedAt: 4000 };
    const staleWeather = { tempC: 12, code: 61, fetchedAt: 2000 };

    const started = savedLocationsReducer(
      { items: [london], activeRequestIdsById: {} },
      { type: 'requestStart', id: 'london', requestId: 5 },
    );
    const reSaved: SavedLocation = { ...london, status: 'success', weather: freshWeather };
    const afterReSave = savedLocationsReducer(started, { type: 'save', location: reSaved });
    const snapshot = structuredClone(afterReSave);

    const afterStale = savedLocationsReducer(afterReSave, {
      type: 'requestSuccess',
      id: 'london',
      requestId: 5,
      weather: staleWeather,
    });
    expect(afterStale).toEqual(afterReSave);
    expect(afterStale.items[0].weather).toEqual(freshWeather);
    expect(afterStale.activeRequestIdsById).toEqual({});
    expect(afterReSave).toEqual(snapshot);
  });
});

describe('savedLocationsReducer — stale response with active request', () => {
  it('ignores stale request #1 while request #2 is active after remove and re-add', () => {
    const london = createLocation('london', 'London');
    const staleWeather = { tempC: 9, code: 61, fetchedAt: 3000 };
    const s1 = savedLocationsReducer(
      { items: [london], activeRequestIdsById: {} },
      { type: 'requestStart', id: 'london', requestId: 1 },
    );
    const s2 = savedLocationsReducer(s1, { type: 'remove', id: 'london' });
    const reAdded: SavedLocation = { ...london, status: 'idle', weather: undefined };
    const s3 = savedLocationsReducer(s2, { type: 'save', location: reAdded });
    const s4 = savedLocationsReducer(s3, { type: 'requestStart', id: 'london', requestId: 2 });
    const snapshot = structuredClone(s4);

    const afterStale = savedLocationsReducer(s4, {
      type: 'requestSuccess',
      id: 'london',
      requestId: 1,
      weather: staleWeather,
    });
    expect(afterStale).toEqual(s4);
    expect(afterStale.items[0].status).toBe('loading');
    expect(afterStale.items[0].weather).toBeUndefined();
    expect(afterStale.activeRequestIdsById).toEqual({ london: 2 });
    expect(s4).toEqual(snapshot);
  });
});

describe('savedLocationsReducer — duplicate completion', () => {
  it('ignores duplicate completion after request has already finished', () => {
    const london = createLocation('london', 'London');
    const firstWeather = { tempC: 19, code: 0, fetchedAt: 5000 };
    const secondWeather = { tempC: 11, code: 3, fetchedAt: 6000 };

    const started = savedLocationsReducer(
      { items: [london], activeRequestIdsById: {} },
      { type: 'requestStart', id: 'london', requestId: 1 },
    );
    const completed = savedLocationsReducer(started, {
      type: 'requestSuccess',
      id: 'london',
      requestId: 1,
      weather: firstWeather,
    });
    const snapshot = structuredClone(completed);

    expect(
      savedLocationsReducer(completed, {
        type: 'requestSuccess',
        id: 'london',
        requestId: 1,
        weather: secondWeather,
      }),
    ).toEqual(completed);
    expect(
      savedLocationsReducer(completed, {
        type: 'requestError',
        id: 'london',
        requestId: 1,
        error: 'Duplicate error',
      }),
    ).toEqual(completed);
    expect(completed).toEqual(snapshot);
  });
});

describe('savedLocationsReducer — missing city', () => {
  it('leaves state unchanged when requestStart targets a missing city', () => {
    const oslo = createLocation('oslo', 'Oslo');
    const baseState: SavedLocationsState = { items: [oslo], activeRequestIdsById: {} };
    const snapshot = structuredClone(baseState);

    const nextState = savedLocationsReducer(baseState, {
      type: 'requestStart',
      id: 'missing-id',
      requestId: 7,
    });
    expect(nextState).toEqual(baseState);
    expect(baseState).toEqual(snapshot);
  });
});
