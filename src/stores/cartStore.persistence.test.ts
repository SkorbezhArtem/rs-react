import { beforeEach, describe, expect, it } from 'vitest';
import {
  CART_STORAGE_KEY,
  useCartStore,
  selectCartItems,
  selectCartTotalCount,
  selectCartTotalPrice,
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

describe('cartStore: persistence', () => {
  it('should persist only cart items to localStorage', () => {
    useCartStore.getState().addItem(product);

    const storedValue = localStorage.getItem(CART_STORAGE_KEY);

    expect(storedValue).not.toBeNull();

    const persistedData: unknown = JSON.parse(storedValue ?? 'null');

    expect(persistedData).toHaveProperty('state', {
      items: [{ ...product, quantity: 1 }],
    });
  });

  it('should restore persisted cart items', async () => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: {
          items: [{ ...product, quantity: 3 }],
        },
        version: 0,
      }),
    );

    await useCartStore.persist.rehydrate();

    const state = useCartStore.getState();

    expect(selectCartItems(state)).toEqual([{ ...product, quantity: 3 }]);

    expect(selectCartTotalCount(state)).toBe(3);
    expect(selectCartTotalPrice(state)).toBeCloseTo(59.97);
  });

  it('should restore an empty cart when storage is empty', async () => {
    await useCartStore.persist.rehydrate();

    const state = useCartStore.getState();

    expect(selectCartItems(state)).toEqual([]);
    expect(selectCartTotalCount(state)).toBe(0);
    expect(selectCartTotalPrice(state)).toBe(0);
  });
});

describe('cartStore: corrupted storage', () => {
  it('should remove corrupted JSON from localStorage', async () => {
    localStorage.setItem(CART_STORAGE_KEY, '{broken');

    await useCartStore.persist.rehydrate();

    expect(selectCartItems(useCartStore.getState())).toEqual([]);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it.each([null, 'invalid', {}, { items: 'invalid' }])(
    'should ignore invalid persisted state %j',
    async (invalidState) => {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({
          state: invalidState,
          version: 0,
        }),
      );

      await useCartStore.persist.rehydrate();

      expect(selectCartItems(useCartStore.getState())).toEqual([]);
    },
  );
});

describe('cartStore: persisted item validation', () => {
  it('should restore only valid cart items', async () => {
    const validItem = { ...product, quantity: 2 };

    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: {
          items: [
            validItem,
            null,
            {},
            { ...secondProduct, quantity: 0 },
            { ...secondProduct, quantity: -3 },
            { ...secondProduct, quantity: 1.5 },
            { ...secondProduct, quantity: '2' },
            { ...secondProduct, quantity: 1, price: -10 },
            { ...secondProduct, quantity: 1, price: 'free' },
            { ...secondProduct, quantity: 1, title: 123 },
            { ...secondProduct, quantity: 1, image: null },
          ],
        },
        version: 0,
      }),
    );

    await useCartStore.persist.rehydrate();

    expect(selectCartItems(useCartStore.getState())).toEqual([validItem]);
  });
});

describe('cartStore: persisted item normalization', () => {
  it('should restore unique items without extra properties', async () => {
    const validItem = { ...product, quantity: 2 };

    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: {
          items: [
            { ...validItem, description: 'Extra property' },
            { ...product, quantity: 5 },
            { ...secondProduct, quantity: 1 },
          ],
        },
        version: 0,
      }),
    );

    await useCartStore.persist.rehydrate();

    expect(selectCartItems(useCartStore.getState())).toEqual([
      validItem,
      { ...secondProduct, quantity: 1 },
    ]);
  });
});
