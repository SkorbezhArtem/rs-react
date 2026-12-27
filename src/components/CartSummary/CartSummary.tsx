import { selectCartTotalPrice, useCartStore } from '../../stores/cartStore';
import { formatPrice } from '../../utils/formatPrice';
import styles from './CartSummary.module.css';
import type { Ref } from 'react';

type CartSummaryProps = {
  onClose: () => void;
  lastButtonRef: Ref<HTMLButtonElement>;
};

export const CartSummary = ({ onClose, lastButtonRef }: CartSummaryProps) => {
  const totalPrice = useCartStore(selectCartTotalPrice);
  const clearCart = useCartStore((state) => state.clearCart);

  return (
    <footer className={styles.summary}>
      <div className={styles.total}>
        <span className={styles.label}>Total</span>

        <strong className={styles.price}>{formatPrice(totalPrice)}</strong>
      </div>

      <button type="button" className={styles.continueButton} onClick={onClose}>
        Continue shopping
      </button>

      <button ref={lastButtonRef} type="button" className={styles.clearButton} onClick={clearCart}>
        Clear cart
      </button>
    </footer>
  );
};
