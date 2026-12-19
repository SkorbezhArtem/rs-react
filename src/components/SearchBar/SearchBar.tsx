import { useState, type FormEvent } from 'react';

import styles from './SearchBar.module.css';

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
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.label} htmlFor="character-search">
        Search characters
      </label>
      <input
        className={styles.input}
        id="character-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search by name..."
      />
      <div className={styles.actions}>
        <button className={styles.submitButton} type="submit">
          Search
        </button>
        {(value.length > 0 || initialValue.length > 0) && (
          <button className={styles.clearButton} type="button" onClick={handleClear}>
            Clear
          </button>
        )}
      </div>
    </form>
  );
}
