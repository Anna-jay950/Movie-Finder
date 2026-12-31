import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { demoMovies } from './data/demoMovies';
import { getMovieDetails, getPopularMovies, hasTmdbKey, movieFromDetails, posterUrl, searchMovies } from './lib/tmdb';
import type { Movie, MovieDetails, View } from './types';
import './App.css';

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

function Icon({ name }: { name: 'search' | 'bookmark' | 'close' | 'arrow' | 'film' }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  if (name === 'search') {
    return <svg viewBox="0 0 24 24" {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></svg>;
  }
  if (name === 'bookmark') {
    return <svg viewBox="0 0 24 24" {...common}><path d="M6.5 4.5h11v16l-5.5-3.8-5.5 3.8z" /></svg>;
  }
  if (name === 'close') {
    return <svg viewBox="0 0 24 24" {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  }
  if (name === 'arrow') {
    return <svg viewBox="0 0 24 24" {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  }
  return <svg viewBox="0 0 24 24" {...common}><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><path d="m8 5 4 14m4-14 4 14M4 10h16M4 14h16" /></svg>;
}

function MoviePoster({ movie, index = 0, large = false }: { movie: Movie; index?: number; large?: boolean }) {
  const src = posterUrl(movie.poster_path, large ? 'w500' : 'w342');
  const [imageFailed, setImageFailed] = useState(false);

  if (src && !imageFailed) {
    return (
      <img
        className={`movie-poster${large ? ' movie-poster--large' : ''}`}
        src={src}
        alt={`Poster for ${movie.title}`}
        loading="lazy"
        onError={() => setImageFailed(true)}
      />
    );
  }

  const artIndex = Math.abs(movie.id || index) % 6;
  return (
    <div
      className={`movie-poster poster-art poster-art--${artIndex}${large ? ' movie-poster--large' : ''}`}
      role="img"
      aria-label={`Illustrative artwork for ${movie.title}${movie.preview ? ' — preview title' : ''}`}
    >
      <span className="poster-art__orbit" />
      <span className="poster-art__line" />
      <span className="poster-art__title">{movie.title}</span>
      {movie.preview && <span className="poster-art__sample">SAMPLE</span>}
    </div>
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function App() {
  const [initialWatchlist] = useState(readWatchlist);
  const [view, setView] = useState<View>('popular');
  const [watchlistDamaged, setWatchlistDamaged] = useState(initialWatchlist.damaged);
  const [popularMovies, setPopularMovies] = useState<Movie[]>(hasTmdbKey ? [] : demoMovies);
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [popularAttempt, setPopularAttempt] = useState(0);
  const [watchlist, setWatchlist] = useState<Movie[]>(initialWatchlist.movies);
  const [watchlistError, setWatchlistError] = useState<string | null>(initialWatchlist.error);
  const [popularError, setPopularError] = useState<string | null>(null);
  const [searchApiError, setSearchApiError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [popularLoading, setPopularLoading] = useState(hasTmdbKey);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [details, setDetails] = useState<MovieDetails | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRequestId = useRef(0);

  useEffect(() => {
    if (view !== 'popular' || !hasTmdbKey) return;
    let active = true;
    setPopularLoading(true);
    setPopularError(null);
    getPopularMovies()
      .then((movies) => {
        if (active) setPopularMovies(movies);
      })
      .catch((error: unknown) => {
        if (active) setPopularError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setPopularLoading(false);
      });
    return () => {
      active = false;
    };
  }, [view, popularAttempt]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedMovie && !dialog.open) dialog.showModal();
    if (!selectedMovie && dialog.open) dialog.close();
  }, [selectedMovie]);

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

  const movies = view === 'watchlist' ? watchlist : view === 'search' ? searchResults : popularMovies;
  const loading = view === 'popular' ? popularLoading : view === 'search' && searchLoading;
  const apiError = view === 'popular' ? popularError : view === 'search' ? searchApiError : null;
  const isPreview = !hasTmdbKey;
  const savedIds = useMemo(() => new Set(watchlist.map((movie) => movie.id)), [watchlist]);

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) {
      setSearchError('Enter a film title to search.');
      return;
    }

    setSearchError(null);
    setSearchApiError(null);
    setActiveQuery(searchTerm);
    setView('search');

    if (!hasTmdbKey) {
      setSearchResults(
        demoMovies.filter((movie) => movie.title.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase())),
      );
      return;
    }

    const requestId = ++searchRequestId.current;
    setSearchLoading(true);
    try {
      const results = await searchMovies(searchTerm);
      if (requestId === searchRequestId.current) setSearchResults(results);
    } catch (error) {
      if (requestId === searchRequestId.current) setSearchApiError(getErrorMessage(error));
    } finally {
      if (requestId === searchRequestId.current) setSearchLoading(false);
    }
  }

  function showPopular() {
    setSearchError(null);
    setActiveQuery('');
    setView('popular');
  }

  // Bug 4: changing the attempt number makes the popular effect run again.
  function retryPopular() {
    showPopular();
    setPopularAttempt((attempt) => attempt + 1);
  }

  function updateWatchlist(movie: Movie) {
    // Saving would overwrite the damaged data without asking.
    if (watchlistDamaged) return;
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

  function openMovie(movie: Movie) {
    setDetails(null);
    setSelectedMovie(movie);
  }

  function closeMovie() {
    setSelectedMovie(null);
  }

  const sectionTitle =
    view === 'watchlist' ? 'Your watchlist' : view === 'search' ? 'Search results' : 'Popular films';
  const indexLabel = view === 'watchlist' ? 'SAVED INDEX' : view === 'search' ? 'TITLE SEARCH' : 'POPULAR INDEX';

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); showPopular(); }} aria-label="Reel Index home">
          <span className="brand-mark"><Icon name="film" /></span>
          <span className="brand-name">REEL<span>INDEX</span></span>
        </a>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={`nav-link${view !== 'watchlist' ? ' is-active' : ''}`} onClick={showPopular}>
            Discover
          </button>
          <button
            className={`nav-link nav-link--saved${view === 'watchlist' ? ' is-active' : ''}`}
            onClick={() => { setSearchError(null); setView('watchlist'); }}
          >
            Watchlist <span className="nav-count">{watchlist.length}</span>
          </button>
        </nav>
      </header>

      <main>
        {isPreview && (
          <div className="preview-notice" role="status">
            <span className="lamp lamp--amber" />
            <span><strong>Preview mode</strong> · These fictional sample titles are not from TMDB.</span>
            <a href="https://github.com/Anna-jay950/Movie-Finder#tmdb-key-note">Connect TMDB <Icon name="arrow" /></a>
          </div>
        )}

        <section className="intro" aria-labelledby="page-title">
          <div className="intro-copy">
            <p className="index-stamp"><span className="lamp lamp--green" /> THE FILM INDEX <span className="stamp-divider">/</span> {isPreview ? 'PREVIEW' : 'TMDB LIVE'}</p>
            <h1 id="page-title">{view === 'watchlist' ? <>Keep the ones<br />that stay with you.</> : <>Find a film.<br /><span>Keep it close.</span></>}</h1>
            <p className="intro-description">
              {view === 'watchlist'
                ? 'A personal list of films worth coming back to.'
                : 'A good film is closer than you think. Start with a title.'}
            </p>
          </div>
          <div className="intro-index" aria-hidden="true">
            <span className="intro-index__rule" />
            <span className="intro-index__number">{view === 'watchlist' ? '02' : view === 'search' ? '01' : '00'}</span>
            <span className="intro-index__caption">INDEX<br />NO.</span>
          </div>
        </section>

        <form className="search-form" onSubmit={submitSearch} role="search">
          <label className="search-icon" htmlFor="movie-search"><Icon name="search" /></label>
          <input
            id="movie-search"
            type="search"
            value={query}
            aria-label="Search film titles"
            onChange={(event) => { setQuery(event.target.value); setSearchError(null); }}
            placeholder="Search by film title"
            autoComplete="off"
            aria-describedby={searchError ? 'search-error' : undefined}
          />
          <button type="submit" className="search-submit"><span>Search index</span><Icon name="arrow" /></button>
        </form>
        {searchError && <p className="form-error" id="search-error">{searchError}</p>}

        <div className="index-toolbar">
          <div className="view-tabs" role="group" aria-label="Movie index">
            <button
              type="button"
              aria-pressed={view === 'popular'}
              className={view === 'popular' ? 'is-selected' : ''}
              onClick={showPopular}
            >
              Popular
            </button>
            <button
              type="button"
              aria-pressed={view === 'search'}
              className={view === 'search' ? 'is-selected' : ''}
              onClick={() => setView('search')}
              disabled={!activeQuery}
            >
              Search
            </button>
            <button
              type="button"
              aria-pressed={view === 'watchlist'}
              className={view === 'watchlist' ? 'is-selected' : ''}
              onClick={() => { setSearchError(null); setView('watchlist'); }}
            >
              Watchlist <span className="tab-count">{watchlist.length}</span>
            </button>
          </div>
          <p className="index-meta"><span className="lamp lamp--amber" /> {indexLabel}<span className="meta-divider">·</span> {loading ? 'UPDATING' : `${movies.length.toString().padStart(2, '0')} TITLES`}</p>
        </div>

        {watchlistError && (
          <div className="inline-error" role="alert">
            <span>{watchlistError}</span>
            {watchlistDamaged && <button type="button" onClick={resetDamagedWatchlist}>Reset local list</button>}
          </div>
        )}
        {apiError && (
          <div className="inline-error" role="alert">
            <span>{apiError}</span>
            {!hasTmdbKey && <a href="https://github.com/Anna-jay950/Movie-Finder#tmdb-key-note">View setup instructions</a>}
            {hasTmdbKey && <button type="button" onClick={retryPopular}>Try popular films again</button>}
          </div>
        )}

        <section className="movie-index" aria-labelledby="index-heading">
          <div className="table-heading">
            <h2 id="index-heading">{sectionTitle}</h2>
            {view === 'search' && activeQuery && <p>Showing titles for “{activeQuery}”</p>}
          </div>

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
                          <button className="movie-link" type="button" onClick={() => openMovie(movie)}>
                            <MoviePoster movie={movie} index={index} />
                            <span className="movie-copy">
                              <span className="movie-title">{movie.title}</span>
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
                            onClick={() => updateWatchlist(movie)}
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
                        {view === 'watchlist' && <button type="button" className="text-action" onClick={showPopular}>Browse popular films <Icon name="arrow" /></button>}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-brand" href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB <span>↗</span></a>
        <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <span className="footer-note">YOUR LIST STAYS IN THIS BROWSER</span>
      </footer>

      <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>

      <dialog
        ref={dialogRef}
        className="detail-dialog"
        aria-labelledby="detail-title"
        onClose={closeMovie}
        onCancel={(event) => {
          event.preventDefault();
          closeMovie();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            closeMovie();
          }
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeMovie();
        }}
      >
        {selectedMovie && (
          <article className="detail-content">
            <button className="dialog-close" type="button" onClick={closeMovie} aria-label="Close film details">
              <Icon name="close" />
            </button>
            <div className="detail-art">
              <MoviePoster movie={selectedMovie} large />
              <span className="detail-art__shade" />
              <span className="detail-art__index">REEL INDEX <i /> {selectedMovie.preview ? 'SAMPLE' : 'FILM FILE'}</span>
            </div>
            <div className="detail-copy">
              <p className="detail-kicker">{selectedMovie.preview ? 'ILLUSTRATIVE PREVIEW' : 'FILM DETAILS'}</p>
              <h2 id="detail-title">{details?.title ?? selectedMovie.title}</h2>
              <div className="detail-facts">
                {(details?.release_date ?? selectedMovie.release_date) && <span>{(details?.release_date ?? selectedMovie.release_date).slice(0, 4)}</span>}
                {details?.runtime ? <span>{details.runtime} min</span> : null}
                {(details?.genres?.length ?? 0) > 0 && <span>{details?.genres?.map((genre) => genre.name).join(' · ')}</span>}
                {!selectedMovie.preview && selectedMovie.vote_average !== null && <span className="rating-value"><span className="rating-lamp" />{selectedMovie.vote_average.toFixed(1)} TMDB</span>}
              </div>
              {detailsLoading && <p className="detail-status">Reading the film file…</p>}
              {detailsError && <p className="detail-error" role="alert">{detailsError}</p>}
              <p className="detail-overview">
                {details?.overview || selectedMovie.overview || 'No overview is available for this film.'}
              </p>
              {selectedMovie.preview && <p className="sample-disclaimer">Fictional title and synopsis for interface preview only. Not TMDB data.</p>}
              <button
                type="button"
                className={`detail-save${savedIds.has(selectedMovie.id) ? ' is-saved' : ''}`}
                onClick={() => updateWatchlist(details ? movieFromDetails(details) : selectedMovie)}
              >
                <Icon name="bookmark" />
                {savedIds.has(selectedMovie.id) ? 'Remove from watchlist' : 'Save to watchlist'}
              </button>
            </div>
          </article>
        )}
      </dialog>
    </div>
  );
}

export default App;
