import { expect, test } from '@playwright/test';
import { mockProductsApi } from './helpers/mockProductsApi';

test('should toggle the theme and preserve it after page reload', async ({ page }) => {
  await mockProductsApi(page);
  await page.goto('/');

  const html = page.locator('html');

  await expect(html).toHaveAttribute('data-theme', 'light');

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();

  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.reload();

  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: 'Switch to light theme' }).click();

  await expect(html).toHaveAttribute('data-theme', 'light');
});
