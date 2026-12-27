import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryHistory } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw/http';
import { App } from '../../App';
import { createAppRouter } from '../../router/router';
import { PRODUCTS_API_URL } from '../../api/productsApi';
import { CART_STORAGE_KEY, useCartStore } from '../../stores/cartStore';
import { useProductsStore } from '../../stores/productsStore';
import { mockProducts } from '../../test/fixtures/products';
import { server } from '../../test/msw/server';
import { formatPrice } from '../../utils/formatPrice';

const product = mockProducts[0];

if (!product) {
  throw new Error('Test product is missing');
}

const renderCatalog = () => {
  const router = createAppRouter(createMemoryHistory({ initialEntries: ['/'] }));

  return render(<App router={router} />);
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  useProductsStore.setState(useProductsStore.getInitialState(), true);

  localStorage.removeItem(CART_STORAGE_KEY);
});

describe('CatalogPage: successful loading', () => {
  it('should render products with prices and details links', async () => {
    renderCatalog();

    expect(
      await screen.findByRole('heading', {
        name: product.title,
        level: 2,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText(formatPrice(product.price))).toBeInTheDocument();

    expect(screen.getByText(`${mockProducts.length} products`)).toBeInTheDocument();

    expect(
      screen.getByRole('link', {
        name: (name) => name.includes(product.title),
      }),
    ).toHaveAttribute('href', expect.stringContaining(`/products/${product.id}`));
  });

  it('should add a product to the cart', async () => {
    const user = userEvent.setup();

    renderCatalog();

    const addButton = await screen.findByRole('button', {
      name: `Add to cart: ${product.title}`,
    });

    await user.click(addButton);

    expect(useCartStore.getState().items).toEqual([
      {
        id: product.id,
        title: product.title,
        price: product.price,
        image: product.image,
        quantity: 1,
      },
    ]);
  });
});

describe('CatalogPage: loading and empty states', () => {
  it('should show loading and then an empty catalog', async () => {
    let releaseResponse: (() => void) | undefined;

    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });

    server.use(
      http.get(PRODUCTS_API_URL, async () => {
        await responseGate;

        return HttpResponse.json([]);
      }),
    );

    try {
      renderCatalog();

      expect(await screen.findByText('Loading products...')).toBeInTheDocument();
    } finally {
      releaseResponse?.();
    }

    expect(await screen.findByText('No products found.')).toBeInTheDocument();
  });
});

describe('CatalogPage: request errors', () => {
  it('should recover after a failed catalog request', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(PRODUCTS_API_URL, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderCatalog();

    expect(await screen.findByRole('alert')).toBeInTheDocument();

    server.resetHandlers();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', {
        name: product.title,
        level: 2,
      }),
    ).toBeInTheDocument();
  });
});
