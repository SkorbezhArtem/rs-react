import { selectCartTotalCount, useCartStore } from '../../stores/cartStore';
import styles from './CartButton.module.css';
import type { Ref } from 'react';

type CartButtonProps = {
  isOpen: boolean;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
};

export const CartButton = ({ isOpen, onClick, ref }: CartButtonProps) => {
  const totalCount = useCartStore(selectCartTotalCount);
  const itemLabel = totalCount === 1 ? 'item' : 'items';

  return (
    <button
      ref={ref}
      type="button"
      className={styles.button}
      onClick={onClick}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-label={`Cart, ${totalCount} ${itemLabel}`}
    >
      <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M6 3h12l3 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" />
        <path d="M3 8h18 M16 12a4 4 0 0 1-8 0" />
      </svg>

      <span className={styles.label}>Cart</span>
      <span className={styles.count}>{totalCount}</span>
    </button>
  );
};
