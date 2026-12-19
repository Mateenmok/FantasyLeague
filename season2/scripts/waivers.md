# Season 2 Waivers

Season 2 uses the `season2_waivers` schema in the linked league database. The public site reads one snapshot through `read_season2_waivers`. The public title code selects a card. It grants no write permissions.

## Scheduling a window

Only a database administrator can schedule pickups in this release. The schedule starts empty. Use the Supabase SQL editor with an administrator connection. Set the intended week and both times together with explicit time zones. This example opens the current week for one hour.

```sql
update season2_waivers.settings
set start_at = now(), end_at = now() + interval '1 hour'
where singleton;
```

To close early or clear a scheduled window, use the following statement.

```sql
update season2_waivers.settings
set start_at = null, end_at = null
where singleton;
```

Opening another window in the same week preserves pickup usage. Set `current_week` to the next week only when the league advances. The settings row also holds `point_cap` and `roster_cap`. A team gets one pickup per week by default. A row in `weekly_usage` can override that limit. Standalone drops are free. An add with a drop uses one pickup.

## Manager access

No manager credentials ship with the site. A team without a credential can browse only, even during an open window. When onboarding a team, use its stable trainer ID from `trainers.js` as the database team ID. Supply the manager with a unique random code generated from at least 32 random bytes, encoded as hex. Use a private channel. Store only the SHA-256 digest of the exact UTF-8 code text in `teams.manager_hash` as bytea. Set the field to null to revoke access. Keep credentials out of migrations, the site and logs.

Register each chosen mascot explicitly with `is_mascot = true` in slot 1. An ordinary pickup into an empty roster does not become a mascot. The server checks team authorization, schedule, ownership, the weekly allowance and both caps in a single transaction. Dondozo's price is recomputed on the resulting roster.

## Pool and tests

The point rows in `waivers-data.cjs` come from the Season 2 point sheet. Each draft ID owns its eligible, battle-only and Mega forms. Use the two optional event snapshots described in that script to cross-check against the original sources. The details generator uses the same Showdown revision as the Champions calculator. The initial price seed is an applied migration. Future price changes need a new migration.

From the repository root with Node 24, run the following checks. For the last command, use a local installation of PGlite or set `PGLITE_PATH` to its absolute module path.

```sh
node season2/scripts/waivers-data.cjs --check
node season2/scripts/seed-waivers.cjs --check
node season2/scripts/test-waiver-grid.cjs
node season2/scripts/test-waiver-rpc.cjs
```
