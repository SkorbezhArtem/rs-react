import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import type { Character } from '../../api/rickAndMorty';
import { createAppRouter } from '../../router/router';
import { server } from '../../test/server';

const endpoint = 'https://rickandmortyapi.com/api/character';

function renderCatalog(initialPath = '/characters?page=1') {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createAppRouter(history);

  render(<RouterProvider router={router} />);

  return { router };
}

function makeCharacter(id: number, name: string): Character {
  return {
    id,
    name,
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Male',
    origin: { name: 'Earth' },
    location: { name: 'Earth' },
    image: `${endpoint}/avatar/${id}.jpeg`,
    episode: [],
  };
}

function mockCatalog(totalPages = 2) {
  server.use(
    http.get(endpoint, ({ request }) => {
      const page = new URL(request.url).searchParams.get('page');
      const character =
        page === '2' ? makeCharacter(2, 'Morty Smith') : makeCharacter(1, 'Rick Sanchez');

      return HttpResponse.json({
        info: {
          count: totalPages === 1 ? 1 : 21,
          pages: totalPages,
          next: page === '1' && totalPages > 1 ? `${endpoint}?page=2` : null,
          prev: page === '2' ? `${endpoint}?page=1` : null,
        },
        results: [character],
      });
    }),
  );
}

describe('Catalog pagination', () => {
  it('renders the first page with the correct button states', async () => {
    mockCatalog();
    renderCatalog();

    await screen.findByRole('heading', { name: 'Rick Sanchez' });

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('syncs the page in the URL when clicking Next and Previous', async () => {
    const user = userEvent.setup();
    mockCatalog();
    const { router } = renderCatalog();

    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await screen.findByRole('heading', { name: 'Morty Smith' });

    expect(router.state.location.search).toEqual({ page: 2 });
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await screen.findByRole('heading', { name: 'Rick Sanchez' });

    expect(router.state.location.search).toEqual({ page: 1 });
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  });
});

describe('Catalog without pagination', () => {
  it('shows an error and hides pagination when the API returns 500', async () => {
    server.use(http.get(endpoint, () => new HttpResponse(null, { status: 500 })));
    renderCatalog();

    const alert = await screen.findByRole('alert');

    expect(alert).toHaveTextContent('Failed to load characters (HTTP 500)');
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });

  it('renders a single page without pagination', async () => {
    mockCatalog(1);
    renderCatalog();

    await screen.findByRole('heading', { name: 'Rick Sanchez' });

    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });
});

describe('Catalog search', () => {
  it('updates the search URL and resets pagination to page 1', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(endpoint, ({ request }) => {
        const { searchParams } = new URL(request.url);
        const isFirstPageOfRickSearch =
          searchParams.get('name') === 'rick' && searchParams.get('page') === '1';

        return HttpResponse.json({
          info: { count: 21, pages: 2, next: null, prev: null },
          results: [
            isFirstPageOfRickSearch
              ? makeCharacter(3, 'Pickle Rick')
              : makeCharacter(2, 'Morty Smith'),
          ],
        });
      }),
    );

    const { router } = renderCatalog('/characters?page=2');

    await screen.findByRole('heading', { name: 'Morty Smith' });
    await user.type(screen.getByLabelText('Search characters'), 'rick');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Pickle Rick' });

    expect(router.state.location.search).toEqual({ page: 1, search: 'rick' });
  });

  it('clears the search and returns to page 1', async () => {
    const user = userEvent.setup();
    mockCatalog();
    const { router } = renderCatalog('/characters?page=2&search=rick');

    await screen.findByRole('heading', { name: 'Morty Smith' });
    expect(screen.getByLabelText('Search characters')).toHaveValue('rick');

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await screen.findByRole('heading', { name: 'Rick Sanchez' });

    expect(router.state.location.search).toEqual({ page: 1 });
    expect(screen.getByLabelText('Search characters')).toHaveValue('');
  });
});

describe('Out-of-range page handling', () => {
  it('redirects to page 1 while preserving search and character ID', async () => {
    server.use(
      http.get(endpoint, ({ request }) => {
        const { searchParams } = new URL(request.url);
        if (searchParams.get('page') === '1') {
          return HttpResponse.json({
            info: { count: 1, pages: 1, next: null, prev: null },
            results: [makeCharacter(1, 'Rick Sanchez')],
          });
        }
        return new HttpResponse(null, { status: 404 });
      }),
      http.get(`${endpoint}/1`, () => HttpResponse.json(makeCharacter(1, 'Rick Sanchez'))),
    );

    const { router } = renderCatalog('/characters/1?page=999&search=rick');

    await screen.findByRole('link', { name: /rick sanchez/iu });

    expect(router.state.location.pathname).toBe('/characters/1');
    expect(router.state.location.search).toEqual({ page: 1, search: 'rick' });
  });

  it('shows empty state on page 1 when search truly has no results', async () => {
    server.use(http.get(endpoint, () => new HttpResponse(null, { status: 404 })));

    const { router } = renderCatalog('/characters?page=999&search=unknown');

    await screen.findByText('No characters found.');

    expect(router.state.location.search).toEqual({ page: 1, search: 'unknown' });
  });
});

describe('Catalog error recovery', () => {
  it('retries loading the catalog after a transient API failure', async () => {
    const user = userEvent.setup();
    let calls = 0;

    server.use(
      http.get(endpoint, () => {
        calls += 1;
        if (calls === 1) {
          return new HttpResponse(null, { status: 500 });
        }
        return HttpResponse.json({
          info: { count: 1, pages: 1, next: null, prev: null },
          results: [makeCharacter(1, 'Rick Sanchez')],
        });
      }),
    );

    renderCatalog();

    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByRole('heading', { name: 'Rick Sanchez' });

    expect(calls).toBe(2);
  });
});
