import type { CartItem as CartItemData } from '../../types/cart';
import { useCartStore } from '../../stores/cartStore';
import { formatPrice } from '../../utils/formatPrice';
import { QuantityControl } from '../QuantityControl/QuantityControl';
import styles from './CartItem.module.css';

type CartItemProps = {
  item: CartItemData;
};

const TrashIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7" />
  </svg>
);

export const CartItem = ({ item }: CartItemProps) => {
  const removeItem = useCartStore((state) => state.removeItem);
  const incrementQuantity = useCartStore((state) => state.incrementQuantity);
  const decrementQuantity = useCartStore((state) => state.decrementQuantity);

  return (
    <li className={styles.item}>
      <div className={styles.imageWrapper}>
        <img src={item.image} alt="" className={styles.image} />
      </div>

      <div className={styles.content}>
        <div className={styles.header}>
          <h3 className={styles.title}>{item.title}</h3>

          <button
            type="button"
            className={styles.removeButton}
            aria-label={`Remove ${item.title}`}
            onClick={() => removeItem(item.id)}
          >
            <TrashIcon />
          </button>
        </div>

        <div className={styles.bottom}>
          <QuantityControl
            quantity={item.quantity}
            productTitle={item.title}
            onIncrement={() => incrementQuantity(item.id)}
            onDecrement={() => decrementQuantity(item.id)}
          />

          <span className={styles.price}>{formatPrice(item.price * item.quantity)}</span>
        </div>
      </div>
    </li>
  );
};
