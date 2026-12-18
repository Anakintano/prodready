import { getScanFs } from "../../core/fs";
import type { Rule } from "../../core/types";

const CANDIDATES = [
  ".github/dependabot.yml",
  ".github/dependabot.yaml",
  "renovate.json",
  "renovate.json5",
  ".github/renovate.json",
  ".github/renovate.json5",
  ".gitlab/renovate.json",
  ".gitlab/renovate.json5",
  ".renovaterc",
  ".renovaterc.json",
  ".renovaterc.json5",
];

export const updatesRule: Rule = {
  id: "security/updates",
  title: "Dependency updates",
  category: "security",
  weight: 6,
  async run(context) {
    const fs = await getScanFs(context);

    for (const candidate of CANDIDATES) {
      const content = await fs.readText(candidate);
      if (content !== undefined && content.trim().length > 0) {
        return { status: "pass", findings: [] };
      }
    }

    return {
      status: "fail",
      findings: [
        {
          severity: "error",
          message: "No automated dependency update config found.",
          fix: "Add Dependabot or Renovate to keep dependencies current.",
        },
      ],
    };
  },
};
