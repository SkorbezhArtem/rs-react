import type { Ref } from 'react';
import styles from './CartEmptyState.module.css';

type CartEmptyStateProps = {
  onClose: () => void;
  lastButtonRef: Ref<HTMLButtonElement>;
};

export const CartEmptyState = ({ onClose, lastButtonRef }: CartEmptyStateProps) => {
  return (
    <div className={styles.empty}>
      <div className={styles.icon}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4 7h16l1 14H3L4 7Z" />
          <path d="M8 9V6a4 4 0 0 1 8 0v3" />
        </svg>
      </div>

      <h3 className={styles.title}>Your cart is empty</h3>

      <p className={styles.description}>Add some products to get started.</p>

      <button ref={lastButtonRef} type="button" className={styles.button} onClick={onClose}>
        Continue shopping
      </button>
    </div>
  );
};
