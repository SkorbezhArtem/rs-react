import { create } from 'zustand';
import type { StoreApi } from 'zustand';
import { fetchProducts, fetchProductById } from '../api/productsApi';
import type { Product } from '../types/product';

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error';

type ProductsState = {
  items: Product[];
  status: RequestStatus;
  error: string | null;

  requestedProductId: number | null;
  selectedProduct: Product | null;
  productStatus: RequestStatus;
  productError: string | null;
};

type ProductsActions = {
  loadProducts: () => Promise<void>;
  loadProductById: (id: number) => Promise<void>;
};

export type ProductsStore = ProductsState & ProductsActions;

type ProductsSet = StoreApi<ProductsStore>['setState'];
type ProductsGet = StoreApi<ProductsStore>['getState'];

const initialProductsState: ProductsState = {
  items: [],
  status: 'idle',
  error: null,

  requestedProductId: null,
  selectedProduct: null,
  productStatus: 'idle',
  productError: null,
};

let latestProductRequestId = 0;

const loadCatalog = async (set: ProductsSet, get: ProductsGet): Promise<void> => {
  if (get().status === 'loading') return;

  set({ status: 'loading', error: null });

  try {
    const products = await fetchProducts();

    set({
      items: products,
      status: 'success',
    });
  } catch (error: unknown) {
    set({
      status: 'error',
      error: error instanceof Error ? error.message : 'Failed to load products',
    });
  }
};

export const useProductsStore = create<ProductsStore>()((set, get) => ({
  ...initialProductsState,

  loadProducts: () => loadCatalog(set, get),

  loadProductById: async (id) => {
    latestProductRequestId += 1;
    const requestId = latestProductRequestId;

    const cachedProduct = get().items.find((item) => item.id === id);

    if (cachedProduct) {
      set({
        requestedProductId: id,
        selectedProduct: cachedProduct,
        productStatus: 'success',
        productError: null,
      });

      return;
    }

    set({
      requestedProductId: id,
      selectedProduct: null,
      productStatus: 'loading',
      productError: null,
    });

    try {
      const product = await fetchProductById(id);

      if (requestId !== latestProductRequestId) return;

      set({
        selectedProduct: product,
        productStatus: 'success',
      });
    } catch (error: unknown) {
      if (requestId !== latestProductRequestId) return;

      set({
        productStatus: 'error',
        productError: error instanceof Error ? error.message : 'Failed to load product',
      });
    }
  },
}));

export const selectProducts = (state: ProductsStore): Product[] => state.items;

export const selectProductsStatus = (state: ProductsStore): RequestStatus => state.status;

export const selectProductsError = (state: ProductsStore): string | null => state.error;

export const selectRequestedProductId = (state: ProductsStore): number | null =>
  state.requestedProductId;

export const selectSelectedProduct = (state: ProductsStore): Product | null =>
  state.selectedProduct;

export const selectProductStatus = (state: ProductsStore): RequestStatus => state.productStatus;

export const selectProductError = (state: ProductsStore): string | null => state.productError;
