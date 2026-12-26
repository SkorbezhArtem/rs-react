import { useState } from 'react';
import { Outlet } from '@tanstack/react-router';
import { Header } from '../Header/Header';
import { Footer } from '../Footer/Footer';
import styles from './RootLayout.module.css';

export const RootLayout = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);

  const handleOpenCart = () => {
    setIsCartOpen(true);
  };

  return (
    <div className={styles.layout}>
      <Header isCartOpen={isCartOpen} onOpenCart={handleOpenCart} />

      <main className={styles.main}>
        <Outlet />
      </main>

      <Footer />
    </div>
  );
};
