import { expect, test } from '@playwright/test';
import { mockProducts } from '../src/test/fixtures/products';
import { mockProductsApi } from './helpers/mockProductsApi';
import { formatPrice } from '../src/utils/formatPrice';

const [product, secondProduct] = mockProducts;

if (!product || !secondProduct) {
  throw new Error('Test products are missing');
}

test.beforeEach(async ({ page }) => {
  await mockProductsApi(page);
  await page.goto('/');
});

test('should preserve the cart after page reload', async ({ page }) => {
  await page.getByRole('button', { name: `Add to cart: ${product.title}` }).click();

  const cartButton = page.getByRole('button', {
    name: 'Cart, 1 item',
  });

  await expect(cartButton).toBeVisible();

  await page.reload();

  await expect(cartButton).toBeVisible();

  await cartButton.click();

  const dialog = page.getByRole('dialog', { name: 'Your Cart' });

  await expect(dialog).toBeVisible();

  await expect(dialog.getByRole('heading', { name: product.title })).toBeVisible();
});

test('should manage cart items and update prices', async ({ page }) => {
  await page.getByRole('button', { name: `Add to cart: ${product.title}` }).click();

  await page.getByRole('button', { name: `Add to cart: ${secondProduct.title}` }).click();

  await page.getByRole('button', { name: 'Cart, 2 items' }).click();

  const dialog = page.getByRole('dialog', { name: 'Your Cart' });

  const decreaseButton = dialog.getByRole('button', {
    name: `Decrease quantity of ${product.title}`,
  });

  await expect(decreaseButton).toBeDisabled();

  await dialog.getByRole('button', { name: `Increase quantity of ${product.title}` }).click();

  await expect(dialog.getByText('3 items', { exact: true })).toBeVisible();
  await expect(decreaseButton).toBeEnabled();

  await expect(dialog.getByText(formatPrice(product.price * 2))).toBeVisible();
  await expect(
    dialog.getByText(formatPrice(product.price * 2 + secondProduct.price)),
  ).toBeVisible();

  await decreaseButton.click();

  await expect(decreaseButton).toBeDisabled();
  await expect(dialog.getByText(formatPrice(product.price + secondProduct.price))).toBeVisible();

  await dialog.getByRole('button', { name: `Remove ${product.title}` }).click();

  await expect(dialog.getByText(product.title)).toHaveCount(0);
  await expect(dialog.getByText(secondProduct.title)).toBeVisible();

  await dialog.getByRole('button', { name: 'Clear cart' }).click();

  await expect(dialog.getByText('Your cart is empty')).toBeVisible();
});
