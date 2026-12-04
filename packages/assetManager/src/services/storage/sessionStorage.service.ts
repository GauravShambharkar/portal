import fs from "node:fs/promises";
import path from "node:path";
import { ApiError } from "@repo/shared";
import {
  assertSafeId,
  resolveWithinRoot,
  writeFileAtomic,
} from "../../utils/storage/pathSafety.util.js";

const ALLOWED_ASSET_EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

export class SessionStorageService {
  private readonly sessionsRoot: string;

  constructor(dataRoot: string) {
    this.sessionsRoot = path.resolve(dataRoot, "sessions");
  }

  public getSessionDir(sessionId: string): string {
    assertSafeId(sessionId, "sessionId");
    return resolveWithinRoot(this.sessionsRoot, sessionId);
  }

  public async writePreviewOutput(
    sessionId: string,
    files: { html: string; css: string; runtimeJs: string },
  ): Promise<string> {
    const sessionDir = this.getSessionDir(sessionId);
    const outputDir = resolveWithinRoot(sessionDir, "output");
    await fs.mkdir(outputDir, { recursive: true });

    await Promise.all([
      writeFileAtomic(resolveWithinRoot(outputDir, "index.html"), files.html),
      writeFileAtomic(resolveWithinRoot(outputDir, "styles.css"), files.css),
      writeFileAtomic(resolveWithinRoot(outputDir, "runtime.js"), files.runtimeJs),
    ]);

    return outputDir;
  }

  public async readPreviewHtml(sessionId: string): Promise<string> {
    const sessionDir = this.getSessionDir(sessionId);
    const indexPath = resolveWithinRoot(sessionDir, "output", "index.html");
    try {
      return await fs.readFile(indexPath, "utf8");
    } catch {
      throw new ApiError(404, "Preview output not found for session");
    }
  }

  public async saveAsset(
    sessionId: string,
    assetId: string,
    mimeType: string,
    data: Buffer,
  ): Promise<string> {
    assertSafeId(assetId, "assetId");
    const ext = ALLOWED_ASSET_EXTENSIONS[mimeType];
    if (!ext) {
      throw new ApiError(400, `Unsupported asset MIME type: ${mimeType}`);
    }
    const sessionDir = this.getSessionDir(sessionId);
    const assetsDir = resolveWithinRoot(sessionDir, "assets");
    const fileName = `${assetId}${ext}`;
    const targetPath = resolveWithinRoot(assetsDir, fileName);
    await writeFileAtomic(targetPath, data);
    return fileName;
  }

  public async resolveAssetFile(
    sessionId: string,
    assetId: string,
  ): Promise<{ filePath: string; contentType: string }> {
    assertSafeId(assetId, "assetId");
    const sessionDir = this.getSessionDir(sessionId);
    const assetsDir = resolveWithinRoot(sessionDir, "assets");

    for (const [mimeType, ext] of Object.entries(ALLOWED_ASSET_EXTENSIONS)) {
      const candidate = resolveWithinRoot(assetsDir, `${assetId}${ext}`);
      try {
        await fs.access(candidate);
        return { filePath: candidate, contentType: mimeType };
      } catch {
        // continue searching
      }
    }

    throw new ApiError(404, "Asset not found");
  }

  public async cleanupSession(sessionId: string): Promise<void> {
    const sessionDir = this.getSessionDir(sessionId);
    await fs.rm(sessionDir, { recursive: true, force: true });
  }
}
