import { basename, posix } from "node:path";

const NON_DOCKERFILE_EXT = new Set([
  ".dockerignore",
  ".example",
  ".json",
  ".md",
  ".sample",
  ".template",
  ".txt",
  ".yaml",
  ".yml",
]);

export function findDockerfiles(files: string[]): string[] {
  return files.filter((file) => {
    const name = basename(file);
    const lower = name.toLowerCase();
    if (lower === "dockerfile") return true;

    const dotIndex = lower.lastIndexOf(".");
    const ext = dotIndex !== -1 ? lower.slice(dotIndex) : "";
    if (NON_DOCKERFILE_EXT.has(ext)) return false;

    return /^Dockerfile\.[A-Za-z0-9_-]+$/.test(name) || /^[A-Za-z0-9_-]+\.Dockerfile$/i.test(name);
  });
}

export function getDockerfileDir(dockerfilePath: string): string {
  return posix.dirname(dockerfilePath);
}
