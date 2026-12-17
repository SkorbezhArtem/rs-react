import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../test/server';
import {
  fetchCharacterById,
  fetchCharacters,
  type Character,
  type CharactersResponse,
} from './rickAndMorty';

const endpoint = 'https://rickandmortyapi.com/api/character';

const character: Character = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  type: '',
  gender: 'Male',
  origin: { name: 'Earth (C-137)' },
  location: { name: 'Citadel of Ricks' },
  image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
  episode: [],
};

describe('fetchCharacters', () => {
  it('sends the page and name and returns the character list', async () => {
    const response: CharactersResponse = {
      info: { count: 21, pages: 2, next: null, prev: `${endpoint}?page=1&name=rick` },
      results: [character],
    };
    let requestedUrl: URL | undefined;

    server.use(
      http.get(endpoint, ({ request }) => {
        requestedUrl = new URL(request.url);
        return HttpResponse.json(response);
      }),
    );

    const result = await fetchCharacters({ page: 2, search: 'rick' });

    expect(requestedUrl?.searchParams.get('page')).toBe('2');
    expect(requestedUrl?.searchParams.get('name')).toBe('rick');
    expect(result).toEqual(response);
  });

  it('returns an empty result when the API responds with 404', async () => {
    server.use(http.get(endpoint, () => new HttpResponse(null, { status: 404 })));

    const result = await fetchCharacters({ page: 1, search: 'unknown' });

    expect(result).toEqual({
      info: { count: 0, pages: 0, next: null, prev: null },
      results: [],
    });
  });

  it('throws an error when the API responds with 500', async () => {
    server.use(http.get(endpoint, () => new HttpResponse(null, { status: 500 })));

    await expect(fetchCharacters({ page: 1 })).rejects.toThrow(
      'Failed to load characters (HTTP 500)',
    );
  });
});

describe('fetchCharacterById', () => {
  it('returns the character with the requested ID', async () => {
    server.use(http.get(`${endpoint}/1`, () => HttpResponse.json(character)));

    await expect(fetchCharacterById('1')).resolves.toEqual(character);
  });

  it('throws a not-found error when the API responds with 404', async () => {
    server.use(http.get(`${endpoint}/42`, () => new HttpResponse(null, { status: 404 })));

    await expect(fetchCharacterById('42')).rejects.toThrow('Character not found');
  });

  it('throws a loading error when the API responds with 500', async () => {
    server.use(http.get(`${endpoint}/42`, () => new HttpResponse(null, { status: 500 })));

    await expect(fetchCharacterById('42')).rejects.toThrow('Failed to load character (HTTP 500)');
  });
});
