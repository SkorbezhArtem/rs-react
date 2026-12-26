import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryHistory } from '@tanstack/react-router';
import { App } from './App';
import { createAppRouter } from './router/router';

describe('App', () => {
  it('should render the catalog and root layout', async () => {
    const router = createAppRouter(
      createMemoryHistory({
        initialEntries: ['/'],
      }),
    );

    render(<App router={router} />);

    expect(await screen.findByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mini-shop' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catalog' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
