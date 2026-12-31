import { useState, type FormEvent } from 'react';
import { Icon } from './components/Icon';
import { MovieDialog } from './components/MovieDialog';
import { MovieTable } from './components/MovieTable';
import { SearchForm } from './components/SearchForm';
import { useMovieDetails } from './hooks/useMovieDetails';
import { useMovies } from './hooks/useMovies';
import { useWatchlist } from './hooks/useWatchlist';
import { hasTmdbKey } from './lib/tmdb';
import type { Movie, View } from './types';
import './App.css';

function App() {
  const [view, setView] = useState<View>('popular');
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const saved = useWatchlist();
  const { watchlist, savedIds, toggle } = saved;
  const catalog = useMovies(view);
  const details = useMovieDetails(selectedMovie);

  const movies = view === 'watchlist' ? watchlist : catalog.movies;
  const { loading, error: apiError } = catalog;
  const isPreview = !hasTmdbKey;

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) {
      setSearchError('Enter a film title to search.');
      return;
    }
    setSearchError(null);
    setActiveQuery(searchTerm);
    setView('search');
    void catalog.search(searchTerm);
  }

  function showPopular() {
    setSearchError(null);
    setActiveQuery('');
    setView('popular');
  }

  function retryPopular() {
    showPopular();
    catalog.retry();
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

        <SearchForm
          query={query}
          error={searchError}
          onChange={(value) => { setQuery(value); setSearchError(null); }}
          onSubmit={submitSearch}
        />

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

        {saved.error && (
          <div className="inline-error" role="alert">
            <span>{saved.error}</span>
            {saved.damaged && <button type="button" onClick={saved.reset}>Reset local list</button>}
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

          <MovieTable
            view={view}
            movies={movies}
            loading={loading}
            savedIds={savedIds}
            onOpen={setSelectedMovie}
            onToggle={toggle}
            onBrowse={showPopular}
          />
          {catalog.moreError && (
            <p className="load-more-error" role="alert">{catalog.moreError}</p>
          )}
          {catalog.hasMore && !loading && (
            <button type="button" className="load-more" onClick={catalog.loadMore} disabled={catalog.loadingMore}>
              {catalog.loadingMore ? 'Loading…' : 'Load more'}
            </button>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-brand" href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB <span>↗</span></a>
        <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <span className="footer-note">YOUR LIST STAYS IN THIS BROWSER</span>
      </footer>

      <p className="visually-hidden" role="status" aria-live="polite">{saved.announcement}</p>

      <MovieDialog
        movie={selectedMovie}
        details={details.details}
        loading={details.loading}
        error={details.error}
        saved={selectedMovie !== null && savedIds.has(selectedMovie.id)}
        onToggle={toggle}
        onClose={() => setSelectedMovie(null)}
      />
    </div>
  );
}

export default App;
