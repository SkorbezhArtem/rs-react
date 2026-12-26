import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryHistory } from '@tanstack/react-router';
import { App } from './App';
import { createAppRouter } from './router/router';
import { CART_STORAGE_KEY, useCartStore } from './stores/cartStore';
import { THEME_STORAGE_KEY } from './context/ThemeContext';
import type { CartProductInput } from './types/cart';

const product: CartProductInput = {
  id: 1,
  title: 'Backpack',
  price: 19.99,
  image: 'backpack.png',
};

const renderAt = (path: string) => {
  const router = createAppRouter(
    createMemoryHistory({
      initialEntries: [path],
    }),
  );

  return render(<App router={router} />);
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  localStorage.removeItem(CART_STORAGE_KEY);
  localStorage.removeItem(THEME_STORAGE_KEY);
  delete document.documentElement.dataset.theme;
});

describe('App: routing', () => {
  it('should render the catalog and root layout', async () => {
    renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mini-shop' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catalog' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('should render the product details page', async () => {
    renderAt('/products/1');

    expect(await screen.findByRole('heading', { name: 'Product Details' })).toBeInTheDocument();

    expect(screen.getByText('Product ID: 1')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('should render the not found page and navigate back to the catalog', async () => {
    const user = userEvent.setup();

    renderAt('/unknown');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Back to catalog' }));

    expect(await screen.findByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();
  });
});

describe('App: state across navigation', () => {
  it('should preserve cart count and theme when navigating between pages', async () => {
    const user = userEvent.setup();

    useCartStore.getState().addItem(product);

    renderAt('/products/1');

    await screen.findByRole('heading', { name: 'Product Details' });

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Catalog' }));

    expect(await screen.findByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });
});
