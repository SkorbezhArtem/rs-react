import { beforeEach, describe, expect, it } from 'vitest';
import {
  CART_STORAGE_KEY,
  useCartStore,
  selectCartItems,
  selectCartTotalCount,
  selectCartTotalPrice,
  selectCartItemQuantity,
} from './cartStore';
import type { CartProductInput } from '../types/cart';

const product: CartProductInput = {
  id: 1,
  title: 'Backpack',
  price: 19.99,
  image: 'backpack.png',
};

const secondProduct: CartProductInput = {
  id: 2,
  title: 'T-shirt',
  price: 25.5,
  image: 't-shirt.png',
};

beforeEach(() => {
  useCartStore.setState(useCartStore.getInitialState(), true);
  localStorage.removeItem(CART_STORAGE_KEY);
});

describe('cartStore: initialization and adding', () => {
  it('should have an empty cart initially', () => {
    const state = useCartStore.getState();

    expect(selectCartItems(state)).toEqual([]);
    expect(selectCartTotalCount(state)).toBe(0);
    expect(selectCartTotalPrice(state)).toBe(0);
    expect(selectCartItemQuantity(state, 1)).toBe(0);
  });

  it('should add a new product with quantity 1', () => {
    useCartStore.getState().addItem(product);

    const state = useCartStore.getState();

    expect(selectCartItems(state)).toEqual([
      {
        ...product,
        quantity: 1,
      },
    ]);

    expect(selectCartTotalCount(state)).toBe(1);
    expect(selectCartTotalPrice(state)).toBeCloseTo(19.99);
    expect(selectCartItemQuantity(state, product.id)).toBe(1);
  });

  it('should increase quantity when adding an existing product', () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(product);

    const state = useCartStore.getState();

    expect(selectCartItems(state)).toHaveLength(1);
    expect(selectCartItemQuantity(state, product.id)).toBe(2);
    expect(selectCartTotalCount(state)).toBe(2);
    expect(selectCartTotalPrice(state)).toBeCloseTo(39.98);
  });
});

describe('cartStore: removing and clearing', () => {
  it('should remove a product from the cart', () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(secondProduct);

    useCartStore.getState().removeItem(product.id);

    const state = useCartStore.getState();

    expect(selectCartItems(state)).toEqual([
      {
        ...secondProduct,
        quantity: 1,
      },
    ]);

    expect(selectCartItemQuantity(state, product.id)).toBe(0);
    expect(selectCartTotalCount(state)).toBe(1);
    expect(selectCartTotalPrice(state)).toBeCloseTo(25.5);
  });

  it('should clear all products from the cart', () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(secondProduct);

    useCartStore.getState().clearCart();

    const state = useCartStore.getState();

    expect(selectCartItems(state)).toEqual([]);
    expect(selectCartTotalCount(state)).toBe(0);
    expect(selectCartTotalPrice(state)).toBe(0);
  });
});

describe('cartStore: quantity management', () => {
  it('should update product quantity', () => {
    useCartStore.getState().addItem(product);

    useCartStore.getState().updateQuantity(product.id, 5);

    const state = useCartStore.getState();

    expect(selectCartItemQuantity(state, product.id)).toBe(5);
    expect(selectCartTotalCount(state)).toBe(5);
    expect(selectCartTotalPrice(state)).toBeCloseTo(99.95);
  });

  it('should increment product quantity', () => {
    useCartStore.getState().addItem(product);

    useCartStore.getState().incrementQuantity(product.id);

    const state = useCartStore.getState();

    expect(selectCartItemQuantity(state, product.id)).toBe(2);
    expect(selectCartTotalCount(state)).toBe(2);
    expect(selectCartTotalPrice(state)).toBeCloseTo(39.98);
  });

  it('should decrement product quantity', () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(product);

    useCartStore.getState().decrementQuantity(product.id);

    const state = useCartStore.getState();

    expect(selectCartItemQuantity(state, product.id)).toBe(1);
    expect(selectCartTotalCount(state)).toBe(1);
    expect(selectCartTotalPrice(state)).toBeCloseTo(19.99);
  });
});

describe('cartStore: quantity edge cases', () => {
  it('should not decrement quantity below 1', () => {
    useCartStore.getState().addItem(product);

    const previousState = useCartStore.getState();

    useCartStore.getState().decrementQuantity(product.id);

    const state = useCartStore.getState();

    expect(selectCartItemQuantity(state, product.id)).toBe(1);
    expect(state).toBe(previousState);
  });

  it.each([0, -1, 1.5, NaN, Infinity])('should ignore invalid quantity %s', (quantity) => {
    useCartStore.getState().addItem(product);

    const previousState = useCartStore.getState();

    useCartStore.getState().updateQuantity(product.id, quantity);

    const state = useCartStore.getState();

    expect(selectCartItemQuantity(state, product.id)).toBe(1);
    expect(state).toBe(previousState);
  });

  it('should preserve state when quantity is unchanged', () => {
    useCartStore.getState().addItem(product);

    const previousState = useCartStore.getState();

    useCartStore.getState().updateQuantity(product.id, 1);

    expect(useCartStore.getState()).toBe(previousState);
  });
});

describe('cartStore: no-op actions', () => {
  it.each(['removeItem', 'incrementQuantity', 'decrementQuantity'] as const)(
    'should ignore %s for a missing product',
    (action) => {
      useCartStore.getState().addItem(product);

      const previousState = useCartStore.getState();

      useCartStore.getState()[action](999);

      expect(useCartStore.getState()).toBe(previousState);
    },
  );

  it('should ignore quantity updates for a missing product', () => {
    useCartStore.getState().addItem(product);

    const previousState = useCartStore.getState();

    useCartStore.getState().updateQuantity(999, 3);

    expect(useCartStore.getState()).toBe(previousState);
  });

  it('should preserve state when clearing an empty cart', () => {
    const previousState = useCartStore.getState();

    useCartStore.getState().clearCart();

    expect(useCartStore.getState()).toBe(previousState);
  });
});

describe('cartStore: immutability', () => {
  it('should preserve references of unchanged cart items', () => {
    useCartStore.getState().addItem(product);
    useCartStore.getState().addItem(secondProduct);

    const previousItems = selectCartItems(useCartStore.getState());

    useCartStore.getState().updateQuantity(product.id, 3);

    const currentItems = selectCartItems(useCartStore.getState());

    expect(currentItems).not.toBe(previousItems);
    expect(currentItems[0]).not.toBe(previousItems[0]);
    expect(currentItems[1]).toBe(previousItems[1]);
    expect(previousItems[0]?.quantity).toBe(1);
    expect(currentItems[0]?.quantity).toBe(3);
  });
});
