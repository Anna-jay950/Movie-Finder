import { useEffect, useState } from 'react';
import { demoMovies } from '../data/demoMovies';
import { getPopularMovies, hasTmdbKey, searchMovies } from '../lib/tmdb';
import type { Movie, View } from '../types';
import { usePagedMovies } from './usePagedMovies';

export function useMovies(view: View) {
  const popular = usePagedMovies(hasTmdbKey ? [] : demoMovies, hasTmdbKey);
  const results = usePagedMovies([], false);
  const [previewResults, setPreviewResults] = useState<Movie[]>([]);

  function loadPopular() {
    void popular.start(getPopularMovies);
  }

  // Loaded once, so pages added with "Load more" survive a change of view.
  useEffect(() => {
    if (hasTmdbKey) loadPopular();
  }, []);

  function search(searchTerm: string) {
    if (hasTmdbKey) {
      void results.start((page) => searchMovies(searchTerm, page));
      return;
    }
    const term = searchTerm.toLocaleLowerCase();
    setPreviewResults(demoMovies.filter((movie) => movie.title.toLocaleLowerCase().includes(term)));
  }

  const list = view === 'search' ? results : popular;
  const onScreen = view !== 'watchlist';

  return {
    movies: view === 'search' && !hasTmdbKey ? previewResults : list.movies,
    loading: onScreen && list.loading,
    error: onScreen ? list.error : null,
    moreError: onScreen ? list.moreError : null,
    hasMore: onScreen && list.hasMore,
    loadingMore: list.loadingMore,
    loadMore: () => void list.loadMore(),
    search,
    retry: () => {
      if (popular.error) loadPopular();
    },
  };
}
