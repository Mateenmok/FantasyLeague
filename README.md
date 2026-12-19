# PokéLeague

- `season1/` contains the current website, assets, scripts and Supabase project. League History still displays the Season 0 honors. Keep the full migration history so a new database can replay it in order.
- `season2/landing/` supplies the Corporate Clash homepage. The other Season 2 files stay outside the live site.

Run Season 1 scripts and Supabase commands from `season1/`. For a local preview from the repository root, run `sh build.sh && python3 -m http.server 8000 --bind 127.0.0.1 --directory public` and open [localhost:8000](http://localhost:8000/).

Vercel runs `build.sh` to copy the league pages and browser assets into `public/` and replace the original index with the Season 2 title screen. Existing page URLs and access codes stay the same.
