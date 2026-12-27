import type { Product } from './product';

export type CartProductInput = Pick<Product, 'id' | 'title' | 'price' | 'image'>;

export type CartItem = CartProductInput & {
  quantity: number;
};
