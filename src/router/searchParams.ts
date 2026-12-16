export interface CharactersSearch {
  page: number;
  search?: string;
}

export function validateCharactersSearch(rawSearch: Record<string, unknown>): CharactersSearch {
  const rawPage = rawSearch.page;
  const parsedPage =
    typeof rawPage === 'number' || typeof rawPage === 'string' ? Number(rawPage) : NaN;

  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const search = typeof rawSearch.search === 'string' ? rawSearch.search.trim() : '';

  return search ? { page, search } : { page };
}
