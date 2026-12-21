---
version: 1
slug: "index"
primary_target: "src/App.tsx"
related_targets: ["index.html","src/App.tsx","src/App.css"]
---

# Surface: movie finder

Mode: Operate.

Audience: Anyone choosing and organizing movies.
Task: find a film, inspect its details, and save it to a personal watchlist.

Composition: Split-flap film index. Use a dark steel-framed program with a highly legible, fixed-column movie list. The header names the app and carries the current view; a visible search action and Popular, Search, and Watchlist views lead into the rows. Movie titles are always plain text; amber lamps mark rating, saved state, and focus rather than implying schedules. Details open as an accessible panel and retain the save action.

Path: browse popular titles or search TMDB, inspect details, save, then retrieve or remove the film from the browser-local watchlist.

Constraints: React + TypeScript; TMDB API v3 key supplied in local `.env.local`, never committed. Browser-only `localStorage`, no account or backend. Attribute TMDB. Without a key, show a clear setup state; do not imply sample content is live.

Direction contract: Thesis: a legible, memorable movie index replaces generic poster cards. Own-world: matte black, fixed-cell rows, brushed-steel rules, warm amber state lamps; posters remain true TMDB artwork. Story: find, inspect, and save, then return to the saved titles. First viewport: compact brand and view switcher above a strong title and search field, then a fixed-column popular index. Form: split-flap concourse board, challenger 1, seed `a88c7a01`.

Open decisions: provide a valid TMDB API key locally before live movie data can load.
