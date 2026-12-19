import { Link, Outlet } from '@tanstack/react-router';

import styles from './RootLayout.module.css';

export function RootLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <span className={styles.brand}>
            <span className={styles.brandDot} aria-hidden="true" />
            Rick &amp; Morty · Character Catalog
          </span>

          <nav className={styles.nav} aria-label="Main navigation">
            <Link
              className={styles.navLink}
              to="/characters"
              search={{ page: 1 }}
              activeOptions={{ includeSearch: false }}
            >
              Characters
            </Link>
            <Link className={styles.navLink} to="/about">
              About
            </Link>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
