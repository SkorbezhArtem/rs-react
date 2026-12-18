import { Link } from '@tanstack/react-router';

import portalImage from '../../assets/not-found-portal.webp';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  return (
    <section className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.portalWrap}>
          <img
            className={styles.portalImage}
            src={portalImage}
            alt=""
            aria-hidden="true"
            width={420}
            height={328}
          />
        </div>

        <div className={styles.content}>
          <h1 className={styles.title}>404: Page not found</h1>
          <p className={styles.text}>
            The page you’re looking for doesn’t exist in the known multiverse.
          </p>
          <Link className={styles.backLink} to="/characters" search={{ page: 1 }}>
            Back to catalog
          </Link>
        </div>
      </div>
    </section>
  );
}
