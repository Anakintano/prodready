import { getScanFs } from "../../core/fs";
import type { Rule } from "../../core/types";
import { loadCiConfig } from "../shared/ci-config";
import type { CiStep } from "../shared/ci-config";

const AUDIT_RUN_PATTERNS = [
  /\b(?:pnpm|npm|yarn|bun)\s+audit\b/i,
  /\bpip-audit\b|\bsafety\s+(?:check|scan)\b/i,
  /\bcargo\s+(?:audit|deny\s+check)\b/i,
  /\bgovulncheck\b/i,
  /\bbundle(?:\s+exec)?\s+bundle-audit\b|\bbundle\s+audit\b/i,
  /\bcomposer\s+audit\b/i,
  /\bdotnet\s+list\s+[^\n]*\bpackage\s+--vulnerable\b/i,
  /\btrivy\s+(?:fs|repo)\b|\bosv-scanner\b|\bsnyk\s+test\b/i,
];

const AUDIT_USES_PATTERN =
  /(?:actions\/dependency-review-action|pypa\/gh-action-pip-audit|rustsec\/audit-check|embarkstudios\/cargo-deny-action|aquasecurity\/trivy-action|google\/osv-scanner-action|snyk\/actions|dependency-scanning\.gitlab-ci\.yml)/i;

function isAuditStep(step: CiStep): boolean {
  if (step.kind === "uses") {
    return AUDIT_USES_PATTERN.test(step.value);
  }
  return AUDIT_RUN_PATTERNS.some((pattern) => pattern.test(step.value));
}

export const dependencyAuditRule: Rule = {
  id: "security/dependency-audit",
  title: "Dependency audit in CI",
  category: "security",
  weight: 8,
  async run(context) {
    const fs = await getScanFs(context);
    const ci = await loadCiConfig(fs);
    const auditSteps = ci.steps.filter(isAuditStep);

    if (auditSteps.length === 0) {
      return {
        status: "fail",
        findings: [
          {
            severity: "error",
            message: "No active dependency audit step found in CI.",
            fix: "Run pnpm audit, npm audit, pip-audit, cargo audit, govulncheck, or dependency-review-action in CI.",
          },
        ],
      };
    }

    if (auditSteps.every((step) => step.softFail)) {
      return {
        status: "warn",
        findings: [
          {
            severity: "warning",
            message: "Dependency audit runs in CI, but failures are ignored.",
            path: auditSteps[0]?.file,
            fix: "Remove continue-on-error, allow_failure, or '|| true' from the audit step.",
          },
        ],
      };
    }

    return { status: "pass", findings: [] };
  },
};
