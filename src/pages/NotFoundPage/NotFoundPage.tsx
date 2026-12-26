import { Link } from '@tanstack/react-router';
import styles from './NotFoundPage.module.css';

export const NotFoundPage = () => {
  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <span className={styles.code}>404</span>

        <h1 className={styles.title}>Page not found</h1>

        <p className={styles.description}>The page you are looking for does not exist.</p>

        <Link to="/" className={styles.link}>
          Back to catalog
        </Link>
      </div>
    </section>
  );
};
