<div align="center">

# ProdReady

**Audit any repository for production readiness. One score, twelve rules and a concrete fix for every finding.**

[![CI](https://github.com/hearty22/prodready/actions/workflows/ci.yml/badge.svg)](https://github.com/hearty22/prodready/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@hearty22/prodready)](https://www.npmjs.com/package/@hearty22/prodready)
[![npm downloads](https://img.shields.io/npm/dm/@hearty22/prodready)](https://www.npmjs.com/package/@hearty22/prodready)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-5fa04e)](package.json)

[npm](https://www.npmjs.com/package/@hearty22/prodready) · [Case study](https://escalantefacundo-portfolio.vercel.app/en/proyectos/prodready) · [GitHub Action](#github-action)

<img src="docs/preview.svg" alt="ProdReady CLI showing a weighted production-readiness score and security findings" width="760" />

</div>

## Why ProdReady?

Production readiness lives in a dozen places: CI config, tests, lockfiles, Dockerfiles, a security policy, dependency updates. Small teams check a few of those and forget the rest.

ProdReady reads a repository, checks what matters before shipping and returns **one score with a list of fixes**. It runs locally and in CI. No server, no account, no telemetry.

- **12 deterministic rules** across build, tests, docs, operations and security.
- **Actionable findings**: every failure explains the problem and the fix.
- **Three output formats**: terminal, Markdown and JSON.
- **GitHub Action**: posts or updates a PR comment and fails below `--fail-under`.
- **Zero config**: works on Node, Python, Rust and Go repositories.

## Quick start

```bash
# In a project
pnpm add -D @hearty22/prodready
pnpm exec prodready .

# Or without installing
pnpm dlx @hearty22/prodready .
```

Requires Node.js 22 or newer.

## CLI usage

```bash
prodready [path] [options]
```

| Option                                | Description                                             |
| ------------------------------------- | ------------------------------------------------------- |
| `--format <terminal\|markdown\|json>` | Output format. Defaults to `terminal`.                  |
| `--fail-under <score>`                | Exit with code 1 when the score is below the threshold. |
| `--help`                              | Show usage.                                             |
| `--version`                           | Show the version.                                       |

```bash
prodready .
prodready ./service --format json
prodready . --format markdown
prodready . --fail-under 80
```

### Sample output

```text
ProdReady v0.1.0
/home/facundo/projects/example-service

✓ Build       20/20  (100%)
✓ Tests       16/16  (100%)
✗ Security    22/42  (52%)
- Operate      n/a    (no rules)
✓ Docs        12/12  (100%)

✓ Build
    Dependency lockfile
    CI workflow
    Automated tests
    No obvious secrets
    No committed env files
- Operate
    Docker build context
    Dockerfile hardening
✗ Security
    Dependency audit in CI
        No dependency audit step found in CI.
        fix: Run pnpm audit, npm audit, pip-audit, cargo audit, or govulncheck in CI.
    Security policy
        No SECURITY.md found.
        fix: Add a security policy with a private reporting channel.
    Dependency updates
        No automated dependency update config found.
        fix: Add Dependabot or Renovate to keep dependencies current.

Score: 78/100
7 passed, 0 warnings, 3 failed, 2 skipped
```

## GitHub Action

```yaml
name: ProdReady

on:
  pull_request:

permissions:
  contents: read
  pull-requests: write

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hearty22/prodready@main
        with:
          fail-under: 80
```

The Action runs the committed `dist/cli.js` on Node 22, generates a Markdown report, posts or updates a PR comment and exits non-zero when the score is below `fail-under`. It needs `pull-requests: write` to comment and runs on GitHub-hosted runners.

## Rules

| Rule                        | Category | Weight | Checks                                                                               |
| --------------------------- | -------- | -----: | ------------------------------------------------------------------------------------ |
| `docs/readme`               | Docs     |      8 | `README.md` exists and has content and a heading.                                    |
| `docs/license`              | Docs     |      4 | A license file exists.                                                               |
| `build/lockfile`            | Build    |      8 | A dependency lockfile is committed (Node, Rust, Python, Go). Warns on more than one. |
| `build/ci`                  | Build    |     12 | A GitHub Actions workflow exists. Warns when it has no test step.                    |
| `build/dockerignore`        | Build    |      4 | A `.dockerignore` exists when there is a Dockerfile.                                 |
| `tests/present`             | Tests    |     16 | Test files or test annotations exist (pytest, cargo, Go, JS).                        |
| `operate/dockerfile`        | Operate  |      8 | Dockerfile is multi-stage and does not run as root. Skipped when absent.             |
| `security/secrets`          | Security |     12 | No obvious hardcoded secrets (AWS, GitHub, Slack, Stripe, private keys).             |
| `security/dependency-audit` | Security |      8 | CI runs a dependency audit.                                                          |
| `security/policy`           | Security |      6 | `SECURITY.md` exists.                                                                |
| `security/env-files`        | Security |     10 | No committed `.env*` files.                                                          |
| `security/updates`          | Security |      6 | Dependabot or Renovate is configured.                                                |

## Scoring

Each rule returns `pass` (full weight), `warn` (half weight), `fail` (zero) or `skip` (excluded). The final score is the weighted average across evaluated rules, rounded to an integer. The report also shows the score per category, so a high total cannot hide a weak security section.

## Architecture

```text
src/
├── cli.ts              # argument parsing, exit codes
├── core/
│   ├── fs.ts           # filesystem helpers
│   ├── report.ts       # terminal, Markdown and JSON reports
│   ├── scanner.ts      # runs rules and builds the report
│   ├── score.ts        # weighted scoring
│   └── types.ts        # rule and report contracts
└── rules/
    ├── build/          # lockfile, CI, dockerignore
    ├── docs/           # README, license
    ├── operate/        # Dockerfile
    ├── security/       # secrets, audit, policy, env files, updates
    └── tests/          # test files
```

A rule is an object with `id`, `title`, `category`, `weight` and `run(context)`. `run` returns a status and a list of findings. Adding a rule means dropping a file in `src/rules` and registering it in `src/rules/index.ts`.

## Development

```bash
pnpm install
pnpm dev .
pnpm test        # 37 tests
pnpm typecheck
pnpm lint
pnpm build
node dist/cli.js .
```

The CLI is bundled with tsup and tested with Vitest. `dist/cli.js` is committed because the GitHub Action runs that bundle directly; run `pnpm build` before committing changes that affect the CLI.

## Roadmap

- Badge endpoint with the latest score.
- `.prodready.yml` config to disable rules or change weights.
- Deeper Python support (`pyproject.toml`, pytest, pip-audit).
- Optional checks for health endpoints, backups and SBOMs.

## License

MIT
