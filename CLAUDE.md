# CLAUDE.md — Core Dump

Core Dump is a desktop-first daily rarest-answer web game for programmers, drawn as pixel art. Everyone gets the same 6 coding questions a day (2 easy, 2 medium, 2 hard; 2 on AI, 2 on data structures and algorithms, 2 on trendy tech), 20 seconds and one answer each. A valid answer scores 1 to 100 by how rare it is, and points become depth (1 point = 18 bytes), so a bug (a moth) falls further down through a computer. The whole screen is the computer, and each zone is a rawer way of looking at it: Desktop, Editor, Terminal, Memory (a hex dump), Raw bits. Each question has one hand-picked easter egg that always scores 100.

In code the first draft's names survive: run = `dive`, easter egg = `pearl`, skip = `surfaced`, depth = `depthM`.

## Originality (non-negotiable)

An original game in the rarest-answer genre. Never copy another game's name, logo, characters, art, copy text or exact layout.

## Stack

Next.js (App Router) + React + TypeScript (strict) · Tailwind · canvas 2D · PostgreSQL via Drizzle · Zod · `@anthropic-ai/sdk` (optional) · Upstash Redis (optional) · Vitest · Playwright · Vercel + Vercel Cron.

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
- `src/components/` UI · `src/world/` the pixel world and sprites · `src/audio/` sounds
- `content/prompts/*.json` prompt bank · `content/global-aliases.json` · `content/schedule.json`
- `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (append one line per decision)

## Answer pipeline rules

Order: guard → normalize to key → exact/alias lookup → verdict cache → autocorrect → LLM validation → lock check → commit and score. Stop at the first stage that decides.

- Replace protected tokens (`c++`, `c#`, `f#`, `.net`, `node.js`, `a*` …) before stripping punctuation. C, C++, C# and F# must stay distinct.
- Keys: NFKC, lowercase, drop leading articles, remove spaces, hyphens, underscores, dots, slashes, quotes.
- Autocorrect distance (Damerau-Levenshtein): 0 for keys ≤ 4 chars, 1 for 5–8, 2 for 9+. Ties → Jaro-Winkler → Double Metaphone. Several equal matches → ask the player to choose.
- Bigger typos (1 for 4 chars, 2 for 5–8, 3 for 9+, and similar enough) are never fixed silently: instead of rejecting, offer "Did you mean…?" and lock only when the player takes it.
- Invalid, ambiguous and LLM-down results never lock a prompt. One locked answer (or a skip, 0) per player per slot; no going back.
- The LLM sees the answer only inside `<answer>` tags and treats it as data. Validate its JSON with Zod. Cache every verdict in `verdict_cache`; never call the LLM twice for the same prompt + key. Don't cache errors.
- Confidence < 0.75 or `review` → reject for now and queue for admin.
- Counts and rarity are per (date, slot). The answer insert, `answer_counts` upsert, `slot_totals` update and `dive_results` depth update happen in one transaction.
- Rarity: `s = (c + K·p) / (N + K)`, `points = clamp(round(-11·log2 s), 1, 100)`, K = 100, with the scored player left out of c and N. Priors per prompt sum to ≤ 0.9. Rollover recomputes final scores and must be idempotent.
- The prompt's pearl answer always scores 100 (live and final) and sets `is_pearl`.
- Depth = points × 18 bytes; a run's depth is the sum of its 6 answers. Zones (`desktop`, `editor`, `terminal`, `memory`, `raw`) start at 0, 2,000, 4,000, 6,500 and 9,000.
- Keep K, tier cutoffs, zone cutoffs, meters per point and prompts per day (6) in `src/config/game.ts`, never inline.

## Models

All IDs live in `src/config/models.ts`, overridable by env:
- `claude-haiku-5-5` — live validation (`CLAUDE_VALIDATOR_MODEL`), temperature 0, 4 s timeout
- `claude-sonnet-5-5` — offline prompt-bank seeding (`CLAUDE_SEED_MODEL`)
- `claude-opus-5-5` — optional admin second opinion (`CLAUDE_REVIEW_MODEL`), never on the hot path

Check the Anthropic docs before changing SDK usage or model IDs.

## Conventions

- TypeScript strict, no `any`. Named exports. Server-only code imports `server-only`.
- The Anthropic key and all secrets are read only on the server. Never trust a player id from a request body; use the signed `bm_pid` cookie.
- Every engine change comes with table tests in `tests/unit/engine/`. Add a row for every bug you fix.
- UI: desktop first (1440 × 900), works down to 360 px wide with no sideways scroll. The play screen shows one question and never past answers. Visible focus, contrast ≥ 4.5:1, all motion off under `prefers-reduced-motion`.
- Art: everything is flat pixels from `src/world/palette.ts` at whole-number scales. No gradients, blur, glow, rounded corners, stock icons or emoji in the UI. Movement goes in steps.
- One font everywhere: Departure Mono, at multiples of 11 px (22 px on desktop). The canvas uses the same letters, baked into `src/world/glyphs.ts`.
- UI boxes are `<Panel skin={zone}>`: a window on the desktop, a pane in the editor, a double-lined box in the terminal and memory, torn colours in raw bits. Skins are CSS variables in `app/globals.css`. The taskbar (`Header`) stays at the bottom in every zone.
- On big screens the UI zooms (`--ui`) to match the world's scale from `viewFor()`; change both together. Inside `.ui` use `var(--vh)`, not `vh`.
- Words in the background (code, terminal lines, hex whispers) live in `src/world/text.ts`. They are jokes for students; keep them original and never print a possible answer to a question on purpose.
- Copy voice: short, plain, dry. Share text shows depth, zone and one tier emoji per question, never answers.
- Sounds are original Web Audio chip effects, one per outcome, unlocked on the first key or click. The mute choice is kept in `localStorage`.
- Results show a bell curve of everyone's depth. Under 20 finishers it is an estimate and must say so.
- After a failing test run, re-run only the failing tests while fixing.
- Don't deploy to production or push to `main` without the owner's go-ahead.

## Adding a prompt

The bar: anyone with computer knowledge can give an answer, but a rare one takes real knowledge. Aim at a first-year computing student. If only a specialist could name one, don't add it. To drop a prompt, set `"retired": true`; never delete the file, because past days still use it.

The `canonical` name is what the player sees after answering, so different things need their own entries: don't file MySQL as an alias of PostgreSQL. Look up current names for anything trendy.

1. Create `content/prompts/swe-XXXX.json` with a `difficulty` (easy, medium, hard) and a `track` (ai, dsa, tech). Each day needs 2 of each, so keep the nine pairs the same size (see `src/contracts/prompt.ts`, `src/game/schedule.ts`).
2. Run `scripts/generate-priors.ts swe-XXXX`, then hand-check answers, aliases and priors.
3. Add everyday phrasings to `tests/unit/engine/bank-answers.test.ts`. Run `scripts/check-content.ts`; if two lookalike questions share a day, change `DECK_SALT`.
4. Run `scripts/seed-prompts.ts`, then `scripts/simulate-day.ts` for a date that uses it.
