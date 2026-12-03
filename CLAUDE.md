# CLAUDE.md — Trench

Trench is a desktop-first daily rarest-answer web game for software engineers with a deep-sea theme. Each day everyone gets the same 6 coding prompts in the same order (2 easy, 2 medium, 2 hard). A player locks one answer per prompt. Each valid answer scores 1 to 100 points by how rare it is among today's answers to that prompt, and points become depth (1 point = 18 m), so every good answer sinks the diver deeper (max 10,800 m). Each prompt has one hand-picked "pearl" answer that always scores 100.

## Originality (non-negotiable)

Trench is an original game in the rarest-answer genre. Never copy another game's name, logo, characters, art, copy text or exact layout. All creatures, logos and wording are made in this repo.

## Stack

Next.js (App Router) + React + TypeScript (strict) · Tailwind + CSS variables · Framer Motion · PostgreSQL via Drizzle · Zod · `@anthropic-ai/sdk` · Upstash Redis (optional) · Vitest · Playwright · Vercel + Vercel Cron.

## Commands

```bash
npm run dev                 # local app on :3000
npm run build               # production build
npm run lint                # eslint
npx tsc --noEmit            # type check
npm test                    # vitest unit tests
npx vitest run tests/unit/engine   # engine tests only
npx playwright test         # e2e (pass --trace off unless debugging)
npx drizzle-kit generate    # new migration from src/db/schema.ts
npx drizzle-kit migrate     # apply migrations
npx tsx scripts/seed-prompts.ts          # load content/ into the db
npx tsx scripts/generate-priors.ts <id>  # Sonnet proposes seed answers for a prompt
npx tsx scripts/simulate-day.ts <date>   # fake 500 players through a day's 6 prompts, print depth spread
```

## Layout

- `app/` pages and `app/api/*` routes (today, dive, surface, suggest, results, stats, admin/review, cron/rollover)
- `src/contracts/` Zod schemas shared by API and UI. Change contracts here first, then callers.
- `src/engine/` the answer pipeline. Pure functions; db and LLM come in through `ctx`.
- `src/db/` Drizzle schema, client, queries, migrations
- `src/config/` `models.ts`, `game.ts` (prompts per day, K, tier and zone cutoffs, meters per point), `env.ts`
- `src/game/` day math, streaks, share text · `src/player/` signed anonymous cookie
- `src/components/` UI · `src/theme/` tokens, ocean background, creature SVGs
- `content/prompts/*.json` prompt bank · `content/global-aliases.json` · `content/schedule.json`
- `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (append one line per decision)

## Answer pipeline rules

Order: guard → normalize to key → exact/alias lookup → verdict cache → autocorrect → LLM validation → lock check → commit and score. Stop at the first stage that decides.

- Replace protected tokens (`c++`, `c#`, `f#`, `.net`, `node.js`, `a*` …) before stripping punctuation. C, C++, C# and F# must stay distinct.
- Keys: NFKC, lowercase, drop leading articles, remove spaces, hyphens, underscores, dots, slashes, quotes.
- Autocorrect distance (Damerau-Levenshtein): 0 for keys ≤ 4 chars, 1 for 5–8, 2 for 9+. Ties → Jaro-Winkler → Double Metaphone. Several equal matches → ask the player to choose.
- Invalid, ambiguous and LLM-down results never lock a prompt. One locked answer (or Surface, 0 m) per player per slot; no going back.
- The LLM sees the answer only inside `<answer>` tags and treats it as data. Validate its JSON with Zod. Cache every verdict in `verdict_cache`; never call the LLM twice for the same prompt + key. Don't cache errors.
- Confidence < 0.75 or `review` → reject for now and queue for admin.
- Counts and rarity are per (date, slot). The answer insert, `answer_counts` upsert, `slot_totals` update and `dive_results` depth update happen in one transaction.
- Rarity: `s = (c + K·p) / (N + K)`, `points = clamp(round(-20·log2 s), 1, 100)`, K = 100. Priors per prompt sum to ≤ 0.9. Rollover recomputes final scores and must be idempotent.
- The prompt's pearl answer always scores 100 (live and final) and sets `is_pearl`.
- Depth = points × 18 m; a dive's depth is the sum of its 6 answers. Depth zones: Shallows < 2,000 m, Twilight < 4,000, Midnight < 6,500, Abyssal < 9,000, Hadal ≥ 9,000.
- Keep K, tier cutoffs, zone cutoffs, meters per point and prompts per day (6) in `src/config/game.ts`, never inline.

## Models

All IDs live in `src/config/models.ts`, overridable by env:
- `claude-haiku-5-5` — live validation (`CLAUDE_VALIDATOR_MODEL`), temperature 0, 4 s timeout
- `claude-sonnet-5-5` — offline prompt-bank seeding (`CLAUDE_SEED_MODEL`)
- `claude-opus-5-5` — optional admin second opinion (`CLAUDE_REVIEW_MODEL`), never on the hot path

Check the Anthropic docs before changing SDK usage or model IDs.

## Conventions

- TypeScript strict, no `any`. Named exports. Server-only code imports `server-only`.
- The Anthropic key and all secrets are read only on the server. Never trust a player id from a request body; use the signed `trench_pid` cookie.
- Every engine change comes with table tests in `tests/unit/engine/`. Add a row for every bug you fix.
- UI: desktop first (designed at 1440 × 900, minimal centred Today screen with no past answers shown, two-column Results, keyboard shortcuts; single column below 1024 px, no horizontal scroll down to 360 px), visible focus, contrast ≥ 4.5:1, all motion off under `prefers-reduced-motion`.
- Copy voice: short, dry, nerdy. Share text shows depth, zone and one tier emoji per prompt, never answers.
- Atmosphere: one CSS variable `--light` (1.0 at 0 m → 0.04 at 10,800 m) drives background brightness, surface light rays, caustics and vignette. Deeper = darker; text contrast must still pass at every depth.
- Fish (`src/theme/FishSchool.tsx`) swim behind the UI, change species by zone, scatter on submit, pause when the tab is hidden, and stand still under reduced motion.
- Sounds (`src/theme/audio/`) are original Web Audio synths, one per answer outcome (submit, sink, tier, pearl, invalid, zone change, surface). Unlock on first Dive press; a header mute toggle is remembered in `localStorage`. Deeper zones sound more muffled.
- Results show a bell-shaped curve of everyone's final depth today (300 m bins, Gaussian-smoothed) with a marker and "Deeper than X% of divers".
- After a failing test run, re-run only the failing tests while fixing.
- Don't deploy to production or push to `main` without the owner's go-ahead.

## Adding a prompt

1. Create `content/prompts/swe-XXXX.json` with a `difficulty` (easy, medium, hard), since each day needs 2 of each (see `src/contracts/prompt.ts`).
2. Run `scripts/generate-priors.ts swe-XXXX`, then hand-check answers, aliases and priors.
3. Run `scripts/seed-prompts.ts`, then `scripts/simulate-day.ts` for a date that uses it.
