import { useEffect, useState } from 'react';
import { getErrorMessage } from '../lib/errors';
import { getMovieDetails, hasTmdbKey } from '../lib/tmdb';
import type { Movie, MovieDetails } from '../types';

export function useMovieDetails(selectedMovie: Movie | null) {
  const [details, setDetails] = useState<MovieDetails | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    if (!selectedMovie || selectedMovie.preview || !hasTmdbKey) {
      setDetails(null);
      setDetailsError(null);
      setDetailsLoading(false);
      return;
    }

    let active = true;
    setDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    getMovieDetails(selectedMovie.id)
      .then((movieDetails) => {
        if (active) setDetails(movieDetails);
      })
      .catch((error: unknown) => {
        if (active) setDetailsError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMovie]);

  // Ignore details left over from the previously opened film.
  const current = details && details.id === selectedMovie?.id ? details : null;
  return { details: current, error: detailsError, loading: detailsLoading };
}
