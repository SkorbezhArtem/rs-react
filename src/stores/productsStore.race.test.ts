import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw/http';
import { PRODUCTS_API_URL } from '../api/productsApi';
import { mockProducts } from '../test/fixtures/products';
import { server } from '../test/msw/server';
import {
  useProductsStore,
  selectSelectedProduct,
  selectProductStatus,
  selectProductError,
} from './productsStore';

const createRequestGate = () => {
  let resolveGate: (() => void) | undefined;

  const promise = new Promise<void>((resolve) => {
    resolveGate = resolve;
  });

  return {
    promise,
    release: () => resolveGate?.(),
  };
};

beforeEach(() => {
  useProductsStore.setState(useProductsStore.getInitialState(), true);
});

describe('productsStore: race conditions', () => {
  it.each(['success', 'error'] as const)(
    'should ignore an outdated request returning %s',
    async (result) => {
      const gate = createRequestGate();

      server.use(
        http.get(`${PRODUCTS_API_URL}/1`, async () => {
          await gate.promise;

          return result === 'success'
            ? HttpResponse.json(mockProducts[0])
            : new HttpResponse(null, { status: 500 });
        }),
      );

      const firstRequest = useProductsStore.getState().loadProductById(1);

      await useProductsStore.getState().loadProductById(2);

      gate.release();
      await firstRequest;

      const state = useProductsStore.getState();

      expect(selectSelectedProduct(state)).toEqual(mockProducts[1]);
      expect(selectProductStatus(state)).toBe('success');
      expect(selectProductError(state)).toBeNull();
    },
  );
});

describe('productsStore: cached product race conditions', () => {
  it('should preserve a cached product when an outdated request completes', async () => {
    const gate = createRequestGate();

    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return HttpResponse.json(mockProducts.slice(1));
      }),
      http.get(`${PRODUCTS_API_URL}/1`, async () => {
        await gate.promise;

        return HttpResponse.json(mockProducts[0]);
      }),
    );

    await useProductsStore.getState().loadProducts();

    const firstRequest = useProductsStore.getState().loadProductById(1);

    await useProductsStore.getState().loadProductById(2);

    gate.release();
    await firstRequest;

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toEqual(mockProducts[1]);
    expect(selectProductStatus(state)).toBe('success');
    expect(selectProductError(state)).toBeNull();
  });
});
