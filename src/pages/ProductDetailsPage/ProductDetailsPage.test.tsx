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

const renderProductPage = (id: string) => {
  const router = createAppRouter(
    createMemoryHistory({
      initialEntries: [`/products/${id}`],
    }),
  );

  return render(<App router={router} />);
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  useProductsStore.setState(useProductsStore.getInitialState(), true);

  localStorage.removeItem(CART_STORAGE_KEY);
});

describe('ProductDetailsPage: successful loading', () => {
  it('should render product details and allow adding it to the cart', async () => {
    const user = userEvent.setup();

    renderProductPage(String(product.id));

    expect(
      await screen.findByRole('heading', {
        name: product.title,
        level: 1,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText(product.description)).toBeInTheDocument();

    expect(screen.getByText(formatPrice(product.price))).toBeInTheDocument();

    expect(
      screen.getByText(`${product.rating.rate}/5 (${product.rating.count})`, { exact: false }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: `Add to cart: ${product.title}`,
      }),
    );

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

describe('ProductDetailsPage: product not found', () => {
  it.each(['abc', '999'])('should show product not found for ID %s', async (id) => {
    renderProductPage(id);

    expect(
      await screen.findByRole('heading', {
        name: 'Product not found',
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /back to catalog/iu })).toBeInTheDocument();
  });
});

describe('ProductDetailsPage: request errors', () => {
  it('should recover after a failed product request', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${PRODUCTS_API_URL}/${product.id}`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderProductPage(String(product.id));

    expect(await screen.findByRole('alert')).toBeInTheDocument();

    server.resetHandlers();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', {
        name: product.title,
        level: 1,
      }),
    ).toBeInTheDocument();
  });
});
