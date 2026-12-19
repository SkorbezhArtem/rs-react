import { useEffect, useMemo, useState } from 'react';

import { fetchCharacters, type Character } from '../api/rickAndMorty';

interface CharactersRequest {
  attempt: number;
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
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ attempt, page, search }), [attempt, page, search]);
  const [state, setState] = useState<CharactersState | null>(null);
  const retry = () => setAttempt((count) => count + 1);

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
    return { characters: [], totalPages: 0, isLoading: true, error: null, retry };
  }

  const { characters, totalPages, error } = state;
  return { characters, totalPages, isLoading: false, error, retry };
}
