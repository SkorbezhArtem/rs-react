import { create } from 'zustand';
import type { CartItem, CartProductInput } from '../types/cart';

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

export const useCartStore = create<CartStore>()((set, get) => ({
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
}));

export const selectCartItems = (state: CartStore): CartItem[] => state.items;

export const selectCartTotalCount = (state: CartStore): number =>
  state.items.reduce((total, item) => total + item.quantity, 0);

export const selectCartTotalPrice = (state: CartStore): number =>
  state.items.reduce((total, item) => total + item.price * item.quantity, 0);

export const selectCartItemQuantity = (state: CartStore, id: number): number =>
  state.items.find((item) => item.id === id)?.quantity ?? 0;
