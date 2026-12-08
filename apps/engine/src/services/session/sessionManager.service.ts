import crypto from "node:crypto";
import {
  ApiError,
  PROTOCOL_VERSION,
  fixtureRenderPayloadSchema,
  type CreateSessionRequest,
} from "@repo/shared";
import { portalIrSnapshotSchema } from "@repo/design-schema";
import { buildPreviewDocument, renderIrSnapshot } from "@repo/renderer";
import {
  createSessionStore,
  type SessionRecord,
} from "../../repositories/session/sessionStore.repository.js";
import { wsHub } from "../realtime/wsHub.service.js";

export type { SessionRecord };

class SessionManagerService {
  private readonly store = createSessionStore();

  public async createSession(
    input: CreateSessionRequest,
  ): Promise<SessionRecord> {
    const userId =
      input.userId ?? `u-${crypto.randomBytes(32).toString("hex")}`;
    const sessionId = `session-${crypto.randomBytes(32).toString("hex")}`;
    const capabilityToken = crypto.randomBytes(24).toString("hex");
    const now = new Date().toISOString();

    const record: SessionRecord = {
      userId,
      sessionId,
      rootId: input.rootId,
      rootName: input.rootName,
      capabilityToken,
      revision: 0,
      status: "idle",
      diagnostics: [],
      createdAt: now,
      updatedAt: now,
    };

    await this.store.saveSession(record);
    return record;
  }

  public async getSession(sessionId: string): Promise<SessionRecord> {
    const session = await this.store.getSession(sessionId);
    if (!session) {
      throw new ApiError(404, `Session not found: ${sessionId}`);
    }
    return session;
  }

  public async listSessions(userId: string): Promise<SessionRecord[]> {
    return this.store.listSessions(userId);
  }

  public async verifyCapabilityToken(
    sessionId: string,
    token: string,
  ): Promise<boolean> {
    const session = await this.store.getSession(sessionId);
    if (!session) return false;
    const expected = Buffer.from(session.capabilityToken);
    const actual = Buffer.from(token);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  }

  public async getPreviewHtml(
    sessionId: string,
    expectedUserId?: string,
  ): Promise<string> {
    const session = await this.getSession(sessionId);
    if (expectedUserId && session.userId !== expectedUserId) {
      throw new ApiError(404, `Session not found: ${sessionId}`);
    }
    const html = await this.store.getPreviewHtml(sessionId);
    if (!html) {
      throw new ApiError(404, "Preview output not found for session");
    }
    return html;
  }

  public async saveAsset(
    sessionId: string,
    assetId: string,
    mimeType: string,
    data: Buffer,
  ): Promise<string> {
    await this.getSession(sessionId);
    return this.store.saveAsset(sessionId, assetId, mimeType, data);
  }

  public async getAsset(
    sessionId: string,
    assetId: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const asset = await this.store.getAsset(sessionId, assetId);
    if (!asset) {
      throw new ApiError(404, "Asset not found");
    }
    return asset;
  }

  public async applySnapshotOrUpdate(
    sessionId: string,
    revision: number,
    payload: unknown,
  ): Promise<SessionRecord> {
    const session = await this.getSession(sessionId);
    if (session.status === "stopped") {
      throw new ApiError(409, "Cannot update a stopped session");
    }
    if (revision <= session.revision) {
      throw new ApiError(
        409,
        `Stale revision ${revision}; current revision is ${session.revision}`,
      );
    }

    session.status = "rendering";

    const fixtureParsed = fixtureRenderPayloadSchema.safeParse(payload);
    if (fixtureParsed.success) {
      const f = fixtureParsed.data;
      const output = buildPreviewDocument({
        sessionId,
        revision,
        title: f.title ?? session.rootName,
        frameWidth: Math.round(f.width ?? 1440),
        frameHeight: Math.round(f.height ?? 650),
        bodyHtml: f.html,
        css: f.css,
      });
      await this.store.savePreviewOutput(sessionId, output);
      session.revision = revision;
      session.status = "live";
      session.diagnostics = [];
      session.updatedAt = new Date().toISOString();
      await this.store.saveSession(session);

      wsHub.broadcast(sessionId, {
        protocolVersion: PROTOCOL_VERSION,
        type: "preview.rendered",
        sessionId,
        revision,
      });
      return session;
    }

    const irParsed = portalIrSnapshotSchema.safeParse(payload);
    if (irParsed.success) {
      const rendered = renderIrSnapshot(irParsed.data);
      await this.store.savePreviewOutput(sessionId, rendered.output);
      session.revision = revision;
      session.status = "live";
      session.diagnostics = rendered.diagnostics;
      session.updatedAt = new Date().toISOString();
      await this.store.saveSession(session);

      wsHub.broadcast(sessionId, {
        protocolVersion: PROTOCOL_VERSION,
        type: "preview.rendered",
        sessionId,
        revision,
        payload: { diagnosticsCount: rendered.diagnostics.length },
      });
      return session;
    }

    session.status = session.revision > 0 ? "stale" : "error";
    session.updatedAt = new Date().toISOString();
    await this.store.saveSession(session);
    console.warn(
      `[Portal] Invalid snapshot for ${sessionId}:`,
      JSON.stringify(irParsed.error.issues.slice(0, 5)),
    );
    wsHub.broadcast(sessionId, {
      protocolVersion: PROTOCOL_VERSION,
      type: "preview.error",
      sessionId,
      revision: session.revision,
      error: {
        code: "INVALID_PAYLOAD",
        message: "Payload did not match fixture or Portal IR schema",
      },
    });
    throw new ApiError(400, "Invalid snapshot payload", [
      fixtureParsed.error.flatten(),
      irParsed.error.flatten(),
    ]);
  }

  public async stopSession(sessionId: string): Promise<SessionRecord> {
    const session = await this.getSession(sessionId);
    session.status = "stopped";
    session.updatedAt = new Date().toISOString();
    await this.store.saveSession(session);

    wsHub.broadcast(sessionId, {
      protocolVersion: PROTOCOL_VERSION,
      type: "preview.stop",
      sessionId,
      revision: session.revision,
    });

    return session;
  }

  public async deleteSession(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    wsHub.broadcast(sessionId, {
      protocolVersion: PROTOCOL_VERSION,
      type: "preview.stop",
      sessionId,
      revision: session.revision,
    });
    await this.store.deleteSession(sessionId, session.userId);
  }
}

export const sessionManager = new SessionManagerService();
