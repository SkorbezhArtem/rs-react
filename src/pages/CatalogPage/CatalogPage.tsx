import { useEffect } from 'react';
import { ProductGrid } from '../../components/ProductGrid/ProductGrid';
import {
  selectProducts,
  selectProductsStatus,
  selectProductsError,
  useProductsStore,
} from '../../stores/productsStore';
import styles from './CatalogPage.module.css';

export const CatalogPage = () => {
  const products = useProductsStore(selectProducts);
  const status = useProductsStore(selectProductsStatus);
  const error = useProductsStore(selectProductsError);
  const loadProducts = useProductsStore((state) => state.loadProducts);

  useEffect(() => {
    if (status === 'idle') {
      void loadProducts();
    }
  }, [status, loadProducts]);

  return (
    <section className={styles.catalog}>
      <div className={styles.heading}>
        <h1 className={styles.title}>Product Catalog</h1>
        {status === 'success' && (
          <span className={styles.count}>
            {products.length} {products.length === 1 ? 'product' : 'products'}
          </span>
        )}
      </div>

      {(status === 'idle' || status === 'loading') && (
        <output className={styles.message}>Loading products...</output>
      )}

      {status === 'error' && (
        <div className={styles.message}>
          <p role="alert">{error ?? 'Failed to load products'}</p>
          <button type="button" className={styles.retry} onClick={() => void loadProducts()}>
            Try again
          </button>
        </div>
      )}

      {status === 'success' &&
        (products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <p className={styles.message}>No products found.</p>
        ))}
    </section>
  );
};
