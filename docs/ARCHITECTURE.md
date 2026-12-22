# Core Dump architecture

## Shape

One Next.js 16 app (App Router) on Vercel. UI pages are client components that call JSON routes under `app/api`. Postgres (Neon) via Drizzle. Optional Claude validator. Vercel Cron calls the rollover at 00:00 UTC.

```
browser ──► /api/today ─┐
            /api/start  │   src/lib/today.ts
            /api/dive ──┼─► src/engine (pure)  ◄── src/db/queries/engine-ctx.ts (db + Claude, injected)
            /api/surface│   src/db/queries/dive.ts (transactions)
            /api/suggest│   src/db/queries/results.ts
            /api/results/[date], /api/stats, /api/archive, /api/practice/[date]
            /api/admin/review (Bearer ADMIN_TOKEN), /api/cron/rollover (Bearer CRON_SECRET)
```

## Folders

- `src/config` — `game.ts` (every tunable number), `models.ts`, `env.ts` (server-only secrets)
- `src/contracts` — Zod: `prompt.ts` (prompt files), `api.ts` (every request/response)
- `src/engine` — `normalize`, `protected-tokens`, `fuzzy`, `aliases`, `autocorrect`, `moderation`, `rarity`, `validate-llm`, `pipeline`
- `src/db` — `schema.ts`, `client.ts`, `queries/` (content sync, dive transactions, results/stats, rollover, admin)
- `src/game` — day math, schedule, streaks, share text, distribution maths
- `src/player/cookie.ts` — signed anonymous `bm_pid` cookie (HMAC-SHA256)
- `src/world` — the pixel world: `palette`, `sprites`, `glyphs`/`font` (the bitmap font), `text` (background words), `layout` (where zones start, screen scale), `paint` (the five zones and the torn seams between them), `World` (camera, bug and its trail), `Sprite` (sprites in the DOM)
- `src/audio` — Web Audio chip sounds
- `src/components` — UI pieces; `app/**/page.tsx` — screens
- `content/` — prompt bank (`prompts/*.json`, bundled to `bank.generated.json`), global aliases, schedule overrides
- `scripts/` — build-bank, migrate, seed-prompts, check-content, simulate-day, build-schedule, generate-priors

Code names from the first draft survive in the engine and database: a run is a `dive`, the easter egg is the `pearl`, a skip is `surfaced`.

## A run, end to end

1. `GET /api/today` ensures the day exists (6 prompts from the schedule, prompt content synced into the db), expires a running clock if the player left, and returns progress. Only already-answered prompts and the running prompt have their text.
2. `POST /api/start {slot}` starts the 20 s clock (`dive_results.slot_started_at`) and returns the text and deadline.
3. `POST /api/dive {slot, text}`:
   - lock check (current slot, clock running, not past deadline + grace; late → surfaced as timeout), cooldown (5 invalid tries → 10 s),
   - engine `processDive`: guard → normalize → exact/alias (prompt, then global) → verdict cache → autocorrect (Damerau-Levenshtein by length, ties by Jaro-Winkler then Double Metaphone) → Claude (only with a key; 4 s timeout; Zod-validated JSON; every verdict cached; errors never cached),
   - `commitValid` in one transaction: lock the player's `dive_results` row, insert the answer (unique per player/date/slot), upsert `answer_counts` (+1), upsert `slot_totals` (+1), score, add depth, clear the clock, update the streak on the 6th prompt.
4. After slot 6 the client goes to `/results/<date>`.

## Scoring

`s = (c + K·p) / (N + K)`, K = 100, where c and N leave out the player being scored; `points = clamp(round(-11·log2 s), 1, 100)`; depth = points × 18 bytes. Pearl always 100. Tier from `s` (common ≥ 25 %, uncommon ≥ 10 %, rare ≥ 3 %, deep ≥ 1 %, unique below). Zones: Desktop, Editor from 2,000, Terminal from 4,000, Memory from 6,500, Raw bits from 9,000.

Until 20 people finish a day, `src/game/projection.ts` works out an estimated curve from the priors and the results say so (`estimated: true`).

## Rollover

`finalizeDay(date)` recomputes every answer's `points_final`/`tier_final` from the final counts, each player's `depth_final_m`/`zone_final`, streaks for finished dives, and marks the dive final. It's a pure recomputation, so it is idempotent.

## Without an Anthropic key

`getValidator()` returns null; the pipeline rejects anything that isn't curated, aliased or within autocorrect distance. Nothing else changes.
