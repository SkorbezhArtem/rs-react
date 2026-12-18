import styles from './AboutPage.module.css';

const stackBadges = [
  { label: 'React 19', className: styles.badgeReact },
  { label: 'TypeScript', className: styles.badgeTs },
  { label: 'TanStack Router', className: styles.badgeRouter },
  { label: 'CSS Modules', className: styles.badgeCss },
];

const highlights = [
  'URL-synced pagination and search with route-level validation',
  'Nested master-detail character dossier rendered via Outlet',
  'Client-side 404 handling and full keyboard-accessible navigation',
  'Unit tests (Vitest + RTL + MSW) and E2E journeys (Playwright)',
];

function GitHubIcon() {
  return (
    <svg className={styles.linkIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.89-2.78.62-3.37-1.2-3.37-1.2-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.17 10.17 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function AboutLinks() {
  return (
    <div className={styles.footer}>
      <a
        className={styles.courseLink}
        href="https://rs.school/courses/reactjs"
        target="_blank"
        rel="noreferrer"
      >
        RS School React course
      </a>
      <a
        className={styles.githubLink}
        href="https://github.com/SkorbezhArtem"
        target="_blank"
        rel="noreferrer"
      >
        <GitHubIcon />
        GitHub
      </a>
      <a
        className={styles.secondaryLink}
        href="https://rickandmortyapi.com/"
        target="_blank"
        rel="noreferrer"
      >
        Rick &amp; Morty API
      </a>
    </div>
  );
}

export function AboutPage() {
  return (
    <section className={styles.wrapper}>
      <div className={styles.card}>
        <span className={styles.paperclip} aria-hidden="true" />
        <p className={styles.kicker}>RS School React · Task 2 (Routing SPA)</p>
        <h1 className={styles.title}>About</h1>
        <p className={styles.text}>
          Hi, I’m Artem. I’m studying full-stack development at RS School. I built this character
          catalog to practice React, TypeScript, and URL-driven client-side routing.
        </p>

        <h2 className={styles.subtitle}>Key features</h2>
        <ul className={styles.highlights}>
          {highlights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <ul className={styles.badges} aria-label="Technology stack">
          {stackBadges.map((badge) => (
            <li className={`${styles.badge} ${badge.className}`} key={badge.label}>
              {badge.label}
            </li>
          ))}
        </ul>

        <AboutLinks />
      </div>
    </section>
  );
}
