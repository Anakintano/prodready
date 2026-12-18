import { getScanFs } from "../../core/fs";
import type { Finding, Rule } from "../../core/types";
import { findDockerfiles, getDockerfileDir } from "../shared/docker";

export const dockerignoreRule: Rule = {
  id: "build/dockerignore",
  title: "Docker build context",
  category: "build",
  weight: 4,
  async run(context) {
    const fs = await getScanFs(context);
    const dockerfiles = findDockerfiles(fs.files);

    if (dockerfiles.length === 0) {
      return {
        status: "skip",
        findings: [
          {
            severity: "info",
            message: "No Dockerfile found; .dockerignore check skipped.",
          },
        ],
      };
    }

    const hasRootIgnore = await fs.pathExists(".dockerignore");
    const findings: Finding[] = [];

    for (const dockerfile of dockerfiles) {
      const dir = getDockerfileDir(dockerfile);
      const localIgnore = dir === "." ? ".dockerignore" : `${dir}/.dockerignore`;
      const specificIgnore = `${dockerfile}.dockerignore`;

      if (
        hasRootIgnore ||
        (await fs.pathExists(localIgnore)) ||
        (await fs.pathExists(specificIgnore))
      ) {
        continue;
      }

      findings.push({
        severity: "error",
        message: `Dockerfile exists (${dockerfile}) but .dockerignore is missing.`,
        path: dockerfile,
        fix: "Add .dockerignore to keep node_modules, .git, and secrets out of the image context.",
      });
    }

    if (findings.length > 0) {
      return { status: "fail", findings };
    }

    return { status: "pass", findings: [] };
  },
};
