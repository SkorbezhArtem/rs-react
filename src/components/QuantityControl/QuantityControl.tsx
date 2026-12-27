import styles from './QuantityControl.module.css';

type QuantityControlProps = {
  quantity: number;
  productTitle: string;
  onIncrement: () => void;
  onDecrement: () => void;
};

export const QuantityControl = ({
  quantity,
  productTitle,
  onIncrement,
  onDecrement,
}: QuantityControlProps) => {
  return (
    <div className={styles.control}>
      <button
        type="button"
        className={styles.button}
        aria-label={`Decrease quantity of ${productTitle}`}
        disabled={quantity <= 1}
        onClick={onDecrement}
      >
        −
      </button>

      <span className={styles.quantity}>{quantity}</span>

      <button
        type="button"
        className={styles.button}
        aria-label={`Increase quantity of ${productTitle}`}
        onClick={onIncrement}
      >
        +
      </button>
    </div>
  );
};
