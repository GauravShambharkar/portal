import fs from "node:fs/promises";
import { Redis } from "ioredis";
import { ApiError, type SessionSyncStatus } from "@repo/shared";
import type { IrDiagnostic } from "@repo/design-schema";
import { SessionStorageService, assertSafeId } from "@repo/asset-manager";
import { envConfig } from "../../config/env.config.js";

export interface SessionRecord {
  userId: string;
  sessionId: string;
  rootId: string;
  rootName: string;
  capabilityToken: string;
  revision: number;
  status: SessionSyncStatus;
  diagnostics: IrDiagnostic[];
  createdAt: string;
  updatedAt: string;
}

export interface SessionStore {
  saveSession(record: SessionRecord): Promise<void>;
  getSession(sessionId: string): Promise<SessionRecord | null>;
  listSessions(userId: string): Promise<SessionRecord[]>;
  deleteSession(sessionId: string, userId?: string): Promise<void>;
  savePreviewOutput(
    sessionId: string,
    files: { html: string; css: string; runtimeJs: string },
  ): Promise<void>;
  getPreviewHtml(sessionId: string): Promise<string | null>;
  saveAsset(
    sessionId: string,
    assetId: string,
    mimeType: string,
    data: Buffer,
  ): Promise<string>;
  getAsset(
    sessionId: string,
    assetId: string,
  ): Promise<{ buffer: Buffer; contentType: string } | null>;
}

export class LocalSessionStore implements SessionStore {
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly storage = new SessionStorageService(envConfig.PORTAL_DATA_DIR);

  public async saveSession(record: SessionRecord): Promise<void> {
    this.sessions.set(record.sessionId, record);
  }

  public async getSession(sessionId: string): Promise<SessionRecord | null> {
    return this.sessions.get(sessionId) ?? null;
  }

  public async listSessions(userId: string): Promise<SessionRecord[]> {
    return Array.from(this.sessions.values()).filter(
      (s) => s.userId === userId,
    );
  }

  public async deleteSession(sessionId: string, _userId?: string): Promise<void> {
    this.sessions.delete(sessionId);
    await this.storage.cleanupSession(sessionId);
  }

  public async savePreviewOutput(
    sessionId: string,
    files: { html: string; css: string; runtimeJs: string },
  ): Promise<void> {
    await this.storage.writePreviewOutput(sessionId, files);
  }

  public async getPreviewHtml(sessionId: string): Promise<string | null> {
    try {
      return await this.storage.readPreviewHtml(sessionId);
    } catch {
      return null;
    }
  }

  public async saveAsset(
    sessionId: string,
    assetId: string,
    mimeType: string,
    data: Buffer,
  ): Promise<string> {
    return this.storage.saveAsset(sessionId, assetId, mimeType, data);
  }

  public async getAsset(
    sessionId: string,
    assetId: string,
  ): Promise<{ buffer: Buffer; contentType: string } | null> {
    try {
      const resolved = await this.storage.resolveAssetFile(sessionId, assetId);
      const buffer = await fs.readFile(resolved.filePath);
      return { buffer, contentType: resolved.contentType };
    } catch {
      return null;
    }
  }
}

const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export class UpstashSessionStore implements SessionStore {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.token = token;
  }

  private async command<T = unknown>(args: Array<string | number>): Promise<T> {
    const res = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) {
      throw new ApiError(502, `Redis store error (${res.status})`);
    }
    const json = (await res.json()) as { result: T; error?: string };
    if (json.error) {
      throw new ApiError(502, `Redis command failed: ${json.error}`);
    }
    return json.result;
  }

  public async saveSession(record: SessionRecord): Promise<void> {
    assertSafeId(record.userId, "userId");
    assertSafeId(record.sessionId, "sessionId");
    const key = `portal:session:${record.sessionId}`;
    await this.command([
      "SET",
      key,
      JSON.stringify(record),
      "EX",
      SESSION_TTL_SECONDS,
    ]);
    await this.command([
      "ZADD",
      `portal:user_sessions:${record.userId}`,
      Date.now(),
      record.sessionId,
    ]);
  }

  public async getSession(sessionId: string): Promise<SessionRecord | null> {
    assertSafeId(sessionId, "sessionId");
    const raw = await this.command<string | null>([
      "GET",
      `portal:session:${sessionId}`,
    ]);
    if (!raw) return null;
    return JSON.parse(raw) as SessionRecord;
  }

  public async listSessions(userId: string): Promise<SessionRecord[]> {
    assertSafeId(userId, "userId");
    const ids = await this.command<string[]>([
      "ZREVRANGE",
      `portal:user_sessions:${userId}`,
      0,
      24,
    ]);
    if (!ids || ids.length === 0) return [];
    const results = await Promise.all(ids.map((id) => this.getSession(id)));
    return results.filter((r): r is SessionRecord => r !== null);
  }

  public async deleteSession(sessionId: string, userId?: string): Promise<void> {
    assertSafeId(sessionId, "sessionId");
    const tasks: Promise<unknown>[] = [
      this.command(["DEL", `portal:session:${sessionId}`]),
      this.command(["DEL", `portal:preview:${sessionId}`]),
    ];
    if (userId) {
      assertSafeId(userId, "userId");
      tasks.push(
        this.command(["ZREM", `portal:user_sessions:${userId}`, sessionId]),
      );
    }
    await Promise.all(tasks);
  }

  public async savePreviewOutput(
    sessionId: string,
    files: { html: string; css: string; runtimeJs: string },
  ): Promise<void> {
    assertSafeId(sessionId, "sessionId");
    await this.command([
      "SET",
      `portal:preview:${sessionId}`,
      files.html,
      "EX",
      SESSION_TTL_SECONDS,
    ]);
  }

  public async getPreviewHtml(sessionId: string): Promise<string | null> {
    assertSafeId(sessionId, "sessionId");
    return this.command<string | null>(["GET", `portal:preview:${sessionId}`]);
  }

  public async saveAsset(
    sessionId: string,
    assetId: string,
    mimeType: string,
    data: Buffer,
  ): Promise<string> {
    assertSafeId(sessionId, "sessionId");
    assertSafeId(assetId, "assetId");
    const payload = JSON.stringify({
      contentType: mimeType,
      dataBase64: data.toString("base64"),
    });
    await this.command([
      "SET",
      `portal:asset:${sessionId}:${assetId}`,
      payload,
      "EX",
      SESSION_TTL_SECONDS,
    ]);
    return assetId;
  }

  public async getAsset(
    sessionId: string,
    assetId: string,
  ): Promise<{ buffer: Buffer; contentType: string } | null> {
    assertSafeId(sessionId, "sessionId");
    assertSafeId(assetId, "assetId");
    const raw = await this.command<string | null>([
      "GET",
      `portal:asset:${sessionId}:${assetId}`,
    ]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      contentType: string;
      dataBase64: string;
    };
    return {
      contentType: parsed.contentType,
      buffer: Buffer.from(parsed.dataBase64, "base64"),
    };
  }
}

export class IoRedisSessionStore implements SessionStore {
  private readonly client: Redis;

  constructor(redisUrl: string) {
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      connectTimeout: 5000,
    });
  }

  public async saveSession(record: SessionRecord): Promise<void> {
    assertSafeId(record.userId, "userId");
    assertSafeId(record.sessionId, "sessionId");
    await this.client.set(
      `portal:session:${record.sessionId}`,
      JSON.stringify(record),
      "EX",
      SESSION_TTL_SECONDS,
    );
    await this.client.zadd(
      `portal:user_sessions:${record.userId}`,
      Date.now(),
      record.sessionId,
    );
  }

  public async getSession(sessionId: string): Promise<SessionRecord | null> {
    assertSafeId(sessionId, "sessionId");
    const raw = await this.client.get(`portal:session:${sessionId}`);
    if (!raw) return null;
    return JSON.parse(raw) as SessionRecord;
  }

  public async listSessions(userId: string): Promise<SessionRecord[]> {
    assertSafeId(userId, "userId");
    const ids = await this.client.zrevrange(
      `portal:user_sessions:${userId}`,
      0,
      24,
    );
    if (!ids || ids.length === 0) return [];
    const results = await Promise.all(ids.map((id) => this.getSession(id)));
    return results.filter((r): r is SessionRecord => r !== null);
  }

  public async deleteSession(sessionId: string, userId?: string): Promise<void> {
    assertSafeId(sessionId, "sessionId");
    const assetKeys = await this.client.keys(`portal:asset:${sessionId}:*`);
    const keysToDelete = [
      `portal:session:${sessionId}`,
      `portal:preview:${sessionId}`,
      ...assetKeys,
    ];
    const tasks: Promise<unknown>[] = [this.client.del(...keysToDelete)];
    if (userId) {
      assertSafeId(userId, "userId");
      tasks.push(
        this.client.zrem(`portal:user_sessions:${userId}`, sessionId),
      );
    }
    await Promise.all(tasks);
  }

  public async savePreviewOutput(
    sessionId: string,
    files: { html: string; css: string; runtimeJs: string },
  ): Promise<void> {
    assertSafeId(sessionId, "sessionId");
    await this.client.set(
      `portal:preview:${sessionId}`,
      files.html,
      "EX",
      SESSION_TTL_SECONDS,
    );
  }

  public async getPreviewHtml(sessionId: string): Promise<string | null> {
    assertSafeId(sessionId, "sessionId");
    return this.client.get(`portal:preview:${sessionId}`);
  }

  public async saveAsset(
    sessionId: string,
    assetId: string,
    mimeType: string,
    data: Buffer,
  ): Promise<string> {
    assertSafeId(sessionId, "sessionId");
    assertSafeId(assetId, "assetId");
    const payload = JSON.stringify({
      contentType: mimeType,
      dataBase64: data.toString("base64"),
    });
    await this.client.set(
      `portal:asset:${sessionId}:${assetId}`,
      payload,
      "EX",
      SESSION_TTL_SECONDS,
    );
    return assetId;
  }

  public async getAsset(
    sessionId: string,
    assetId: string,
  ): Promise<{ buffer: Buffer; contentType: string } | null> {
    assertSafeId(sessionId, "sessionId");
    assertSafeId(assetId, "assetId");
    const raw = await this.client.get(`portal:asset:${sessionId}:${assetId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      contentType: string;
      dataBase64: string;
    };
    return {
      contentType: parsed.contentType,
      buffer: Buffer.from(parsed.dataBase64, "base64"),
    };
  }
}

export function createSessionStore(): SessionStore {
  if (envConfig.REDIS_URL) {
    console.log("[Portal] Using Redis (REDIS_URL) session store");
    return new IoRedisSessionStore(envConfig.REDIS_URL);
  }
  if (envConfig.UPSTASH_REDIS_REST_URL && envConfig.UPSTASH_REDIS_REST_TOKEN) {
    console.log("[Portal] Using Upstash Redis session store");
    return new UpstashSessionStore(
      envConfig.UPSTASH_REDIS_REST_URL,
      envConfig.UPSTASH_REDIS_REST_TOKEN,
    );
  }
  return new LocalSessionStore();
}
