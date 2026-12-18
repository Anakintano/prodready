import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

import type { ProdReadyConfig, RuleOverride } from "./types";

const DEFAULT_CONFIG_FILES = [".prodready.yml", ".prodready.yaml"] as const;
const ALLOWED_TOP_KEYS = new Set(["failUnder", "ignore", "rules"]);

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export async function loadConfig(
  root: string,
  explicitPath?: string,
  knownRuleIds?: ReadonlySet<string>,
): Promise<ProdReadyConfig> {
  let sourcePath: string | undefined;
  let content: string | undefined;

  if (explicitPath !== undefined) {
    sourcePath = resolve(explicitPath);
    try {
      content = await readFile(sourcePath, "utf8");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      const reason = code === "ENOENT" ? "file not found" : (code ?? "cannot read file");
      throw new ConfigError(`Cannot load config "${explicitPath}": ${reason}.`);
    }
  } else {
    for (const candidate of DEFAULT_CONFIG_FILES) {
      const candidatePath = join(root, candidate);
      try {
        content = await readFile(candidatePath, "utf8");
        sourcePath = candidate;
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code === "ENOENT") continue;
        throw new ConfigError(
          `Cannot read "${candidate}": ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  if (content === undefined || sourcePath === undefined) {
    return {};
  }

  return parseConfigText(content, sourcePath, knownRuleIds);
}

export function parseConfigText(
  content: string,
  sourceLabel = ".prodready.yml",
  knownRuleIds?: ReadonlySet<string>,
): ProdReadyConfig {
  let raw: unknown;
  try {
    raw = parseYaml(content);
  } catch (error) {
    throw new ConfigError(
      `Invalid YAML in ${sourceLabel}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (raw === null || raw === undefined) {
    return {};
  }

  if (!isPlainObject(raw)) {
    throw new ConfigError(`Invalid config in ${sourceLabel}: root document must be a mapping.`);
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_TOP_KEYS.has(key)) {
      throw new ConfigError(
        `Unknown option "${key}" in ${sourceLabel}. Allowed options: failUnder, ignore, rules.`,
      );
    }
  }

  const config: ProdReadyConfig = {};

  if ("failUnder" in raw && raw.failUnder !== undefined) {
    if (
      typeof raw.failUnder !== "number" ||
      !Number.isFinite(raw.failUnder) ||
      raw.failUnder < 0 ||
      raw.failUnder > 100
    ) {
      throw new ConfigError(
        `Invalid "failUnder" in ${sourceLabel}: must be a number between 0 and 100.`,
      );
    }
    config.failUnder = raw.failUnder;
  }

  if ("ignore" in raw && raw.ignore !== undefined) {
    if (
      !Array.isArray(raw.ignore) ||
      raw.ignore.some((item) => typeof item !== "string" || item.trim().length === 0)
    ) {
      throw new ConfigError(
        `Invalid "ignore" in ${sourceLabel}: must be an array of non-empty glob strings.`,
      );
    }
    config.ignore = raw.ignore;
  }

  if ("rules" in raw && raw.rules !== undefined) {
    if (!isPlainObject(raw.rules)) {
      throw new ConfigError(`Invalid "rules" in ${sourceLabel}: must be a mapping of rule IDs.`);
    }

    const overrides: Record<string, RuleOverride> = {};
    for (const [ruleId, value] of Object.entries(raw.rules)) {
      if (knownRuleIds && !knownRuleIds.has(ruleId)) {
        throw new ConfigError(`Unknown rule "${ruleId}" in ${sourceLabel}.`);
      }
      overrides[ruleId] = parseRuleOverride(ruleId, value, sourceLabel);
    }
    config.rules = overrides;
  }

  return config;
}

function parseRuleOverride(ruleId: string, value: unknown, sourceLabel: string): RuleOverride {
  if (value === false || value === "off") return { enabled: false };
  if (value === true || value === "on") return { enabled: true };

  if (!isPlainObject(value)) {
    throw new ConfigError(
      `Invalid configuration for rule "${ruleId}" in ${sourceLabel}: use "off", "on", boolean, or { enabled, weight }.`,
    );
  }

  for (const key of Object.keys(value)) {
    if (key !== "enabled" && key !== "weight") {
      throw new ConfigError(
        `Unknown key "${key}" for rule "${ruleId}" in ${sourceLabel}. Allowed: enabled, weight.`,
      );
    }
  }

  const override: RuleOverride = {};
  if ("enabled" in value && value.enabled !== undefined) {
    if (typeof value.enabled !== "boolean") {
      throw new ConfigError(
        `Invalid "enabled" for rule "${ruleId}" in ${sourceLabel}: must be a boolean.`,
      );
    }
    override.enabled = value.enabled;
  }

  if ("weight" in value && value.weight !== undefined) {
    if (typeof value.weight !== "number" || !Number.isFinite(value.weight) || value.weight < 0) {
      throw new ConfigError(
        `Invalid "weight" for rule "${ruleId}" in ${sourceLabel}: must be a number >= 0.`,
      );
    }
    override.weight = value.weight;
    if (value.weight === 0 && override.enabled === undefined) {
      override.enabled = false;
    }
  }

  return override;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
