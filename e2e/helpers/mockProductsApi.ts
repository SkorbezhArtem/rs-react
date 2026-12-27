import type { Page } from '@playwright/test';
import { PRODUCTS_API_URL } from '../../src/api/productsApi';
import { mockProducts } from '../../src/test/fixtures/products';

const TEST_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const products = mockProducts.map((product) => ({
  ...product,
  image: TEST_IMAGE,
}));

export const mockProductsApi = async (page: Page) => {
  const headers = {
    'access-control-allow-origin': '*',
  };

  await page.route(PRODUCTS_API_URL, (route) =>
    route.fulfill({
      status: 200,
      headers,
      json: products,
    }),
  );

  await page.route(`${PRODUCTS_API_URL}/*`, (route) => {
    const url = new URL(route.request().url());
    const id = Number(url.pathname.split('/').at(-1));
    const product = products.find((item) => item.id === id);

    return route.fulfill({
      status: product ? 200 : 404,
      headers,
      json: product ?? null,
    });
  });
};
