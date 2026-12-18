import { getScanFs } from "../../core/fs";
import type { Rule } from "../../core/types";

const CANDIDATES = ["SECURITY.md", "security.md", ".github/SECURITY.md", "docs/SECURITY.md"];

export const securityPolicyRule: Rule = {
  id: "security/policy",
  title: "Security policy",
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
          message: "No SECURITY.md found.",
          fix: "Add a security policy with a private reporting channel.",
        },
      ],
    };
  },
};
