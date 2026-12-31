// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { getMovieDetails, getPopularMovies, searchMovies } from './lib/tmdb';
import type { Movie, MoviePage } from './types';

// Each test chooses between live mode (true) and preview mode (false).
const tmdb = vi.hoisted(() => ({ hasKey: true }));

vi.mock('./lib/tmdb', () => ({
  get hasTmdbKey() {
    return tmdb.hasKey;
  },
  posterUrl: () => null,
  movieFromDetails: (details: unknown) => details,
  getPopularMovies: vi.fn(),
  searchMovies: vi.fn(),
  getMovieDetails: vi.fn(),
}));

const WATCHLIST_KEY = 'reel-index-watchlist';

function movie(id: number, title: string, overview = 'An overview.'): Movie {
  return {
    id,
    title,
    overview,
    poster_path: null,
    backdrop_path: null,
    release_date: '2020-01-01',
    vote_average: 7,
    vote_count: 1,
    genre_ids: [],
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const titles = () => Array.from(document.querySelectorAll('.movie-title'), (node) => node.textContent);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

async function search(term: string) {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: term } });
  await act(async () => {
    fireEvent.submit(screen.getByRole('search'));
  });
}

async function renderApp() {
  await act(async () => {
    render(<App />);
  });
}

beforeAll(() => {
  // jsdom does not implement the dialog methods.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

beforeEach(() => {
  tmdb.hasKey = true;
  window.localStorage.clear();
  vi.mocked(getPopularMovies).mockReset().mockResolvedValue({ movies: [movie(1, 'Popular One')], totalPages: 1 });
  vi.mocked(searchMovies).mockReset().mockResolvedValue({ movies: [movie(2, 'Search Hit')], totalPages: 1 });
  vi.mocked(getMovieDetails).mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('bug 1: resetting the watchlist', () => {
  it('does not offer a reset after a failed save', async () => {
    window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify([movie(3, 'Saved Film')]));
    await renderApp();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota full');
    });

    click(/^Add Popular One/);

    expect(screen.getByRole('alert').textContent).toContain('quota full');
    expect(screen.queryByRole('button', { name: 'Reset local list' })).toBeNull();
  });

  it('asks before resetting a damaged list', async () => {
    window.localStorage.setItem(WATCHLIST_KEY, 'not json');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await renderApp();

    click('Reset local list');
    expect(window.localStorage.getItem(WATCHLIST_KEY)).toBe('not json');

    confirm.mockReturnValue(true);
    click('Reset local list');
    expect(window.localStorage.getItem(WATCHLIST_KEY)).toBeNull();
  });

  it('does not overwrite a damaged list when a film is saved', async () => {
    window.localStorage.setItem(WATCHLIST_KEY, 'not json');
    await renderApp();

    click(/^Add Popular One/);

    expect(window.localStorage.getItem(WATCHLIST_KEY)).toBe('not json');
  });
});

it('bug 2: a late search result does not appear under popular films', async () => {
  const pending = deferred<MoviePage>();
  vi.mocked(searchMovies).mockReturnValue(pending.promise);
  await renderApp();

  await search('hit');
  await act(async () => click('Popular'));
  await act(async () => pending.resolve({ movies: [movie(2, 'Search Hit')], totalPages: 1 }));

  expect(titles()).toEqual(['Popular One']);
});

it('bug 3: the watchlist does not stay loading', async () => {
  const pending = deferred<MoviePage>();
  vi.mocked(getPopularMovies).mockReturnValue(pending.promise);
  await renderApp();

  fireEvent.click(screen.getAllByRole('button', { name: /^Watchlist/ })[0]);
  await act(async () => pending.resolve({ movies: [movie(1, 'Popular One')], totalPages: 1 }));

  expect(document.querySelectorAll('.loading-row')).toHaveLength(0);
});

it('bug 4: the retry button requests popular films again', async () => {
  vi.mocked(getPopularMovies).mockRejectedValueOnce(new Error('boom'));
  await renderApp();

  await act(async () => click('Try popular films again'));

  expect(titles()).toEqual(['Popular One']);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('bug 5: preview mode restores every popular title after a search', async () => {
  tmdb.hasKey = false;
  await renderApp();
  const all = titles();

  await search('quiet');
  expect(titles()).toEqual(['The Quiet Between']);
  click('Popular');

  expect(titles()).toEqual(all);
});

it('bug 6: a film with an empty description shows a fallback', async () => {
  vi.mocked(getPopularMovies).mockResolvedValue({ movies: [movie(1, 'Popular One', '')], totalPages: 1 });
  vi.mocked(getMovieDetails).mockResolvedValue(movie(1, 'Popular One', ''));
  await renderApp();

  await act(async () => {
    fireEvent.click(document.querySelector('.movie-link')!);
  });

  expect(document.querySelector('.detail-overview')?.textContent).toBe('No overview is available for this film.');
});

it('load more adds the next page without repeating films', async () => {
  vi.mocked(getPopularMovies)
    .mockResolvedValueOnce({ movies: [movie(1, 'Popular One')], totalPages: 2 })
    .mockResolvedValueOnce({ movies: [movie(1, 'Popular One'), movie(3, 'Popular Three')], totalPages: 2 });
  await renderApp();

  await act(async () => click('Load more'));

  expect(titles()).toEqual(['Popular One', 'Popular Three']);
  expect(getPopularMovies).toHaveBeenLastCalledWith(2);
  expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
});

it('a failed load more keeps the films already shown', async () => {
  vi.mocked(getPopularMovies)
    .mockResolvedValueOnce({ movies: [movie(1, 'Popular One')], totalPages: 2 })
    .mockRejectedValueOnce(new Error('boom'));
  await renderApp();

  await act(async () => click('Load more'));

  expect(titles()).toEqual(['Popular One']);
  expect(screen.getByRole('alert').textContent).toBe('boom');
  expect(screen.getByRole('button', { name: 'Load more' })).toBeTruthy();
});

it('a late load more does not add films to a newer search', async () => {
  const pending = deferred<MoviePage>();
  vi.mocked(searchMovies)
    .mockResolvedValueOnce({ movies: [movie(2, 'First')], totalPages: 2 })
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce({ movies: [movie(4, 'Second')], totalPages: 1 });
  await renderApp();

  await search('first');
  click('Load more');
  await search('second');
  await act(async () => pending.resolve({ movies: [movie(5, 'Old page two')], totalPages: 2 }));

  expect(titles()).toEqual(['Second']);
});
