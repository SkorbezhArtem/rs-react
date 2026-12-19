const BASE_URL = 'https://rickandmortyapi.com/api/character';

export interface CharacterLocation {
  name: string;
}

export interface Character {
  id: number;
  name: string;
  status: string;
  species: string;
  type: string;
  gender: string;
  origin: CharacterLocation;
  location: CharacterLocation;
  image: string;
  episode: string[];
}

export interface CharactersInfo {
  count: number;
  pages: number;
  next: string | null;
  prev: string | null;
}

export interface CharactersResponse {
  info: CharactersInfo;
  results: Character[];
}

export async function fetchCharacters({
  page,
  search,
  signal,
}: {
  page: number;
  search?: string;
  signal?: AbortSignal;
}): Promise<CharactersResponse> {
  const params = new URLSearchParams({ page: String(page) });

  if (search) {
    params.set('name', search);
  }

  const response = await fetch(`${BASE_URL}?${params.toString()}`, signal ? { signal } : undefined);

  if (response.status === 404) {
    return {
      info: { count: 0, pages: 0, next: null, prev: null },
      results: [],
    };
  }

  if (!response.ok) {
    throw new Error(`Failed to load characters (HTTP ${response.status})`);
  }

  return (await response.json()) as CharactersResponse;
}

export async function fetchCharacterById(id: string, signal?: AbortSignal): Promise<Character> {
  const response = await fetch(
    `${BASE_URL}/${encodeURIComponent(id)}`,
    signal ? { signal } : undefined,
  );

  if (response.status === 404) {
    throw new Error('Character not found');
  }

  if (!response.ok) {
    throw new Error(`Failed to load character (HTTP ${response.status})`);
  }

  return (await response.json()) as Character;
}
