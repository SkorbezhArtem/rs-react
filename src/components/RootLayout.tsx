import { Link, Outlet } from '@tanstack/react-router';

export function RootLayout() {
  return (
    <div>
      <header>
        <nav aria-label="Main navigation">
          <Link to="/characters" search={{ page: 1 }}>
            Characters
          </Link>
          <Link to="/about">About</Link>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
