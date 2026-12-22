# Decisions

One line per decision, newest last.

- 2026-12-03 · Name is **Trench**; mechanics follow the rarest-answer genre, but name, art, copy and layout are original.
- 2026-12-03 · Desktop first (designed at 1440 × 900); single column below 1024 px.
- 2026-12-03 · 6 prompts a day (2 easy, 2 medium, 2 hard, all different categories), one answer each; points × 18 m = depth, max 10,800 m.
- 2026-12-03 · The play screen never shows past answers; answers appear only on Results.
- 2026-12-03 · Results show a Gaussian-smoothed curve of everyone's depth with a YOU marker and percentile.
- 2026-12-03 · Owner added a **20-second clock per prompt**. Running out counts as Surface (0 m).
- 2026-12-03 · The clock is server-side: `POST /api/start` starts it and is the only way to reveal the current prompt's text; answers later than 20 s + 2.5 s grace are surfaced. Each next prompt is started by the client after the sink animation, so a player who leaves between prompts doesn't lose time.
- 2026-12-03 · Claude validation is optional. Without `ANTHROPIC_API_KEY`, answers not in the curated list (after aliases and autocorrect) are rejected with "Not on our charts".
- 2026-12-03 · Lock check runs before the engine (not after it) so no LLM call is ever spent on a closed prompt. Same outcome as the spec's order.
- 2026-12-03 · Autocorrect locks immediately, so there is no "Undo, I meant what I typed" after locking (it would break "no going back"). The player sees "Corrected to X".
- 2026-12-03 · Autocorrect never corrects into a target key of 4 characters or fewer (keeps "javas" from becoming "Java"), on top of the spec's "keys of 4 or fewer are never corrected".
- 2026-12-03 · A "choose" pick is accepted only if it was one of the options for the same text.
- 2026-12-03 · Correction is "alias" whenever the text isn't the canonical name up to case ("quick sort" → alias, "QuickSort" → none).
- 2026-12-03 · Schedule is deterministic from the date: bank split into cycles (pool size / 2 days); each cycle deals every prompt once with 6 distinct categories. `content/schedule.json` overrides specific dates.
- 2026-12-03 · Prompt content is bundled at build time (`content/bank.generated.json`) and synced into Postgres lazily when a day is first used, so a deploy only needs migrations.
- 2026-12-03 · Migrations run in `npm run build` when `DATABASE_URL` is set (Vercel + Neon).
- 2026-12-03 · Player cookie secret falls back to a hash of `DATABASE_URL` when `PLAYER_COOKIE_SECRET` is unset, so the game works before secrets are configured.
- 2026-12-03 · Live depth is fixed at commit time (`depth_live_m`); results rows show each answer's current share; rollover recomputes everything as final.
- 2026-12-03 · Validator uses Claude Haiku 5.5 with structured output and effort "low". Haiku 5.5 rejects non-default temperature, so no temperature is sent.
- 2026-12-04 · Light curve: `--light = 0.04 + 0.96·(1 − d/10800)^2.2`; caustics gone below 2,000 m, rays below 6,500 m (cutoffs mirrored in `src/theme/ocean.css`).
- 2026-12-04 · Tier icons reuse the zone creatures (common tabfish → unique null jelly), plus an oyster for pearls and bubbles for surfaced.
- 2026-12-04 · Violet and coral fail 4.5:1 on the surface teal, so they're used for large text, icons or deep backgrounds only.
- 2026-12-22 · Owner asked for a full redesign with free rein. The ocean is gone: the game is now **Bare Metal**, a bug (a moth, after the 1947 one) falling through a computer: applications, kernel, memory, logic, silicon. The ocean decisions above no longer apply.
- 2026-12-22 · Look: low-resolution pixel art on one canvas, painted in code at about 225 px tall and scaled by whole numbers. No gradients, blurs, glows or rounded corners. UI is beige plastic with Jersey 15 (display) and Departure Mono (text).
- 2026-12-22 · Points scale lowered from 20 to 11. At 20 every answer below 3% scored the full 100, so rare, arcane and one of a kind all fell the same distance.
- 2026-12-22 · A player's own answer is left out of the count when scoring them; otherwise nobody could pass 73 points until hundreds had played.
- 2026-12-22 · Under 20 finishers the results curve is an estimate from the priors, and labelled as one.
- 2026-12-22 · Bank is 120 prompts (40 per difficulty): 20 days without a repeat. Near-duplicate prompts across difficulties were removed.
- 2026-12-22 · Owner's bar for questions: anyone with computer knowledge can answer, a rare answer takes real knowledge. 48 specialist prompts retired, 24 everyday ones added, tiers re-dealt: 96 active (32 per difficulty), 16 days without a repeat. Retired prompts stay in the bank so past days still work.
- 2026-12-22 · Typos too big to fix silently now get "Did you mean…?" instead of a rejection. Not auto-applied, because an answer locks.
- 2026-12-22 · Owner picked a new look, **Core Dump**, over Bare Metal: the screen itself is the computer, and each zone is a rawer view of it (desktop, editor, terminal, memory, raw bits). Same moth, rules and zone depths. Depth is counted in bytes. This replaces the Bare Metal look, fonts and beige plastic UI.
- 2026-12-22 · Zone ids renamed to `desktop, editor, terminal, memory, raw`. `dive_results.zone_final` is written but never read, so old rows need no migration.
- 2026-12-22 · Kept from Bare Metal on purpose: the `bm_pid` cookie, its secret salt and the schedule seed, so players keep their streaks and days keep their questions.
- 2026-12-22 · Owner asked for questions on AI, data structures and algorithms, and trendy tech that a first-year student could answer. 34 written, 38 kept, the rest retired: 72 active, 8 for each track and difficulty.
- 2026-12-22 · The schedule now balances tracks instead of categories: 2 per track a day, and a question comes back after 10 to 14 days. Days already opened keep their stored questions; unopened days change.
