import { http, HttpResponse } from 'msw/http';
import { server } from '../test/msw/server';
import { describe, expect, it } from 'vitest';
import { PRODUCTS_API_URL, fetchProducts, fetchProductById } from './productsApi';
import { mockProducts } from '../test/fixtures/products';

describe('productsApi: successful requests', () => {
  it('should fetch all products', async () => {
    const products = await fetchProducts();

    expect(products).toEqual(mockProducts);
  });

  it('should fetch a product by id', async () => {
    const product = await fetchProductById(1);

    expect(product).toEqual(mockProducts[0]);
  });

  it('should return null when product is not found', async () => {
    const product = await fetchProductById(999);

    expect(product).toBeNull();
  });

  it('should return an empty array when products are unavailable', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return HttpResponse.json([]);
      }),
    );

    const products = await fetchProducts();

    expect(products).toEqual([]);
  });
});

describe('productsApi: missing products', () => {
  it.each(['', '   ', 'null', '""'])(
    'should return null for empty product response %j',
    async (body) => {
      server.use(
        http.get(`${PRODUCTS_API_URL}/1`, () => {
          return new HttpResponse(body, { status: 200 });
        }),
      );

      const product = await fetchProductById(1);

      expect(product).toBeNull();
    },
  );

  it.each([0, -1, 1.5, NaN, Infinity])('should ignore invalid product id %s', async (id) => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/:id`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    const product = await fetchProductById(id);

    expect(product).toBeNull();
  });
});

describe('productsApi: catalog request errors', () => {
  it('should throw an error when products request fails', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await expect(fetchProducts()).rejects.toThrow('Failed to fetch products: 500');
  });

  it('should handle a network error when fetching products', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return HttpResponse.error();
      }),
    );

    await expect(fetchProducts()).rejects.toThrow();
  });

  it('should reject malformed products JSON', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return new HttpResponse('{broken', { status: 200 });
      }),
    );

    await expect(fetchProducts()).rejects.toThrow();
  });
});

describe('productsApi: product request errors', () => {
  it('should throw an error when product request fails', async () => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    await expect(fetchProductById(1)).rejects.toThrow('Failed to fetch product: 500');
  });

  it('should handle a network error when fetching a product', async () => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return HttpResponse.error();
      }),
    );

    await expect(fetchProductById(1)).rejects.toThrow();
  });

  it('should reject malformed product JSON', async () => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return new HttpResponse('{broken', { status: 200 });
      }),
    );

    await expect(fetchProductById(1)).rejects.toThrow();
  });
});

describe('productsApi: catalog validation', () => {
  it('should reject a response that is not an array', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return HttpResponse.json({ products: [] });
      }),
    );

    await expect(fetchProducts()).rejects.toThrow('Invalid products response');
  });

  it('should reject an array containing an invalid product', async () => {
    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return HttpResponse.json([...mockProducts, { id: 3, title: 'Invalid product' }]);
      }),
    );

    await expect(fetchProducts()).rejects.toThrow('Invalid products response');
  });
});

describe('productsApi: product validation', () => {
  const validProduct = mockProducts[0];

  it.each([
    { name: 'primitive value', body: 42 },
    { name: 'missing fields', body: {} },
    { name: 'zero id', body: { ...validProduct, id: 0 } },
    { name: 'fractional id', body: { ...validProduct, id: 1.5 } },
    { name: 'invalid title', body: { ...validProduct, title: 123 } },
    { name: 'negative price', body: { ...validProduct, price: -10 } },
    { name: 'invalid price', body: { ...validProduct, price: 'free' } },
    { name: 'invalid description', body: { ...validProduct, description: null } },
    { name: 'invalid category', body: { ...validProduct, category: null } },
    { name: 'invalid image', body: { ...validProduct, image: null } },
  ])('should reject product with $name', async ({ body }) => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return HttpResponse.json(body);
      }),
    );

    await expect(fetchProductById(1)).rejects.toThrow('Invalid product response');
  });
});

describe('productsApi: rating validation', () => {
  const validProduct = mockProducts[0];

  it.each([
    null,
    {},
    { rate: 10, count: 100 },
    { rate: -1, count: 100 },
    { rate: 'good', count: 100 },
    { rate: 4.5, count: -1 },
    { rate: 4.5, count: 1.5 },
    { rate: 4.5, count: '100' },
  ])('should reject invalid product rating %j', async (rating) => {
    server.use(
      http.get(`${PRODUCTS_API_URL}/1`, () => {
        return HttpResponse.json({
          ...validProduct,
          rating,
        });
      }),
    );

    await expect(fetchProductById(1)).rejects.toThrow('Invalid product response');
  });
});
