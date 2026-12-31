export interface Movie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number | null;
  vote_count: number;
  genre_ids: number[];
  preview?: boolean;
}

export interface MovieDetails extends Movie {
  runtime?: number | null;
  genres?: Array<{ id: number; name: string }>;
  tagline?: string;
  status?: string;
}

export interface MoviePage {
  movies: Movie[];
  totalPages: number;
}

export type View = 'popular' | 'search' | 'watchlist';
