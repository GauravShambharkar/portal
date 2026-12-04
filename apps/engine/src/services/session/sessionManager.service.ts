import crypto from "node:crypto";
import {
  ApiError,
  PROTOCOL_VERSION,
  fixtureRenderPayloadSchema,
  type CreateSessionRequest,
  type SessionSyncStatus,
} from "@repo/shared";
import {
  portalIrSnapshotSchema,
  type IrDiagnostic,
} from "@repo/design-schema";
import {
  buildPreviewDocument,
  renderIrSnapshot,
} from "@repo/renderer";
import { SessionStorageService } from "@repo/asset-manager";
import { envConfig } from "../../config/env.config.js";
import { wsHub } from "../realtime/wsHub.service.js";

export interface SessionRecord {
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

class SessionManagerService {
  private readonly sessions = new Map<string, SessionRecord>();
  public readonly storage = new SessionStorageService(envConfig.PORTAL_DATA_DIR);

  public createSession(input: CreateSessionRequest): SessionRecord {
    const sessionId = `session-${crypto.randomUUID().slice(0, 8)}`;
    const capabilityToken = crypto.randomBytes(24).toString("hex");
    const now = new Date().toISOString();

    const record: SessionRecord = {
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

    this.sessions.set(sessionId, record);
    return record;
  }

  public getSession(sessionId: string): SessionRecord {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new ApiError(404, `Session not found: ${sessionId}`);
    }
    return session;
  }

  public listSessions(): SessionRecord[] {
    return Array.from(this.sessions.values());
  }

  public verifyCapabilityToken(sessionId: string, token: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    const expected = Buffer.from(session.capabilityToken);
    const actual = Buffer.from(token);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  }

  public async applySnapshotOrUpdate(
    sessionId: string,
    revision: number,
    payload: unknown,
  ): Promise<SessionRecord> {
    const session = this.getSession(sessionId);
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
      await this.storage.writePreviewOutput(sessionId, output);
      session.revision = revision;
      session.status = "live";
      session.diagnostics = [];
      session.updatedAt = new Date().toISOString();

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
      await this.storage.writePreviewOutput(sessionId, rendered.output);
      session.revision = revision;
      session.status = "live";
      session.diagnostics = rendered.diagnostics;
      session.updatedAt = new Date().toISOString();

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

  public stopSession(sessionId: string): SessionRecord {
    const session = this.getSession(sessionId);
    session.status = "stopped";
    session.updatedAt = new Date().toISOString();

    wsHub.broadcast(sessionId, {
      protocolVersion: PROTOCOL_VERSION,
      type: "preview.stop",
      sessionId,
      revision: session.revision,
    });

    return session;
  }
}

export const sessionManager = new SessionManagerService();
