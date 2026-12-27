import type { Product } from '../../types/product';

export const mockProducts: Product[] = [
  {
    id: 1,
    title: 'Backpack',
    price: 19.99,
    description: 'Everyday backpack',
    category: "men's clothing",
    image: 'backpack.png',
    rating: {
      rate: 4.5,
      count: 120,
    },
  },
  {
    id: 2,
    title: 'T-shirt',
    price: 25.5,
    description: 'Cotton T-shirt',
    category: "men's clothing",
    image: 't-shirt.png',
    rating: {
      rate: 4.2,
      count: 85,
    },
  },
];
