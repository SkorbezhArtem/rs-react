import { useEffect, useId, useRef, useState, useCallback } from 'react';
import type { Ref } from 'react';
import { selectCartItems, selectCartTotalCount, useCartStore } from '../../stores/cartStore';
import { CartItem } from '../CartItem/CartItem';
import { CartSummary } from '../CartSummary/CartSummary';
import { CartEmptyState } from '../CartEmptyState/CartEmptyState';
import styles from './CartDrawer.module.css';

const DRAWER_TRANSITION_DURATION = 220;

type CartDrawerProps = {
  onClose: () => void;
};

type CartDrawerHeaderProps = CartDrawerProps & {
  titleId: string;
  totalCount: number;
  closeButtonRef: Ref<HTMLButtonElement>;
};

const CartDrawerHeader = ({
  titleId,
  totalCount,
  closeButtonRef,
  onClose,
}: CartDrawerHeaderProps) => (
  <header className={styles.header}>
    <div>
      <h2 id={titleId} className={styles.title}>
        Your Cart
      </h2>

      <span className={styles.count}>
        {totalCount} {totalCount === 1 ? 'item' : 'items'}
      </span>
    </div>

    <button
      ref={closeButtonRef}
      type="button"
      className={styles.closeButton}
      aria-label="Close cart"
      onClick={onClose}
    >
      ×
    </button>
  </header>
);

const CartBackdrop = ({ onClose }: CartDrawerProps) => (
  <button
    type="button"
    className={styles.backdrop}
    aria-label="Close cart overlay"
    tabIndex={-1}
    onClick={onClose}
  />
);

const useCartDrawerTransition = (onClose: () => void) => {
  const [isClosing, setIsClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }

    setIsClosing(true);
  }, [onClose]);

  useEffect(() => {
    if (!isClosing) return;

    const timeoutId = window.setTimeout(onClose, DRAWER_TRANSITION_DURATION);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isClosing, onClose]);

  return { isClosing, requestClose };
};

const useCartDrawerFocus = (itemCount: number, onClose: () => void) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastButtonRef = useRef<HTMLButtonElement>(null);
  const previousItemCount = useRef<number | null>(null);

  useEffect(() => {
    if (previousItemCount.current === itemCount) return;

    previousItemCount.current = itemCount;
    closeButtonRef.current?.focus({ preventScroll: true });
  }, [itemCount]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      if (event.shiftKey && event.target === closeButtonRef.current) {
        event.preventDefault();
        lastButtonRef.current?.focus({ preventScroll: true });
      } else if (!event.shiftKey && event.target === lastButtonRef.current) {
        event.preventDefault();
        closeButtonRef.current?.focus({ preventScroll: true });
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return { closeButtonRef, lastButtonRef };
};

export const CartDrawer = ({ onClose }: CartDrawerProps) => {
  const items = useCartStore(selectCartItems);
  const totalCount = useCartStore(selectCartTotalCount);
  const titleId = useId();

  const { isClosing, requestClose } = useCartDrawerTransition(onClose);
  const { closeButtonRef, lastButtonRef } = useCartDrawerFocus(items.length, requestClose);

  return (
    <div className={styles.overlay} data-closing={isClosing}>
      <CartBackdrop onClose={requestClose} />

      <dialog open aria-modal="true" aria-labelledby={titleId} className={styles.drawer}>
        <CartDrawerHeader
          titleId={titleId}
          totalCount={totalCount}
          closeButtonRef={closeButtonRef}
          onClose={requestClose}
        />

        <div className={styles.content}>
          {items.length === 0 ? (
            <CartEmptyState onClose={requestClose} lastButtonRef={lastButtonRef} />
          ) : (
            <ul className={styles.list}>
              {items.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && <CartSummary onClose={requestClose} lastButtonRef={lastButtonRef} />}
      </dialog>
    </div>
  );
};
