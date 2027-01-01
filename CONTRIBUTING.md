# Contributing

## Setup

```bash
pnpm install
```

This also installs the commit hook, which formats and lints staged files.

## Checks

```bash
pnpm exec vp run verify
pnpm exec vp run test:consumer
```

Run `test:consumer` when exports or packaging change.

## Pull Requests

- Keep `src/index.ts` changes intentional and run `pnpm exec vp run test:consumer` when exports or packaging change.
- Keep default verification fixture-backed without live PAS calls.
- Follow the [Agent guide](./AGENTS.md#rules) for package invariants.
