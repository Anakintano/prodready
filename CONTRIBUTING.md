# Contributing to ProdReady

Thanks for taking the time to contribute. This project is a small, dependency-free CLI, so the bar is simple: keep it deterministic, tested, and standalone.

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Requirements

- Node.js 22 or newer
- pnpm (the version pinned in `package.json` is installed by `pnpm/action-setup` in CI)

## Setup

```bash
pnpm install
pnpm dev .        # run the CLI from source against this repo
```

## Before opening a pull request

Run the same checks CI runs:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
git diff --exit-code -- dist/cli.js   # the committed bundle must be up to date
```

`dist/cli.js` is committed because the GitHub Action executes it directly. If you change anything under `src/` (or `package.json`), rebuild it with `pnpm build` and include it in your commit.

## Where to start

- Add or improve a rule: [Adding a rule](#adding-a-rule)
- Improve test coverage: `tests/`
- Fix docs or examples: `README.md`, `examples/prodready.yml`

Small fixes (typos, docs) do not need an issue first; for anything else see [Please discuss first](#please-discuss-first).

## Adding a rule

Rules are the extension point of the project:

1. Create `src/rules/<category>/<name>.ts` exporting a `Rule` (see `src/core/types.ts`).
2. Register it in `src/rules/index.ts`.
3. Add tests in `tests/rules.test.ts` covering at least the passing and failing cases.
4. Update the rules table in `README.md`.
5. Rebuild the bundle (`pnpm build`).

Use the shared helpers instead of walking the filesystem again: rules receive a `ScanFs` via `getScanFs(context)` (`src/core/fs.ts`), and YAML/Docker parsing lives in `src/rules/shared/`.

## Please discuss first

Open an issue before working on changes that affect:

- Rule weights or the scoring model
- The JSON report contract (`src/core/types.ts`)
- New runtime dependencies (the published CLI must stay standalone)

## Commit messages

This repository uses conventional-style prefixes, for example:

```text
feat: add health endpoint rule
fix: do not flag .env.example
docs: document .prodready.yml options
ci: make release workflow idempotent on re-runs
chore: rebuild bundle
```

## Pull requests

- Keep each PR focused on one change.
- Describe what changed and why, and link the related issue when there is one.
- Make sure the checklist in the PR template is complete.

## Working with AI agents

Agents can pick up an issue like any other contributor. To keep their PRs reviewable:

- The issue is the spec: include acceptance criteria before labeling it.
- Run the checks above and commit the rebuilt bundle.
- Open a draft PR and wait for a maintainer review. Agents do not merge their own work.

See [AGENTS.md](AGENTS.md) for repository-specific agent instructions.
