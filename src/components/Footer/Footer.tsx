import styles from './Footer.module.css';

export const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <span className={styles.brand}>Mini-shop</span>

        <p className={styles.description}>
          Built for{' '}
          <a
            href="https://github.com/rolling-scopes-school/tasks/blob/master/react/modules/tasks/task-3-state-management.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            Task 3
          </a>{' '}
          of the{' '}
          <a href="https://rs.school/courses/reactjs" target="_blank" rel="noopener noreferrer">
            RS School React course
          </a>
          .
        </p>
      </div>
    </footer>
  );
};
