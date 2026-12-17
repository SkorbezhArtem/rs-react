import { Outlet, useNavigate, useSearch } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { CharacterList } from '../components/CharacterList';
import { Pagination } from '../components/Pagination';
import { useCharacters } from '../hooks/useCharacters';

export function CharactersPage() {
  const { page, search } = useSearch({ from: '/characters' });
  const navigate = useNavigate({ from: '/characters' });
  const { characters, totalPages, isLoading, error } = useCharacters({
    page,
    ...(search === undefined ? {} : { search }),
  });

  function handlePageChange(nextPage: number) {
    void navigate({
      search: (previous) => ({ ...previous, page: nextPage }),
    });
  }

  let content: ReactNode;

  if (isLoading) {
    content = <output>Loading characters...</output>;
  } else if (error !== null) {
    content = <p role="alert">{error}</p>;
  } else if (characters.length === 0) {
    content = <p>No characters found.</p>;
  } else {
    content = (
      <>
        <CharacterList characters={characters} />
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={handlePageChange} />
      </>
    );
  }

  return (
    <section>
      <h1>Character Catalog</h1>
      {content}
      <Outlet />
    </section>
  );
}
