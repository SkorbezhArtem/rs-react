import type { Product, ProductRating } from '../types/product';

export const PRODUCTS_API_URL = 'https://fakestoreapi.com/products';

const isProductRating = (value: unknown): value is ProductRating => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return (
    'rate' in value &&
    typeof value.rate === 'number' &&
    Number.isFinite(value.rate) &&
    value.rate >= 0 &&
    value.rate <= 5 &&
    'count' in value &&
    typeof value.count === 'number' &&
    Number.isInteger(value.count) &&
    value.count >= 0
  );
};

const isProduct = (value: unknown): value is Product => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return (
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isInteger(value.id) &&
    value.id > 0 &&
    'title' in value &&
    typeof value.title === 'string' &&
    'price' in value &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    'description' in value &&
    typeof value.description === 'string' &&
    'category' in value &&
    typeof value.category === 'string' &&
    'image' in value &&
    typeof value.image === 'string' &&
    'rating' in value &&
    isProductRating(value.rating)
  );
};

export const fetchProducts = async (signal?: AbortSignal): Promise<Product[]> => {
  const response = await fetch(PRODUCTS_API_URL, { signal });

  if (!response.ok) {
    throw new Error(`Failed to fetch products: ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data) || !data.every((item) => isProduct(item))) {
    throw new Error('Invalid products response');
  }

  return data;
};

export const fetchProductById = async (
  id: number,
  signal?: AbortSignal,
): Promise<Product | null> => {
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  const response = await fetch(`${PRODUCTS_API_URL}/${id}`, { signal });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch product: ${response.status}`);
  }

  const text = await response.text();

  if (text.trim() === '') {
    return null;
  }

  const data: unknown = JSON.parse(text);

  if (data === null || data === '') {
    return null;
  }

  if (!isProduct(data)) {
    throw new Error('Invalid product response');
  }

  return data;
};
