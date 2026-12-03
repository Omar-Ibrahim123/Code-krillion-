# Trench prompt bank

One JSON file per prompt in `content/prompts/`, named `<id>.json` (for example `swe-0001.json`). Validated by `src/contracts/prompt.ts` and by `npm run check:content`.

```json
{
  "id": "swe-0001",
  "text": "Name a sorting algorithm",
  "category": "algorithms",
  "difficulty": "easy",
  "answerKind": "algorithm",
  "validationRules": "A named, recognized sorting algorithm or well-known variant. Joke algorithms with a recognized name (bogosort, sleep sort) count. Data structures and generic words do not.",
  "forbidden": ["sort", "sorting", "algorithm"],
  "seedAnswers": [
    { "canonical": "Quicksort", "aliases": ["quick sort", "qsort"], "prior": 0.24 },
    { "canonical": "Sleep sort", "aliases": ["sleepsort"], "prior": 0.005 }
  ],
  "pearl": "Sleep sort",
  "sources": ["Wikipedia: Sorting algorithm"],
  "funFact": "Python's sorted() and Java's object sort both use Timsort."
}
```

## Rules

- `category` is one of: `algorithms`, `cs-basics`, `languages`, `web`, `tools`, `databases`, `cloud-devops`, `security`, `systems`, `networking`, `design`, `practice`, `history`, `data-ai`.
- `difficulty` is `easy`, `medium` or `hard`. Each day uses 2 of each, all 6 from different categories.
- `seedAnswers` is the curated answer list. Without an Anthropic key, **only these answers (and their aliases) are accepted**, so be generous: 40 to 200 entries where the domain allows it.
- `prior` is the expected share of players naming it (0 to 1). Priors in a file sum to 0.9 or less. Obvious answers get big priors (0.1 to 0.3), obscure ones tiny (0.001 to 0.01).
- `pearl` is exactly one `canonical` from `seedAnswers`: fun and deep, not merely obscure.
- Aliases: common alternative spellings, abbreviations and names. No need to list case, spacing, hyphen or punctuation variants: the normalizer folds those (see below). An alias must not normalize to the same key as a different canonical answer in the same file.
- Numbered answers (HTTP codes, signals, ports) need aliases for both forms: `404`, `not found`, `404 not found`.
- `forbidden`: generic words that must not count (for example the category word itself).
- `funFact`: one short dry sentence, shown on the results screen.

## Normalizer (how answers are compared)

NFKC, lowercase, protected tokens first (`c++`→`cplusplus`, `c#`→`csharp`, `f#`→`fsharp`, `.net`→`dotnet`, `node.js`→`nodejs`, `next.js`→`nextjs`, `vue.js`→`vue`, `objective-c`→`objectivec`, `a*`→`astar`), drop a leading `the`/`a`/`an`, then remove spaces, hyphens, underscores, dots, slashes, quotes and other punctuation. So `Quick-Sort`, `quick sort` and `QuickSort` are one key: `quicksort`.

Typos within 1 edit (5 to 8 character keys) or 2 edits (9+) of any canonical answer or alias are autocorrected. Keys of 4 characters or fewer must match exactly.
