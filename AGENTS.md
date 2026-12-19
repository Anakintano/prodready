# AGENTS.md

Instructions for AI coding agents working in this repository. Humans: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Project

ProdReady is a zero-dependency TypeScript CLI (Node >= 22, ESM) that audits repositories for production readiness. It ships as a single bundled `dist/cli.js`, which is committed because the GitHub Action runs it directly.

## Commands

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test          # vitest
pnpm build         # tsup -> dist/cli.js
node dist/cli.js . # self-audit (must score 100/100)
```

Run all of them before finishing, and commit the rebuilt bundle.

## Layout

- `src/cli.ts`: argument parsing, config loading, exit codes.
- `src/core/`: config schema, filesystem inventory (`ScanFs`), report renderers, scanner, scoring, contracts.
- `src/rules/<category>/`: one rule per file, registered in `src/rules/index.ts`.
- `src/rules/shared/`: structural CI YAML parser and Dockerfile discovery.
- `tests/`: Vitest suites for rules, reports, scoring, scanner and CLI/config.

## Rules for changes

- New rule: file in `src/rules/<category>/`, register it in `src/rules/index.ts`, cover pass and fail in `tests/rules.test.ts`, update the README table, rebuild the bundle.
- Use `getScanFs(context)` for file access. Do not walk the filesystem again inside a rule.
- Keep `dist/cli.js` standalone: bundle parsers through tsup `noExternal`, never add runtime dependencies for npm consumers.
- The JSON report is a public contract. Change `src/core/types.ts` only together with `tests/report.test.ts`.
- Update `README.md` when a rule, CLI option or behavior changes.

## Style

- TypeScript strict, double quotes, 100 columns (Prettier).
- Conventional commit prefixes: `feat:`, `fix:`, `docs:`, `ci:`, `chore:`.
- One focused change per pull request.
