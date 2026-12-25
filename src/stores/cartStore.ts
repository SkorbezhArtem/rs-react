import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, CartProductInput } from '../types/cart';

export const CART_STORAGE_KEY = 'mini-shop-cart';

type CartState = {
  items: CartItem[];
};

type CartActions = {
  addItem: (product: CartProductInput) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  incrementQuantity: (id: number) => void;
  decrementQuantity: (id: number) => void;
  clearCart: () => void;
};

export type CartStore = CartState & CartActions;

const initialCartState: CartState = {
  items: [],
};

const addCartItem = (items: CartItem[], product: CartProductInput): CartItem[] => {
  const exists = items.some((item) => item.id === product.id);

  if (exists) {
    return items.map((item) =>
      item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }

  return [
    ...items,
    {
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      quantity: 1,
    },
  ];
};

const updateCartItemQuantity = (items: CartItem[], id: number, quantity: number): CartItem[] => {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return items;
  }

  const existingItem = items.find((item) => item.id === id);

  if (!existingItem || existingItem.quantity === quantity) {
    return items;
  }

  return items.map((item) => (item.id === id ? { ...item, quantity } : item));
};

const isCartItem = (value: unknown): value is CartItem => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return (
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isFinite(value.id) &&
    'title' in value &&
    typeof value.title === 'string' &&
    'price' in value &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    'image' in value &&
    typeof value.image === 'string' &&
    'quantity' in value &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1
  );
};

const getPersistedCartItems = (value: unknown): CartItem[] => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('items' in value) ||
    !Array.isArray(value.items)
  ) {
    return [];
  }

  const items: CartItem[] = [];
  const seenIds = new Set<number>();

  for (const item of value.items) {
    if (!isCartItem(item) || seenIds.has(item.id)) {
      continue;
    }

    seenIds.add(item.id);

    items.push({
      id: item.id,
      title: item.title,
      price: item.price,
      image: item.image,
      quantity: item.quantity,
    });
  }

  return items;
};

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      ...initialCartState,

      addItem: (product) =>
        set((state) => ({
          items: addCartItem(state.items, product),
        })),

      removeItem: (id) =>
        set((state) => {
          const exists = state.items.some((item) => item.id === id);
          if (!exists) return state;

          return {
            items: state.items.filter((item) => item.id !== id),
          };
        }),

      updateQuantity: (id, quantity) =>
        set((state) => {
          const items = updateCartItemQuantity(state.items, id, quantity);

          return items === state.items ? state : { items };
        }),

      incrementQuantity: (id) => {
        const existingItem = get().items.find((item) => item.id === id);

        if (!existingItem) return;

        get().updateQuantity(id, existingItem.quantity + 1);
      },

      decrementQuantity: (id) => {
        const existingItem = get().items.find((item) => item.id === id);

        if (!existingItem) return;

        get().updateQuantity(id, existingItem.quantity - 1);
      },

      clearCart: () =>
        set((state) => {
          if (state.items.length === 0) return state;

          return { items: [] };
        }),
    }),
    {
      name: CART_STORAGE_KEY,
      partialize: (state) => ({ items: state.items }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        items: getPersistedCartItems(persistedState),
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (!(error instanceof SyntaxError)) return;

        try {
          localStorage.removeItem(CART_STORAGE_KEY);
        } catch {
          // Storage may be unavailable.
        }
      },
    },
  ),
);

export const selectCartItems = (state: CartStore): CartItem[] => state.items;

export const selectCartTotalCount = (state: CartStore): number =>
  state.items.reduce((total, item) => total + item.quantity, 0);

export const selectCartTotalPrice = (state: CartStore): number =>
  state.items.reduce((total, item) => total + item.price * item.quantity, 0);

export const selectCartItemQuantity = (state: CartStore, id: number): number =>
  state.items.find((item) => item.id === id)?.quantity ?? 0;
