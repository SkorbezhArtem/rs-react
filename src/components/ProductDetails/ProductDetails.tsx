import { useCartStore } from '../../stores/cartStore';
import type { Product } from '../../types/product';
import { formatPrice } from '../../utils/formatPrice';
import styles from './ProductDetails.module.css';

type ProductDetailsProps = {
  product: Product;
};

export const ProductDetails = ({ product }: ProductDetailsProps) => {
  const addItem = useCartStore((state) => state.addItem);

  return (
    <article className={styles.card}>
      <div className={styles.imageContainer}>
        <img className={styles.image} src={product.image} alt={product.title} />
      </div>

      <div className={styles.info}>
        <span className={styles.category}>{product.category}</span>

        <h1 className={styles.title}>{product.title}</h1>

        <p className={styles.rating}>
          <span className={styles.star} aria-hidden="true">
            ★
          </span>
          {product.rating.rate}/5 ({product.rating.count})
        </p>

        <p className={styles.description}>{product.description}</p>

        <p className={styles.price}>{formatPrice(product.price)}</p>

        <button
          type="button"
          className={styles.addButton}
          onClick={() => addItem(product)}
          aria-label={`Add to cart: ${product.title}`}
        >
          <span aria-hidden="true">+</span>
          Add to cart
        </button>
      </div>
    </article>
  );
};
