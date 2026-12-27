import { useEffect, useRef, useState, useCallback } from 'react';
import { Outlet } from '@tanstack/react-router';
import { Header } from '../Header/Header';
import { Footer } from '../Footer/Footer';
import { CartDrawer } from '../CartDrawer/CartDrawer';
import styles from './RootLayout.module.css';

export const RootLayout = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);

  const cartButtonRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocus = useRef(false);

  const handleOpenCart = () => {
    setIsCartOpen(true);
  };

  const handleCloseCart = useCallback(() => {
    shouldRestoreFocus.current = true;
    setIsCartOpen(false);
  }, []);

  useEffect(() => {
    if (!isCartOpen && shouldRestoreFocus.current) {
      cartButtonRef.current?.focus();
      shouldRestoreFocus.current = false;
    }
  }, [isCartOpen]);

  return (
    <>
      <div className={styles.layout} inert={isCartOpen} data-cart-open={isCartOpen}>
        <Header isCartOpen={isCartOpen} onOpenCart={handleOpenCart} cartButtonRef={cartButtonRef} />

        <main className={styles.main}>
          <Outlet />
        </main>

        <Footer />
      </div>

      {isCartOpen && <CartDrawer onClose={handleCloseCart} />}
    </>
  );
};
