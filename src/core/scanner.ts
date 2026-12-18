import { stat } from "node:fs/promises";

import { createScanFs, validateRootDirectory } from "./fs";
import { scoreResults } from "./score";
import type { ProdReadyConfig, Report, Rule, RuleResult, ScanContext } from "./types";

export interface ScanOptions {
  config?: ProdReadyConfig;
  strictRoot?: boolean;
}

export async function scan(
  root: string,
  rules: Rule[],
  options: ScanOptions = {},
): Promise<Report> {
  if (options.strictRoot) {
    await validateRootDirectory(root);
  }

  const context: ScanContext = { root };
  const rootExists = await stat(root)
    .then((stats) => stats.isDirectory())
    .catch(() => false);

  if (rootExists) {
    context.fs = await createScanFs(root, { ignore: options.config?.ignore });
  }

  const results: RuleResult[] = [];
  const ruleOverrides = options.config?.rules;

  for (const rule of rules) {
    const override = ruleOverrides?.[rule.id];
    const weight = override?.weight ?? rule.weight;

    if (override?.enabled === false) {
      results.push({
        ruleId: rule.id,
        title: rule.title,
        category: rule.category,
        weight,
        status: "skip",
        findings: [
          {
            severity: "info",
            message: "Rule disabled by configuration.",
          },
        ],
      });
      continue;
    }

    try {
      const outcome = await rule.run(context);
      results.push({
        ruleId: rule.id,
        title: rule.title,
        category: rule.category,
        weight,
        status: outcome.status,
        findings: outcome.findings,
      });
    } catch (error) {
      results.push({
        ruleId: rule.id,
        title: rule.title,
        category: rule.category,
        weight,
        status: "fail",
        findings: [
          {
            severity: "error",
            message: `Rule crashed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
      });
    }
  }

  const fsErrors = context.fs?.fsErrors ?? [];

  return {
    root,
    incomplete: fsErrors.length > 0,
    fsErrors,
    ...scoreResults(results),
    results,
    generatedAt: new Date().toISOString(),
  };
}
