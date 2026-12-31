import { useMemo, useState } from 'react';
import { getErrorMessage } from '../lib/errors';
import type { Movie } from '../types';

const WATCHLIST_KEY = 'reel-index-watchlist';

function isMovie(value: unknown): value is Movie {
  if (!value || typeof value !== 'object') return false;
  const movie = value as Partial<Movie>;
  return (
    typeof movie.id === 'number' &&
    typeof movie.title === 'string' &&
    typeof movie.overview === 'string' &&
    (typeof movie.poster_path === 'string' || movie.poster_path === null) &&
    (typeof movie.backdrop_path === 'string' || movie.backdrop_path === null) &&
    typeof movie.release_date === 'string' &&
    (typeof movie.vote_average === 'number' || movie.vote_average === null) &&
    typeof movie.vote_count === 'number' &&
    Array.isArray(movie.genre_ids)
  );
}

function readWatchlist(): { movies: Movie[]; error: string | null; damaged: boolean } {
  let stored: string | null;
  try {
    stored = window.localStorage.getItem(WATCHLIST_KEY);
  } catch (error) {
    return {
      movies: [],
      error:
        error instanceof Error
          ? `Your saved list is unavailable: ${error.message}`
          : 'Your saved list is unavailable in this browser.',
      damaged: false,
    };
  }
  if (!stored) return { movies: [], error: null, damaged: false };
  try {
    const parsed: unknown = JSON.parse(stored);
    if (Array.isArray(parsed) && parsed.every(isMovie)) return { movies: parsed, error: null, damaged: false };
  } catch {
    // Text that is not JSON is damaged data, handled below.
  }
  return {
    movies: [],
    error: 'Your saved list could not be read. Reset the damaged local list to keep saving films.',
    damaged: true,
  };
}

export function useWatchlist() {
  const [initial] = useState(readWatchlist);
  const [watchlist, setWatchlist] = useState<Movie[]>(initial.movies);
  const [damaged, setWatchlistDamaged] = useState(initial.damaged);
  const [error, setWatchlistError] = useState<string | null>(initial.error);
  const [announcement, setAnnouncement] = useState('');
  const savedIds = useMemo(() => new Set(watchlist.map((movie) => movie.id)), [watchlist]);

  function updateWatchlist(movie: Movie) {
    // Saving would overwrite the damaged data without asking.
    if (damaged) return;
    const next = savedIds.has(movie.id)
      ? watchlist.filter((saved) => saved.id !== movie.id)
      : [movie, ...watchlist];
    try {
      window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
      setWatchlist(next);
      setWatchlistError(null);
      setAnnouncement(
        savedIds.has(movie.id)
          ? `${movie.title} removed from your watchlist.`
          : `${movie.title} saved to your watchlist.`,
      );
    } catch (error) {
      setWatchlistError(
        error instanceof Error
          ? `Your change could not be saved: ${error.message}`
          : 'Your change could not be saved in this browser.',
      );
    }
  }

  function resetDamagedWatchlist() {
    if (!window.confirm('Reset your saved list? This permanently deletes the damaged data.')) return;
    try {
      window.localStorage.removeItem(WATCHLIST_KEY);
      setWatchlist([]);
      setWatchlistDamaged(false);
      setWatchlistError(null);
      setAnnouncement('Local watchlist reset.');
    } catch (error) {
      setWatchlistError(getErrorMessage(error));
    }
  }

  return { watchlist, savedIds, damaged, error, announcement, toggle: updateWatchlist, reset: resetDamagedWatchlist };
}
