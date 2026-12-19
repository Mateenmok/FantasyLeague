# PokéLeague

- `season1/` contains the current website, assets, scripts and Supabase project. League History still displays the Season 0 honors. Keep the full migration history so a new database can replay it in order.
- `season2/` is reserved for the next season. Its contents stay outside the live site.

Run Season 1 scripts and Supabase commands from `season1/`. For a local preview from the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory season1` and open [localhost:8000](http://localhost:8000/).

Vercel copies the Season 1 HTML and browser assets into `public/` at build time. This keeps existing page URLs intact and leaves tests, database files and future seasons out of the deployment.
