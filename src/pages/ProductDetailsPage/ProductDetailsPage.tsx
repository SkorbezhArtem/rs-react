import { useEffect } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { ProductDetails } from '../../components/ProductDetails/ProductDetails';
import {
  selectRequestedProductId,
  selectSelectedProduct,
  selectProductStatus,
  selectProductError,
  useProductsStore,
} from '../../stores/productsStore';
import styles from './ProductDetailsPage.module.css';

type ProductDetailsContentProps = {
  productId: number;
};

const ProductNotFound = () => (
  <div className={styles.message}>
    <h1>Product not found</h1>
    <p>The requested product does not exist.</p>
  </div>
);

const ProductDetailsContent = ({ productId }: ProductDetailsContentProps) => {
  const requestedProductId = useProductsStore(selectRequestedProductId);
  const product = useProductsStore(selectSelectedProduct);
  const status = useProductsStore(selectProductStatus);
  const error = useProductsStore(selectProductError);
  const loadProductById = useProductsStore((state) => state.loadProductById);

  useEffect(() => {
    void loadProductById(productId);
  }, [productId, loadProductById]);

  if (requestedProductId !== productId || status === 'idle' || status === 'loading') {
    return <output className={styles.message}>Loading product...</output>;
  }

  if (status === 'error') {
    return (
      <div className={styles.message}>
        <h1>Unable to load product</h1>
        <p role="alert">{error ?? 'Failed to load product'}</p>

        <button
          type="button"
          className={styles.retry}
          onClick={() => void loadProductById(productId)}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!product) {
    return <ProductNotFound />;
  }

  return <ProductDetails product={product} />;
};

export const ProductDetailsPage = () => {
  const { productId } = useParams({
    from: '/products/$productId',
  });

  const id = Number(productId);
  const isValidId = /^\d+$/u.test(productId) && Number.isSafeInteger(id) && id > 0;

  return (
    <section className={styles.page}>
      <Link to="/" className={styles.backLink}>
        <span aria-hidden="true">←</span>
        Back to catalog
      </Link>

      {isValidId ? <ProductDetailsContent productId={id} /> : <ProductNotFound />}
    </section>
  );
};
