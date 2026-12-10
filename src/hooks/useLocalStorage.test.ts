import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocalStorage } from './useLocalStorage';

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function setupStorageHooks() {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });
}

describe('useLocalStorage restoration and writing', () => {
  setupStorageHooks();

  it('restores stored value A instead of initialValue on mount', () => {
    window.localStorage.setItem('cities', JSON.stringify(['Minsk', 'Berlin']));
    const { result } = renderHook(() => useLocalStorage('cities', ['Fallback'], isStringArray));
    expect(result.current.value).toEqual(['Minsk', 'Berlin']);
  });

  it('keeps A across rerender after writeValue(B) and reads B on remount', () => {
    window.localStorage.setItem('cities', JSON.stringify(['A']));
    const firstMount = renderHook(() => useLocalStorage('cities', ['Initial'], isStringArray));
    act(() => {
      firstMount.result.current.writeValue(['B']);
    });
    firstMount.rerender();
    expect(firstMount.result.current.value).toEqual(['A']);
    expect(window.localStorage.getItem('cities')).toBe(JSON.stringify(['B']));
    firstMount.unmount();

    const secondMount = renderHook(() => useLocalStorage('cities', ['Initial'], isStringArray));
    expect(secondMount.result.current.value).toEqual(['B']);
  });
});

describe('useLocalStorage fallback and storage errors', () => {
  setupStorageHooks();

  it('returns initialValue and does not create key when key is missing', () => {
    const initialValue = ['Default'];
    const { result } = renderHook(() =>
      useLocalStorage('missing-key', initialValue, isStringArray),
    );
    expect(result.current.value).toEqual(initialValue);
    expect(window.localStorage.getItem('missing-key')).toBeNull();
  });

  it('returns initialValue without overwriting for null or malformed JSON', () => {
    const initialValue = ['Default'];
    window.localStorage.setItem('cities', 'null');
    const nullHook = renderHook(() => useLocalStorage('cities', initialValue, isStringArray));
    expect(nullHook.result.current.value).toEqual(initialValue);
    expect(window.localStorage.getItem('cities')).toBe('null');
    nullHook.unmount();

    window.localStorage.setItem('cities', '{broken-json');
    const brokenHook = renderHook(() => useLocalStorage('cities', initialValue, isStringArray));
    expect(brokenHook.result.current.value).toEqual(initialValue);
    expect(window.localStorage.getItem('cities')).toBe('{broken-json');
  });

  it('falls back to initialValue on read error and keeps snapshot on write error', () => {
    const initialValue = ['Safe'];
    window.localStorage.setItem('cities', JSON.stringify(['A']));
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('Storage read blocked');
    });

    const { result } = renderHook(() => useLocalStorage('cities', initialValue, isStringArray));
    expect(result.current.value).toEqual(initialValue);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Quota exceeded');
    });
    expect(() => {
      act(() => {
        result.current.writeValue(['B']);
      });
    }).not.toThrow();
    expect(result.current.value).toEqual(initialValue);
  });
});
