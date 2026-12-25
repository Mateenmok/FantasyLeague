# PokéLeague

- `season1/` contains the current website, assets, scripts and Supabase project. League History still displays the Season 0 honors. Keep the full migration history so a new database can replay it in order.
- `season2/landing/` supplies the Blue Hour title screen. `season2/home/` supplies the Season 2 League Card at `/season2/`.

Run Season 1 scripts and Supabase commands from `season1/`. For a local preview from the repository root, run `sh build.sh && python3 -m http.server 8000 --bind 127.0.0.1 --directory public` and open [localhost:8000](http://localhost:8000/).

Vercel runs `build.sh` to copy the league pages and browser assets into `public/` and replace the original index with the Season 2 title screen. Existing page URLs and access codes stay the same.

## Season 2 cards

Edit `season2/home/trainers.js` and rerun `sh build.sh`. Each public profile has a stable ID, an uppercase card code, a sprite, company branding and season results. Leave unknown text or placements as `null`. The optional `achievements` field accepts a list of display names. Register the same ID in `season2_waivers.teams` for [Season 2 rosters](season2/scripts/waivers.md). No Season 1 roster is used.

These codes only select a public card in the current tab. Never put private credentials in the profile file or use the selection to authorize league actions. Reserve new codes against existing access routes, teams and guest names before release. The WORM reservation is in `season1/supabase/migrations/20261218220000_reserve_worm_access_code.sql`.

### Portrait artwork

Review backgrounds together in Executive Directory on desktop and mobile in both themes. Give each corporation a recognizable setting through its materials, camera angle and a distinctive prop. Vary the time of day, lighting and indoor or outdoor spaces across the gallery. Leave clear footing, contrast behind the separate sprite and room for the season label.

For an overlaid company sign, set `portraitRatio` to the artwork's width / height. Optional `portraitY` sets the vertical crop for both scene and sign and defaults to 50%.

The [Pokémon Showdown trainer sprites](https://play.pokemonshowdown.com/sprites/trainers/) include [Blaine](https://play.pokemonshowdown.com/sprites/trainers/blaine.png) for Pufferz, [Cynthia Masters](https://play.pokemonshowdown.com/sprites/trainers/cynthia-masters.png) by Brumirage for SHDWEMP, [Iris](https://play.pokemonshowdown.com/sprites/trainers/iris-gen5bw2.png) for FLAN, [Swimmer F (Gen 6)](https://play.pokemonshowdown.com/sprites/trainers/swimmerf-gen6.png) by kyledove for CHORIZO, [Benga](https://play.pokemonshowdown.com/sprites/trainers/benga.png) for FEAR, and [Kamado](https://play.pokemonshowdown.com/sprites/trainers/kamado.png) by kyledove for LETSNOT. Keep sprites intact and credit any listed artists when adding more trainers. The cards use the supplied corporate logos and Jersey 10 under the license in `season2/home/fonts/`.
