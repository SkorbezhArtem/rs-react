import { expect, test, type Page } from '@playwright/test';

const endpoint = 'https://rickandmortyapi.com/api/character';
const image = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const headers = { 'access-control-allow-origin': '*' };

const rick = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  type: '',
  gender: 'Male',
  origin: { name: 'Earth (C-137)' },
  location: { name: 'Citadel of Ricks' },
  image,
  episode: [],
};

const morty = {
  ...rick,
  id: 2,
  name: 'Morty Smith',
};

async function mockRickAndMortyApi(page: Page) {
  await page.route(`${endpoint}**`, async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname === '/api/character/1') {
      await route.fulfill({ json: rick, headers });
      return;
    }

    if (url.pathname === '/api/character/2') {
      await route.fulfill({ json: morty, headers });
      return;
    }

    if (url.pathname !== '/api/character') {
      await route.fulfill({ status: 404, json: { error: 'Not found' }, headers });
      return;
    }

    const isRickSearch = url.searchParams.get('name') === 'rick';
    const isSecondPage = url.searchParams.get('page') === '2';
    const character = !isRickSearch && isSecondPage ? morty : rick;

    await route.fulfill({
      headers,
      json: {
        info: {
          count: isRickSearch ? 1 : 21,
          pages: isRickSearch ? 1 : 2,
          next: !isRickSearch && !isSecondPage ? `${endpoint}?page=2` : null,
          prev: !isRickSearch && isSecondPage ? `${endpoint}?page=1` : null,
        },
        results: [character],
      },
    });
  });
}

test.beforeEach(async ({ page }) => {
  await mockRickAndMortyApi(page);
});

test('redirects from the root and paginates the catalog', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByRole('heading', { name: 'Rick Sanchez' })).toBeVisible();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();

  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page).toHaveURL(/\/characters\?page=2$/u);
  await expect(page.getByRole('link', { name: 'Characters', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('heading', { name: 'Morty Smith' })).toBeVisible();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  await page.getByRole('button', { name: 'Previous' }).click();

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByRole('heading', { name: 'Rick Sanchez' })).toBeVisible();
});

test('resets to page 1 on search and clears the filter', async ({ page }) => {
  await page.goto('/characters?page=2');

  const search = page.getByLabel('Search characters');
  const pagination = page.getByRole('navigation', { name: 'Pagination' });

  await expect(page.getByRole('heading', { name: 'Morty Smith' })).toBeVisible();
  await search.fill('rick');
  await page.getByRole('button', { name: 'Search', exact: true }).click();

  await expect(page).toHaveURL(/\/characters\?page=1&search=rick$/u);
  await expect(page.getByRole('heading', { name: 'Rick Sanchez' })).toBeVisible();
  await expect(pagination).toBeHidden();

  await page.getByRole('button', { name: 'Clear' }).click();

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(search).toHaveValue('');
  await expect(pagination).toBeVisible();
});

test('opens and closes character details while preserving the catalog URL', async ({ page }) => {
  await page.goto('/characters?page=1&search=rick');

  const panel = page.getByRole('complementary', { name: 'Character details' });

  await expect(panel).toBeHidden();
  await page.getByRole('link', { name: /rick sanchez/iu }).click();

  await expect(page).toHaveURL(/\/characters\/1\?page=1&search=rick$/u);
  await expect(panel).toBeVisible();
  await expect(panel.getByText('Earth (C-137)', { exact: true })).toBeVisible();

  await panel.getByRole('button', { name: 'Close' }).click();

  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/\/characters\?page=1&search=rick$/u);
});

test('opens About from the main navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'About', exact: true }).click();

  await expect(page).toHaveURL(/\/about$/u);
  await expect(page.getByRole('heading', { name: 'About', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'RS School React course' })).toBeVisible();
});

test('shows a 404 and lets the user return to the catalog', async ({ page }) => {
  await page.goto('/does-not-exist');

  await expect(page.getByRole('heading', { name: '404: Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to catalog' }).click();

  await expect(page).toHaveURL(/\/characters\?page=1$/u);
  await expect(page.getByRole('heading', { name: 'Character Catalog' })).toBeVisible();
});
