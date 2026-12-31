import type { Movie, View } from '../types';
import { Icon } from './Icon';
import { MoviePoster } from './MoviePoster';

interface Props {
  view: View;
  movies: Movie[];
  loading: boolean;
  savedIds: Set<number>;
  onOpen: (movie: Movie) => void;
  onToggle: (movie: Movie) => void;
  onBrowse: () => void;
}

export function MovieTable({ view, movies, loading, savedIds, onOpen, onToggle, onBrowse }: Props) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col" className="column-number">NO.</th>
            <th scope="col" className="column-film">FILM</th>
            <th scope="col" className="column-year">YEAR</th>
            <th scope="col" className="column-rating">RATING</th>
            <th scope="col" className="column-save"><span className="visually-hidden">Watchlist action</span><Icon name="bookmark" /></th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 5 }, (_, index) => (
              <tr className="loading-row" key={`loading-${index}`} aria-hidden="true">
                <td className="column-number">{String(index + 1).padStart(2, '0')}</td>
                <td colSpan={4}><span className="loading-line" /></td>
              </tr>
            ))
          ) : movies.length > 0 ? (
            movies.map((movie, index) => {
              const saved = savedIds.has(movie.id);
              return (
                <tr key={movie.id}>
                  <td className="column-number">{String(index + 1).padStart(2, '0')}</td>
                  <td className="column-film">
                    <button className="movie-link" type="button" onClick={() => onOpen(movie)} aria-label={`View details for ${movie.title}${movie.release_date ? `, ${movie.release_date.slice(0, 4)}` : ''}`}>
                      <MoviePoster movie={movie} index={index} />
                      <span className="movie-copy">
                        <span className="movie-title">{movie.title}</span>
                        {!movie.preview && (
                          <span className="movie-meta">
                            {movie.release_date?.slice(0, 4) || '—'}
                            {movie.vote_average !== null && ` · ${movie.vote_average.toFixed(1)} rating`}
                          </span>
                        )}
                        <span className="movie-subtitle">{movie.preview ? 'Illustrative preview' : movie.overview || 'Open for film details'}</span>
                      </span>
                      <span className="row-arrow"><Icon name="arrow" /></span>
                    </button>
                  </td>
                  <td className="column-year">{movie.preview ? 'SAMPLE' : movie.release_date?.slice(0, 4) || '—'}</td>
                  <td className="column-rating">
                    {movie.preview || movie.vote_average === null ? <span className="rating-empty">—</span> : (
                      <span className="rating-value"><span className="rating-lamp" />{movie.vote_average.toFixed(1)}</span>
                    )}
                  </td>
                  <td className="column-save">
                    <button
                      type="button"
                      className={`save-button${saved ? ' is-saved' : ''}`}
                      onClick={() => onToggle(movie)}
                      aria-label={`${saved ? 'Remove' : 'Add'} ${movie.title} ${saved ? 'from' : 'to'} your watchlist`}
                      title={saved ? 'Remove from watchlist' : 'Add to watchlist'}
                    >
                      <Icon name="bookmark" />
                    </button>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr className="empty-row">
              <td colSpan={5}>
                <div className="empty-state">
                  <span className="empty-mark"><Icon name={view === 'watchlist' ? 'bookmark' : 'search'} /></span>
                  <h3>{view === 'watchlist' ? 'Nothing saved just yet.' : view === 'search' ? 'No titles found.' : 'The index is quiet.'}</h3>
                  <p>
                    {view === 'watchlist'
                      ? 'Open a film you like and save it here for later.'
                      : view === 'search'
                        ? 'Try another title or check the spelling.'
                        : 'Search for a film title to find your next watch.'}
                  </p>
                  {view === 'watchlist' && <button type="button" className="text-action" onClick={onBrowse}>Browse popular films <Icon name="arrow" /></button>}
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
