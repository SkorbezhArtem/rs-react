import { expect, test } from '@playwright/test';
import { mockProducts } from '../src/test/fixtures/products';
import { mockProductsApi } from './helpers/mockProductsApi';

const product = mockProducts[0];

if (!product) {
  throw new Error('Test product is missing');
}

test.beforeEach(async ({ page }) => {
  await mockProductsApi(page);
});

test('should preserve the cart across navigation', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: `Add to cart: ${product.title}` }).click();

  await page.getByRole('link', { name: product.title }).click();

  await expect(page.getByRole('heading', { name: product.title, level: 1 })).toBeVisible();

  const cartButton = page.getByRole('button', { name: 'Cart, 1 item' });

  await expect(cartButton).toBeVisible();
  await cartButton.click();

  const dialog = page.getByRole('dialog', { name: 'Your Cart' });

  await expect(dialog.getByRole('heading', { name: product.title })).toBeVisible();

  await dialog.getByRole('button', { name: 'Close cart' }).click();

  await expect(dialog).toHaveCount(0);
  await expect(cartButton).toBeFocused();

  await page.getByRole('link', { name: /back to catalog/iu }).click();

  await expect(page.getByRole('heading', { name: 'Product Catalog' })).toBeVisible();

  await expect(cartButton).toBeVisible();
});

test('should display the not found page and allow returning to catalog', async ({ page }) => {
  await page.goto('/unknown-route');

  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

  await page.getByRole('link', { name: /back to catalog/iu }).click();

  await expect(page.getByRole('heading', { name: 'Product Catalog' })).toBeVisible();
});
