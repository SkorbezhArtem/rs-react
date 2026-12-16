import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { createAppRouter } from './router/router';

function renderAt(initialPath: string) {
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createAppRouter(history);

  render(<RouterProvider router={router} />);

  return { router };
}

describe('App routing', () => {
  it('redirects from the root to the first catalog page', async () => {
    const { router } = renderAt('/');

    await screen.findByRole('heading', { name: 'Character Catalog' });

    expect(screen.getByText('Page: 1').textContent).toBe('Page: 1');
    expect(router.state.location.pathname).toBe('/characters');
    expect(router.state.location.search).toEqual({ page: 1 });
  });

  it('replaces an invalid page parameter with page 1', async () => {
    const { router } = renderAt('/characters?page=abc');

    await screen.findByRole('heading', { name: 'Character Catalog' });

    expect(screen.getByText('Page: 1').textContent).toBe('Page: 1');
    expect(router.state.location.search).toEqual({ page: 1 });
  });

  it('opens the About page from the navigation', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await screen.findByRole('heading', { name: 'Character Catalog' });
    await user.click(screen.getByRole('link', { name: 'About' }));

    await screen.findByRole('heading', { name: 'About' });

    const courseLink = screen.getByRole('link', {
      name: 'RS School React course',
    });

    expect(courseLink.getAttribute('href')).toBe('https://rs.school/courses/reactjs');
  });

  it('shows a 404 and lets the user return to the catalog', async () => {
    const user = userEvent.setup();
    const { router } = renderAt('/some-unknown-page');

    await screen.findByRole('heading', { name: '404: Page not found' });
    await user.click(screen.getByRole('link', { name: 'Back to catalog' }));
    await screen.findByRole('heading', { name: 'Character Catalog' });

    expect(router.state.location.pathname).toBe('/characters');
    expect(router.state.location.search).toEqual({ page: 1 });
  });
});
