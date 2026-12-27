import { Link } from '@tanstack/react-router';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';
import { CartButton } from '../CartButton/CartButton';
import styles from './Header.module.css';
import type { Ref } from 'react';

type HeaderProps = {
  isCartOpen: boolean;
  onOpenCart: () => void;
  cartButtonRef: Ref<HTMLButtonElement>;
};

export const Header = ({ isCartOpen, onOpenCart, cartButtonRef }: HeaderProps) => {
  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <Link to="/" className={styles.brand}>
          <span className={styles.brandIcon}>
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
              <path d="M3 9l2-5h14l2 5 M3 9h18 M4 13v8h16v-8 M9 21v-6h6v6" />
              <path d="M3 9v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9" />
            </svg>
          </span>
          <span>Mini-shop</span>
        </Link>

        <nav className={styles.navigation} aria-label="Main navigation">
          <Link to="/" className={styles.navLink}>
            Catalog
          </Link>
        </nav>

        <div className={styles.actions}>
          <ThemeToggle />
          <CartButton ref={cartButtonRef} isOpen={isCartOpen} onClick={onOpenCart} />
        </div>
      </div>
    </header>
  );
};
