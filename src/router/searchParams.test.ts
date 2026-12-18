import { describe, expect, it } from 'vitest';

import { validateCharactersSearch } from './searchParams';

describe('validateCharactersSearch', () => {
  it('defaults to page 1 when no parameters are provided', () => {
    expect(validateCharactersSearch({})).toEqual({ page: 1 });
  });

  it('converts the page to a number and trims the search text', () => {
    const result = validateCharactersSearch({
      page: '3',
      search: '  rick  ',
    });

    expect(result).toEqual({ page: 3, search: 'rick' });
  });

  it('defaults to page 1 for invalid page values', () => {
    const invalidPages = ['abc', '0', '-2', '1.5', true];

    for (const page of invalidPages) {
      expect(validateCharactersSearch({ page })).toEqual({ page: 1 });
    }
  });

  it('omits the search field when the text contains only spaces', () => {
    const result = validateCharactersSearch({ page: 2, search: '   ' });

    expect(result).toEqual({ page: 2 });
    expect(result).not.toHaveProperty('search');
  });
});
