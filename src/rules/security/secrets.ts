import { basename } from "node:path";

import { getScanFs } from "../../core/fs";
import type { Finding, Rule } from "../../core/types";

const PATTERNS = [
  { name: "AWS access key", regex: /AKIA[0-9A-Z]{16}/ },
  { name: "private key block", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: "GitHub token", regex: /gh[pousr]_[A-Za-z0-9_]{36,}/ },
  { name: "Slack token", regex: /xox[baprs]-[A-Za-z0-9-]{10,}/ },
  { name: "Stripe live key", regex: /sk_live_[0-9a-zA-Z]{24,}/ },
  {
    name: "generic secret assignment",
    regex: /(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{12,}["']/i,
  },
];

const SKIP_EXTENSIONS = new Set([
  ".gif",
  ".jpeg",
  ".jpg",
  ".lock",
  ".lockb",
  ".map",
  ".pdf",
  ".png",
  ".svg",
  ".webp",
  ".woff",
  ".woff2",
  ".zip",
]);

const SKIP_FILES = new Set([
  "pnpm-lock.yaml",
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "Cargo.lock",
  "go.sum",
  "poetry.lock",
  "uv.lock",
  "Pipfile.lock",
  "composer.lock",
  "Gemfile.lock",
]);

export const secretsRule: Rule = {
  id: "security/secrets",
  title: "No obvious secrets",
  category: "security",
  weight: 12,
  async run(context) {
    const fs = await getScanFs(context);
    const findings: Finding[] = [];

    for (const file of fs.files) {
      const name = basename(file);
      if (SKIP_FILES.has(name)) continue;
      if (file.endsWith(".example") || file.endsWith(".sample") || file.endsWith(".template")) {
        continue;
      }

      const dotIndex = name.lastIndexOf(".");
      if (dotIndex !== -1 && SKIP_EXTENSIONS.has(name.slice(dotIndex).toLowerCase())) {
        continue;
      }

      const content = await fs.readText(file);
      if (!content) continue;

      for (const pattern of PATTERNS) {
        if (!pattern.regex.test(content)) continue;
        findings.push({
          severity: "error",
          message: `Possible ${pattern.name} found.`,
          path: file,
          fix: "Remove the secret, rotate it, and load it from an environment variable.",
        });
        break;
      }

      if (findings.length >= 10) break;
    }

    if (findings.length > 0) {
      return { status: "fail", findings };
    }

    if (fs.fsErrors.length > 0) {
      return {
        status: "warn",
        findings: [
          {
            severity: "warning",
            message: `Secret scan incomplete: ${fs.fsErrors.length} path(s) could not be read.`,
            path: fs.fsErrors[0]?.path,
            fix: "Fix file or directory permissions so ProdReady can inspect the entire repository.",
          },
        ],
      };
    }

    return { status: "pass", findings: [] };
  },
};
