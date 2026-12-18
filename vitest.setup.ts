// Adds custom jest-dom matchers (toBeInTheDocument, toHaveTextContent, ...) to Vitest's expect.
import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { server } from './src/test/server';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });

  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'scrollTo', {
      value: () => {},
      configurable: true,
      writable: true,
    });
  }
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
