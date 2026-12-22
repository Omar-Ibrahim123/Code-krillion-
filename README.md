# Bare Metal

I've always wanted to play Krillion for programming. Here's my attempt at it.

Six coding questions a day, twenty seconds each. The rarer your answer, the further you fall into the machine.

```bash
npm install
export DATABASE_URL=postgres://...   # any Postgres
npm run build && npm start           # migrates, then serves on :3000
```

Tests: `npm test`, and `npx playwright test` after a build. How it works: `docs/ARCHITECTURE.md`. Adding questions: `content/README.md`.
