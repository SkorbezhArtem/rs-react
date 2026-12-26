import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryHistory } from '@tanstack/react-router';
import { App } from './App';
import { createAppRouter } from './router/router';
import { CART_STORAGE_KEY, useCartStore } from './stores/cartStore';
import { useProductsStore } from './stores/productsStore';
import { THEME_STORAGE_KEY } from './context/ThemeContext';
import { mockProducts } from './test/fixtures/products';

const product = mockProducts[0];

if (!product) {
  throw new Error('Test product is missing');
}

const renderAt = (path: string) => {
  const router = createAppRouter(
    createMemoryHistory({
      initialEntries: [path],
    }),
  );

  return render(<App router={router} />);
};

const expectCatalogRendered = async () => {
  expect(await screen.findByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();

  expect(await screen.findByRole('heading', { name: product.title, level: 2 })).toBeInTheDocument();
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  useProductsStore.setState(useProductsStore.getInitialState(), true);

  localStorage.removeItem(CART_STORAGE_KEY);
  localStorage.removeItem(THEME_STORAGE_KEY);

  delete document.documentElement.dataset.theme;
});

describe('App: routing', () => {
  it('should render the catalog and root layout', async () => {
    renderAt('/');

    await expectCatalogRendered();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mini-shop' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catalog' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('should render the product details page', async () => {
    renderAt(`/products/${product.id}`);

    expect(
      await screen.findByRole('heading', { name: product.title, level: 1 }),
    ).toBeInTheDocument();

    expect(screen.getByText(product.description)).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('should render the not found page and navigate back to the catalog', async () => {
    const user = userEvent.setup();

    renderAt('/unknown');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Back to catalog' }));

    await expectCatalogRendered();
  });
});

describe('App: state across navigation', () => {
  it('should preserve cart count and theme when navigating between pages', async () => {
    const user = userEvent.setup();

    useCartStore.getState().addItem(product);

    renderAt(`/products/${product.id}`);

    await screen.findByRole('heading', { name: product.title, level: 1 });

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Catalog' }));

    await expectCatalogRendered();

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });
});
