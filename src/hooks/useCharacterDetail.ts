import { useEffect, useState } from 'react';

import { fetchCharacterById, type Character } from '../api/rickAndMorty';

interface CharacterDetailState {
  id: string;
  character: Character | null;
  error: string | null;
}

export function useCharacterDetail(characterId: string) {
  const [state, setState] = useState<CharacterDetailState | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const character = await fetchCharacterById(characterId, controller.signal);

        if (!controller.signal.aborted) {
          setState({ id: characterId, character, error: null });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          const error = err instanceof Error ? err.message : 'Failed to load character';
          setState({ id: characterId, character: null, error });
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [characterId]);

  if (state?.id !== characterId) {
    return { character: null, isLoading: true, error: null };
  }

  return { character: state.character, isLoading: false, error: state.error };
}
