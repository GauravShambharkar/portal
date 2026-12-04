import fs from "node:fs/promises";
import path from "node:path";
import { ApiError } from "@repo/shared";

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function assertSafeId(value: string, label: string): void {
  if (!SAFE_ID_REGEX.test(value)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

export function resolveWithinRoot(rootDir: string, ...segments: string[]): string {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, ...segments);
  const rootWithSep = resolvedRoot.endsWith(path.sep)
    ? resolvedRoot
    : `${resolvedRoot}${path.sep}`;

  if (resolvedTarget !== resolvedRoot && !resolvedTarget.startsWith(rootWithSep)) {
    throw new ApiError(400, "Path traversal is not allowed");
  }
  return resolvedTarget;
}

export async function writeFileAtomic(
  targetPath: string,
  content: string | Buffer,
): Promise<void> {
  const dir = path.dirname(targetPath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, content);
  await fs.rename(tempPath, targetPath);
}
