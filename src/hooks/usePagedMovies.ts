import { useRef, useState } from 'react';
import { getErrorMessage } from '../lib/errors';
import type { Movie, MoviePage } from '../types';

// TMDB rejects page numbers above this.
const LAST_PAGE = 500;

type FetchPage = (page: number) => Promise<MoviePage>;

export function usePagedMovies(initialMovies: Movie[], initialLoading: boolean) {
  const [movies, setMovies] = useState(initialMovies);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(initialLoading);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const requestId = useRef(0);
  const fetchPage = useRef<FetchPage | null>(null);

  // Starts a new list. Responses to earlier requests are ignored from here on.
  async function start(fetcher: FetchPage) {
    const id = ++requestId.current;
    fetchPage.current = fetcher;
    setMovies([]);
    setPage(1);
    setTotalPages(1);
    setError(null);
    setMoreError(null);
    setLoading(true);
    setLoadingMore(false);
    try {
      const result = await fetcher(1);
      if (id !== requestId.current) return;
      setMovies(result.movies);
      setTotalPages(result.totalPages);
    } catch (caught) {
      if (id === requestId.current) setError(getErrorMessage(caught));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  async function loadMore() {
    if (!fetchPage.current || loading || loadingMore) return;
    const id = requestId.current;
    setMoreError(null);
    setLoadingMore(true);
    try {
      const result = await fetchPage.current(page + 1);
      if (id !== requestId.current) return;
      // TMDB can repeat a film on a later page when rankings shift.
      setMovies((current) => {
        const seen = new Set(current.map((movie) => movie.id));
        return [...current, ...result.movies.filter((movie) => !seen.has(movie.id))];
      });
      setPage(page + 1);
      setTotalPages(result.totalPages);
    } catch (caught) {
      if (id === requestId.current) setMoreError(getErrorMessage(caught));
    } finally {
      if (id === requestId.current) setLoadingMore(false);
    }
  }

  const hasMore = page < Math.min(totalPages, LAST_PAGE);
  return { movies, loading, loadingMore, error, moreError, hasMore, start, loadMore };
}
