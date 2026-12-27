import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CART_STORAGE_KEY, useCartStore } from '../../stores/cartStore';
import type { CartProductInput } from '../../types/cart';
import { CartButton } from './CartButton';

const product: CartProductInput = {
  id: 1,
  title: 'Backpack',
  price: 19.99,
  image: 'backpack.png',
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  localStorage.removeItem(CART_STORAGE_KEY);
});

describe('CartButton', () => {
  it('should display zero items when the cart is empty', () => {
    render(<CartButton isOpen={false} onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Cart, 0 items' });

    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('should update the cart count when the store changes', () => {
    useCartStore.getState().addItem(product);

    render(<CartButton isOpen={false} onClick={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument();

    act(() => {
      useCartStore.getState().addItem(product);
    });

    expect(screen.getByRole('button', { name: 'Cart, 2 items' })).toBeInTheDocument();
  });

  it('should handle clicks and reflect the open state', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(<CartButton isOpen={false} onClick={onClick} />);

    await user.click(screen.getByRole('button', { name: 'Cart, 0 items' }));

    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<CartButton isOpen onClick={onClick} />);

    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});
