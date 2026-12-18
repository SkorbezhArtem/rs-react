import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Character } from '../../api/rickAndMorty';
import { createAppRouter } from '../../router/router';
import { server } from '../../test/server';

const endpoint = 'https://rickandmortyapi.com/api/character';

const rick: Character = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  type: '',
  gender: 'Male',
  origin: { name: 'Earth (C-137)' },
  location: { name: 'Citadel of Ricks' },
  image: `${endpoint}/avatar/1.jpeg`,
  episode: [],
};

function renderAt(initialPath: string) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createAppRouter(history);

  render(<RouterProvider router={router} />);

  return router;
}

function mockCharacterRequests() {
  server.use(
    http.get(endpoint, () =>
      HttpResponse.json({
        info: { count: 21, pages: 2, next: null, prev: null },
        results: [rick],
      }),
    ),
    http.get(`${endpoint}/:id`, ({ params }) => {
      if (params.id === '1') {
        return HttpResponse.json(rick);
      }

      return new HttpResponse(null, { status: 404 });
    }),
  );
}

describe('Character details', () => {
  beforeEach(mockCharacterRequests);

  it('opens and closes details while preserving the catalog URL parameters', async () => {
    const user = userEvent.setup();
    const router = renderAt('/characters?page=2&search=rick');
    const card = await screen.findByRole('link', { name: /rick sanchez/iu });

    expect(screen.queryByRole('complementary', { name: 'Character details' })).toBeNull();

    await user.click(card);

    const panel = await screen.findByRole('complementary', { name: 'Character details' });

    expect(await within(panel).findByText('Earth (C-137)')).toBeInTheDocument();
    expect(within(panel).getByText('Citadel of Ricks')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/characters/1');
    expect(router.state.location.search).toEqual({ page: 2, search: 'rick' });

    await user.click(within(panel).getByRole('button', { name: 'Close' }));

    await waitFor(() => {
      expect(screen.queryByRole('complementary', { name: 'Character details' })).toBeNull();
    });
    expect(router.state.location.pathname).toBe('/characters');
    expect(router.state.location.search).toEqual({ page: 2, search: 'rick' });
  });

  it('preserves the character ID and adds page 1 on a direct visit', async () => {
    const router = renderAt('/characters/1');
    const panel = await screen.findByRole('complementary', { name: 'Character details' });

    await within(panel).findByRole('heading', { name: 'Rick Sanchez' });

    expect(router.state.location.pathname).toBe('/characters/1');
    expect(router.state.location.search).toEqual({ page: 1 });
    expect(new URLSearchParams(router.state.location.searchStr).get('page')).toBe('1');
  });

  it('shows a not-found error inside the details panel', async () => {
    renderAt('/characters/999?page=1');
    const panel = await screen.findByRole('complementary', { name: 'Character details' });

    expect(await within(panel).findByRole('alert')).toHaveTextContent('Character not found');
  });
});
