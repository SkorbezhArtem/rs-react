import { Outlet, useNavigate, useSearch } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { CharacterList } from '../../components/CharacterList/CharacterList';
import { Pagination } from '../../components/Pagination/Pagination';
import { SearchBar } from '../../components/SearchBar/SearchBar';
import { useCharacters } from '../../hooks/useCharacters';

export function CharactersPage() {
  const searchParams = useSearch({ from: '/characters' });
  const { page, search } = searchParams;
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

  function handleSearch(query: string) {
    const trimmed = query.trim();

    void navigate({
      search: trimmed ? { page: 1, search: trimmed } : { page: 1 },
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
        <CharacterList characters={characters} search={searchParams} />
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={handlePageChange} />
      </>
    );
  }

  return (
    <section>
      <h1>Character Catalog</h1>
      <SearchBar key={search ?? ''} initialValue={search ?? ''} onSearch={handleSearch} />
      {content}
      <Outlet />
    </section>
  );
}
