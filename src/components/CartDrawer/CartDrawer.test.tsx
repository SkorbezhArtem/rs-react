import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryHistory } from '@tanstack/react-router';
import { App } from '../../App';
import { createAppRouter } from '../../router/router';
import { CART_STORAGE_KEY, useCartStore } from '../../stores/cartStore';
import { useProductsStore } from '../../stores/productsStore';
import { mockProducts } from '../../test/fixtures/products';
import { formatPrice } from '../../utils/formatPrice';

const [product, secondProduct] = mockProducts;

if (!product || !secondProduct) {
  throw new Error('Test products are missing');
}

const openCart = async () => {
  const user = userEvent.setup();

  const router = createAppRouter(createMemoryHistory({ initialEntries: ['/'] }));

  render(<App router={router} />);

  await screen.findByRole('heading', {
    name: product.title,
    level: 2,
  });

  const cartButton = screen.getByRole('button', {
    name: /^Cart,/u,
  });

  await user.click(cartButton);

  const dialog = await screen.findByRole('dialog', {
    name: 'Your Cart',
  });

  return { user, dialog, cartButton };
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  useProductsStore.setState(useProductsStore.getInitialState(), true);

  localStorage.removeItem(CART_STORAGE_KEY);
});

describe('CartDrawer: rendering', () => {
  it('should display an empty cart', async () => {
    const { dialog } = await openCart();

    expect(dialog).toHaveAttribute('aria-modal', 'true');

    expect(within(dialog).getByText('Your cart is empty')).toBeInTheDocument();

    expect(
      within(dialog).getByRole('button', {
        name: 'Continue shopping',
      }),
    ).toBeInTheDocument();
  });

  it('should display cart items and the total price', async () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(secondProduct);

    const { dialog } = await openCart();

    expect(within(dialog).getByText(product.title)).toBeInTheDocument();
    expect(within(dialog).getByText(secondProduct.title)).toBeInTheDocument();
    expect(within(dialog).getByText('2 items')).toBeInTheDocument();

    expect(
      within(dialog).getByText(formatPrice(product.price + secondProduct.price)),
    ).toBeInTheDocument();
  });
});

describe('CartDrawer: quantity controls', () => {
  it('should update quantity and prices', async () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(secondProduct);

    const { user, dialog } = await openCart();
    const cart = within(dialog);

    const decreaseButton = cart.getByRole('button', {
      name: `Decrease quantity of ${product.title}`,
    });

    const increaseButton = cart.getByRole('button', {
      name: `Increase quantity of ${product.title}`,
    });

    expect(decreaseButton).toBeDisabled();

    await user.click(increaseButton);

    expect(decreaseButton).toBeEnabled();
    expect(cart.getByText('3 items')).toBeInTheDocument();
    expect(cart.getByText(formatPrice(product.price * 2))).toBeInTheDocument();

    expect(
      cart.getByText(formatPrice(product.price * 2 + secondProduct.price)),
    ).toBeInTheDocument();

    await user.click(decreaseButton);

    expect(decreaseButton).toBeDisabled();
    expect(cart.getByText('2 items')).toBeInTheDocument();

    expect(cart.getByText(formatPrice(product.price + secondProduct.price))).toBeInTheDocument();
  });
});

describe('CartDrawer: removing items', () => {
  it('should remove a product and clear the remaining cart', async () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(secondProduct);

    const { user, dialog } = await openCart();
    const cart = within(dialog);

    await user.click(
      cart.getByRole('button', {
        name: `Remove ${product.title}`,
      }),
    );

    expect(cart.queryByText(product.title)).not.toBeInTheDocument();
    expect(cart.getByText(secondProduct.title)).toBeInTheDocument();
    expect(cart.getByText('1 item')).toBeInTheDocument();

    await user.click(
      cart.getByRole('button', {
        name: 'Clear cart',
      }),
    );

    expect(cart.getByText('Your cart is empty')).toBeInTheDocument();
    expect(cart.getByText('0 items')).toBeInTheDocument();
    expect(cart.queryByText(secondProduct.title)).not.toBeInTheDocument();
  });
});

describe('CartDrawer: closing and focus restoration', () => {
  it.each(['Close cart', 'Escape', 'Close cart overlay', 'Continue shopping'])(
    'should close the cart using %s and restore focus',
    async (method) => {
      const { user, cartButton } = await openCart();

      if (method === 'Escape') {
        await user.keyboard('{Escape}');
      } else {
        await user.click(screen.getByRole('button', { name: method }));
      }

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: 'Your Cart' })).not.toBeInTheDocument();
      });

      await waitFor(() => {
        expect(cartButton).toHaveFocus();
      });
    },
  );
});

describe('CartDrawer: keyboard navigation', () => {
  it('should trap keyboard focus inside the cart', async () => {
    useCartStore.getState().addItem(product);

    const { user, dialog } = await openCart();
    const cart = within(dialog);

    const closeButton = cart.getByRole('button', {
      name: 'Close cart',
    });

    const clearButton = cart.getByRole('button', {
      name: 'Clear cart',
    });

    expect(closeButton).toHaveFocus();

    await user.tab({ shift: true });

    expect(clearButton).toHaveFocus();

    await user.tab();

    expect(closeButton).toHaveFocus();
  });
});
