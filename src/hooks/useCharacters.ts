import { useEffect, useMemo, useState } from 'react';

import { fetchCharacters, type Character } from '../api/rickAndMorty';

interface CharactersRequest {
  page: number;
  search: string | undefined;
}

interface CharactersState {
  request: CharactersRequest;
  characters: Character[];
  totalPages: number;
  error: string | null;
}

export function useCharacters({ page, search }: { page: number; search?: string }) {
  const request = useMemo(() => ({ page, search }), [page, search]);
  const [state, setState] = useState<CharactersState | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const data = await fetchCharacters({
          page: request.page,
          ...(request.search === undefined ? {} : { search: request.search }),
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setState({
            request,
            characters: data.results,
            totalPages: data.info.pages,
            error: null,
          });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          const error = err instanceof Error ? err.message : 'Failed to load characters';
          setState({ request, characters: [], totalPages: 0, error });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [request]);

  if (state?.request !== request) {
    return { characters: [], totalPages: 0, isLoading: true, error: null };
  }

  const { characters, totalPages, error } = state;
  return { characters, totalPages, isLoading: false, error };
}
