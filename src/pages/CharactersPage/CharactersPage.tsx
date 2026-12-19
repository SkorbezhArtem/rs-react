import { Outlet, useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect } from 'react';

import type { Character } from '../../api/rickAndMorty';
import { CharacterList } from '../../components/CharacterList/CharacterList';
import { Pagination } from '../../components/Pagination/Pagination';
import { SearchBar } from '../../components/SearchBar/SearchBar';
import { useCharacters } from '../../hooks/useCharacters';
import type { CharactersSearch } from '../../router/searchParams';
import styles from './CharactersPage.module.css';

interface CatalogContentProps {
  characters: Character[];
  error: string | null;
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  searchParams: CharactersSearch;
  totalPages: number;
}

function CatalogContent({
  characters,
  error,
  isLoading,
  onPageChange,
  onRetry,
  searchParams,
  totalPages,
}: CatalogContentProps) {
  if (isLoading) {
    return <output className={styles.statusBox}>Loading characters...</output>;
  }

  if (error !== null) {
    return (
      <div className={styles.errorBox} role="alert">
        <p className={styles.errorText}>{error}</p>
        <button className={styles.retryButton} type="button" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  if (characters.length === 0) {
    return <p className={styles.emptyBox}>No characters found.</p>;
  }

  return (
    <>
      <CharacterList characters={characters} search={searchParams} />
      <Pagination
        currentPage={searchParams.page}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}

function useResetOutOfRangePage(shouldReset: boolean) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!shouldReset) {
      return;
    }

    void navigate({
      to: pathname,
      search: (previous) => ({ ...previous, page: 1 }),
      replace: true,
    });
  }, [navigate, pathname, shouldReset]);
}

export function CharactersPage() {
  const searchParams = useSearch({ from: '/characters' });
  const { page, search } = searchParams;
  const navigate = useNavigate({ from: '/characters' });
  const { characters, totalPages, isLoading, error, retry } = useCharacters({
    page,
    ...(search === undefined ? {} : { search }),
  });
  const isOutOfRange = !isLoading && error === null && characters.length === 0 && page > 1;

  useResetOutOfRangePage(isOutOfRange);

  const handlePageChange = (nextPage: number) => {
    void navigate({ search: (previous) => ({ ...previous, page: nextPage }) });
  };

  const handleSearch = (query: string) => {
    const trimmed = query.trim();
    void navigate({ search: trimmed ? { page: 1, search: trimmed } : { page: 1 } });
  };

  return (
    <section className={styles.page}>
      <div className={styles.banner}>
        <h1 className={styles.title}>Character Catalog</h1>
      </div>

      <SearchBar key={search ?? ''} initialValue={search ?? ''} onSearch={handleSearch} />

      <div className={styles.workspace}>
        <div className={styles.listColumn}>
          <CatalogContent
            characters={characters}
            error={error}
            isLoading={isLoading || isOutOfRange}
            onPageChange={handlePageChange}
            onRetry={retry}
            searchParams={searchParams}
            totalPages={totalPages}
          />
        </div>
        <Outlet />
      </div>
    </section>
  );
}
