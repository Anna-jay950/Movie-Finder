import type { Movie, MovieDetails, MoviePage } from '../types';

const API_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';
const API_KEY = import.meta.env.VITE_TMDB_API_KEY?.trim();

interface MovieResponse {
  results: Movie[];
  total_results: number;
  total_pages: number;
}

interface TmdbErrorResponse {
  status_message?: string;
}

export const hasTmdbKey = Boolean(API_KEY);

export function posterUrl(path: string | null, size: 'w342' | 'w500' = 'w342') {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

async function request<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  if (!API_KEY) {
    throw new Error('Add your TMDB API key to .env.local to load live movie data.');
  }

  const search = new URLSearchParams({ api_key: API_KEY, ...params });
  const response = await fetch(`${API_BASE}${path}?${search}`);

  if (!response.ok) {
    let message = `TMDB request failed (${response.status}).`;
    try {
      const body = (await response.json()) as TmdbErrorResponse;
      if (body.status_message) message = body.status_message;
    } catch {
      // The HTTP status remains useful when the response is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export async function getPopularMovies(page = 1): Promise<MoviePage> {
  const response = await request<MovieResponse>('/movie/popular', {
    language: 'en-US',
    page: String(page),
  });
  return { movies: response.results, totalPages: response.total_pages };
}

export async function searchMovies(query: string, page = 1): Promise<MoviePage> {
  const response = await request<MovieResponse>('/search/movie', {
    query,
    include_adult: 'false',
    language: 'en-US',
    page: String(page),
  });
  return { movies: response.results, totalPages: response.total_pages };
}

export function getMovieDetails(id: number) {
  return request<MovieDetails>(`/movie/${id}`, { language: 'en-US' });
}

export function movieFromDetails(details: MovieDetails): Movie {
  return {
    id: details.id,
    title: details.title,
    overview: details.overview,
    poster_path: details.poster_path,
    backdrop_path: details.backdrop_path,
    release_date: details.release_date,
    vote_average: details.vote_average,
    vote_count: details.vote_count,
    genre_ids: details.genres?.map((genre) => genre.id) ?? details.genre_ids,
    preview: details.preview,
  };
}
