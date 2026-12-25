import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw/http';
import { PRODUCTS_API_URL } from '../api/productsApi';
import { mockProducts } from '../test/fixtures/products';
import { server } from '../test/msw/server';
import {
  useProductsStore,
  selectProducts,
  selectProductsStatus,
  selectProductsError,
  selectSelectedProduct,
  selectProductStatus,
  selectProductError,
} from './productsStore';

beforeEach(() => {
  useProductsStore.setState(useProductsStore.getInitialState(), true);
});

describe('productsStore: initialization', () => {
  it('should have the correct initial state', () => {
    const state = useProductsStore.getState();

    expect(selectProducts(state)).toEqual([]);
    expect(selectProductsStatus(state)).toBe('idle');
    expect(selectProductsError(state)).toBeNull();

    expect(selectSelectedProduct(state)).toBeNull();
    expect(selectProductStatus(state)).toBe('idle');
    expect(selectProductError(state)).toBeNull();
  });
});

describe('productsStore: catalog loading', () => {
  it('should load products and update request status', async () => {
    const request = useProductsStore.getState().loadProducts();

    expect(selectProductsStatus(useProductsStore.getState())).toBe('loading');

    await request;

    const state = useProductsStore.getState();

    expect(selectProducts(state)).toEqual(mockProducts);
    expect(selectProductsStatus(state)).toBe('success');
    expect(selectProductsError(state)).toBeNull();
  });

  it('should handle an empty product catalog', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return HttpResponse.json([]);
      }),
    );

    await useProductsStore.getState().loadProducts();

    const state = useProductsStore.getState();

    expect(selectProducts(state)).toEqual([]);
    expect(selectProductsStatus(state)).toBe('success');
    expect(selectProductsError(state)).toBeNull();
  });
});

describe('productsStore: catalog errors', () => {
  it('should handle a catalog request error', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProducts();

    const state = useProductsStore.getState();

    expect(selectProducts(state)).toEqual([]);
    expect(selectProductsStatus(state)).toBe('error');
    expect(selectProductsError(state)).toBe('Failed to fetch products: 500');
  });

  it('should recover after a failed catalog request', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProducts();

    expect(selectProductsStatus(useProductsStore.getState())).toBe('error');

    server.resetHandlers();

    const request = useProductsStore.getState().loadProducts();

    expect(selectProductsStatus(useProductsStore.getState())).toBe('loading');
    expect(selectProductsError(useProductsStore.getState())).toBeNull();

    await request;

    const state = useProductsStore.getState();

    expect(selectProducts(state)).toEqual(mockProducts);
    expect(selectProductsStatus(state)).toBe('success');
    expect(selectProductsError(state)).toBeNull();
  });
});

describe('productsStore: concurrent catalog requests', () => {
  it('should prevent duplicate concurrent catalog requests', async () => {
    let requestCount = 0;

    server.use(
      http.get(PRODUCTS_API_URL, () => {
        requestCount += 1;

        return HttpResponse.json(mockProducts);
      }),
    );

    const firstRequest = useProductsStore.getState().loadProducts();
    const secondRequest = useProductsStore.getState().loadProducts();

    await Promise.all([firstRequest, secondRequest]);

    expect(requestCount).toBe(1);
    expect(selectProductsStatus(useProductsStore.getState())).toBe('success');
    expect(selectProducts(useProductsStore.getState())).toEqual(mockProducts);
  });
});

describe('productsStore: product details loading', () => {
  it('should load a product by id', async () => {
    const request = useProductsStore.getState().loadProductById(1);

    expect(selectProductStatus(useProductsStore.getState())).toBe('loading');
    expect(selectSelectedProduct(useProductsStore.getState())).toBeNull();

    await request;

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toEqual(mockProducts[0]);
    expect(selectProductStatus(state)).toBe('success');
    expect(selectProductError(state)).toBeNull();
  });

  it('should handle a missing product', async () => {
    await useProductsStore.getState().loadProductById(999);

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toBeNull();
    expect(selectProductStatus(state)).toBe('success');
    expect(selectProductError(state)).toBeNull();
  });
});

describe('productsStore: product details errors', () => {
  it('should handle a product request error', async () => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProductById(1);

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toBeNull();
    expect(selectProductStatus(state)).toBe('error');
    expect(selectProductError(state)).toBe('Failed to fetch product: 500');
  });

  it('should recover after a failed product request', async () => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProductById(1);

    expect(selectProductStatus(useProductsStore.getState())).toBe('error');

    server.resetHandlers();

    const request = useProductsStore.getState().loadProductById(1);

    expect(selectProductStatus(useProductsStore.getState())).toBe('loading');
    expect(selectProductError(useProductsStore.getState())).toBeNull();

    await request;

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toEqual(mockProducts[0]);
    expect(selectProductStatus(state)).toBe('success');
    expect(selectProductError(state)).toBeNull();
  });
});

describe('productsStore: product caching', () => {
  it('should use a cached product without an additional request', async () => {
    await useProductsStore.getState().loadProducts();

    let requestCount = 0;

    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        requestCount += 1;

        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProductById(1);

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toEqual(mockProducts[0]);
    expect(selectProductStatus(state)).toBe('success');
    expect(selectProductError(state)).toBeNull();
    expect(requestCount).toBe(0);
  });
});

describe('productsStore: independent request states', () => {
  it('should preserve catalog state when product request fails', async () => {
    await useProductsStore.getState().loadProducts();

    server.use(
      http.get(`${PRODUCTS_API_URL}/999`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProductById(999);

    const state = useProductsStore.getState();

    expect(selectProducts(state)).toEqual(mockProducts);
    expect(selectProductsStatus(state)).toBe('success');
    expect(selectProductsError(state)).toBeNull();

    expect(selectProductStatus(state)).toBe('error');
  });

  it('should preserve selected product when catalog request fails', async () => {
    await useProductsStore.getState().loadProductById(1);

    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await useProductsStore.getState().loadProducts();

    const state = useProductsStore.getState();

    expect(selectSelectedProduct(state)).toEqual(mockProducts[0]);
    expect(selectProductStatus(state)).toBe('success');
    expect(selectProductError(state)).toBeNull();

    expect(selectProductsStatus(state)).toBe('error');
  });
});
