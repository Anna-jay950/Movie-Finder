import { useState } from 'react';
import { posterUrl } from '../lib/tmdb';
import type { Movie } from '../types';

export function MoviePoster({ movie, index = 0, large = false }: { movie: Movie; index?: number; large?: boolean }) {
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
