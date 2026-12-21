# Reel Index

A React + TypeScript movie finder with TMDB popular titles, title search, movie details, and a browser-local watchlist.

## Requirements

- Node.js 20.19+ (or 22.12+)
- A TMDB API key

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Replace `your_tmdb_api_key` with your TMDB API key.
3. Install dependencies and start the dev server:

   ```sh
   npm install
   npm run dev
   ```

Without a key, the app opens in **Preview mode** with clearly labeled fictional sample titles. Search, details, and the watchlist can be tried without a live API connection. Add a key and restart the dev server to load TMDB data.

## TMDB key note

Vite exposes `VITE_` variables to browser code. The TMDB API key is therefore visible to visitors in a deployed client-side app; `.env.local` keeps it out of source control but does not make it secret. For a public production app, proxy TMDB requests through a server you control.

## Watchlist

Saved films are stored in this browser under `reel-index-watchlist`. They are not synced to other devices and are not sent to a backend.
