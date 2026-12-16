import { Link } from '@tanstack/react-router';

export function NotFoundPage() {
  return (
    <section>
      <h1>404: Page not found</h1>
      <p>The page you’re looking for doesn’t exist.</p>
      <Link to="/characters" search={{ page: 1 }}>
        Back to catalog
      </Link>
    </section>
  );
}
