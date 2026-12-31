import { useEffect, useRef } from 'react';
import { movieFromDetails } from '../lib/tmdb';
import type { Movie, MovieDetails } from '../types';
import { Icon } from './Icon';
import { MoviePoster } from './MoviePoster';

interface Props {
  movie: Movie | null;
  details: MovieDetails | null;
  loading: boolean;
  error: string | null;
  saved: boolean;
  onToggle: (movie: Movie) => void;
  onClose: () => void;
}

export function MovieDialog({ movie, details, loading, error, saved, onToggle, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (movie && !dialog.open) dialog.showModal();
    if (!movie && dialog.open) dialog.close();
  }, [movie]);

  return (
    <dialog
      ref={dialogRef}
      className="detail-dialog"
      aria-labelledby="detail-title"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      {movie && (
        <article className="detail-content">
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Close film details">
            <Icon name="close" />
          </button>
          <div className="detail-art">
            <MoviePoster movie={movie} large />
            <span className="detail-art__shade" />
            <span className="detail-art__index">REEL INDEX <i /> {movie.preview ? 'SAMPLE' : 'FILM FILE'}</span>
          </div>
          <div className="detail-copy">
            <p className="detail-kicker">{movie.preview ? 'ILLUSTRATIVE PREVIEW' : 'FILM DETAILS'}</p>
            <h2 id="detail-title">{details?.title ?? movie.title}</h2>
            <div className="detail-facts">
              {(details?.release_date ?? movie.release_date) && <span>{(details?.release_date ?? movie.release_date).slice(0, 4)}</span>}
              {details?.runtime ? <span>{details.runtime} min</span> : null}
              {(details?.genres?.length ?? 0) > 0 && <span>{details?.genres?.map((genre) => genre.name).join(' · ')}</span>}
              {!movie.preview && movie.vote_average !== null && <span className="rating-value"><span className="rating-lamp" />{movie.vote_average.toFixed(1)} TMDB</span>}
            </div>
            {loading && <p className="detail-status">Reading the film file…</p>}
            {error && <p className="detail-error" role="alert">{error}</p>}
            <p className="detail-overview">
              {details?.overview || movie.overview || 'No overview is available for this film.'}
            </p>
            {movie.preview && <p className="sample-disclaimer">Fictional title and synopsis for interface preview only. Not TMDB data.</p>}
            <button
              type="button"
              className={`detail-save${saved ? ' is-saved' : ''}`}
              onClick={() => onToggle(details ? movieFromDetails(details) : movie)}
            >
              <Icon name="bookmark" />
              {saved ? 'Remove from watchlist' : 'Save to watchlist'}
            </button>
          </div>
        </article>
      )}
    </dialog>
  );
}
