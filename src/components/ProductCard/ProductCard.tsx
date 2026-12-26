import { Link } from '@tanstack/react-router';
import { useCartStore } from '../../stores/cartStore';
import type { Product } from '../../types/product';
import { formatPrice } from '../../utils/formatPrice';
import styles from './ProductCard.module.css';

type ProductCardProps = {
  product: Product;
};

export const ProductCard = ({ product }: ProductCardProps) => {
  const addItem = useCartStore((state) => state.addItem);

  return (
    <article className={styles.card}>
      <Link
        to="/products/$productId"
        params={{ productId: String(product.id) }}
        className={styles.productLink}
      >
        <div className={styles.imageContainer}>
          <img className={styles.image} src={product.image} alt="" loading="lazy" />
        </div>

        <span className={styles.category}>{product.category}</span>

        <h2 className={styles.title}>{product.title}</h2>
      </Link>

      <p className={styles.rating}>
        <span className={styles.star} aria-hidden="true">
          ★
        </span>
        {product.rating.rate}/5 ({product.rating.count})
      </p>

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
    </article>
  );
};
