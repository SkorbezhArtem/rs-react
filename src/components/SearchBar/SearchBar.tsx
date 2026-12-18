import { useState, type FormEvent } from 'react';

interface SearchBarProps {
  initialValue: string;
  onSearch: (query: string) => void;
}

export function SearchBar({ initialValue, onSearch }: SearchBarProps) {
  const [value, setValue] = useState(initialValue);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(value);
  }

  function handleClear() {
    setValue('');
    onSearch('');
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="character-search">Search characters</label>
      <input
        id="character-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search by name..."
      />
      <button type="submit">Search</button>
      {(value.length > 0 || initialValue.length > 0) && (
        <button type="button" onClick={handleClear}>
          Clear
        </button>
      )}
    </form>
  );
}
