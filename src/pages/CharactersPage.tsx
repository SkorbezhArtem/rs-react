import { Outlet, useSearch } from '@tanstack/react-router';

export function CharactersPage() {
  const { page, search } = useSearch({ from: '/characters' });

  return (
    <section>
      <h1>Character Catalog</h1>
      <p>Page: {page}</p>
      {search && <p>Search: {search}</p>}
      <Outlet />
    </section>
  );
}
