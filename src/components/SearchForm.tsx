import type { FormEvent } from 'react';
import { Icon } from './Icon';

interface Props {
  query: string;
  error: string | null;
  onChange: (query: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function SearchForm({ query, error, onChange, onSubmit }: Props) {
  return (
    <>
      <form className="search-form" onSubmit={onSubmit} role="search">
        <label className="search-icon" htmlFor="movie-search"><Icon name="search" /></label>
        <input
          id="movie-search"
          type="search"
          value={query}
          aria-label="Search film titles"
          onChange={(event) => onChange(event.target.value)}
          placeholder="Search by film title"
          autoComplete="off"
          aria-describedby={error ? 'search-error' : undefined}
        />
        <button type="submit" className="search-submit"><span>Search index</span><Icon name="arrow" /></button>
      </form>
      {error && <p className="form-error" id="search-error">{error}</p>}
    </>
  );
}
