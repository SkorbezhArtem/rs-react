import { useCallback, useState } from 'react';

export type ValueGuard<T> = (value: unknown) => value is T;

export interface LocalStorageHookResult<T> {
  value: T;
  writeValue: (nextValue: T) => void;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    return window.localStorage;
  } catch {
    return null;
  }
}

function readValidatedValue<T>(key: string, initialValue: T, isValid: ValueGuard<T>): T {
  const storage = getStorage();
  if (!storage) {
    return initialValue;
  }

  try {
    const raw = storage.getItem(key);
    if (raw === null) {
      return initialValue;
    }

    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : initialValue;
  } catch {
    return initialValue;
  }
}

function writeToStorage<T>(key: string, nextValue: T): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  try {
    storage.setItem(key, JSON.stringify(nextValue));
  } catch {
    // Ignore quota or storage access errors to avoid crashing UI.
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  isValid: ValueGuard<T>,
): LocalStorageHookResult<T> {
  const [value] = useState<T>(() => readValidatedValue(key, initialValue, isValid));

  const writeValue = useCallback(
    (nextValue: T) => {
      writeToStorage(key, nextValue);
    },
    [key],
  );

  return { value, writeValue };
}
