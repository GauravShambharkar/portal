export const PROTOCOL_VERSION = 1 as const;

export type ProtocolMessageType =
  | "connection.hello"
  | "connection.ready"
  | "preview.start"
  | "preview.snapshot"
  | "preview.update"
  | "preview.stop"
  | "preview.rendered"
  | "preview.error"
  | "sync.status"
  | "sync.requestFullSnapshot";

export type SessionSyncStatus =
  | "idle"
  | "rendering"
  | "live"
  | "disconnected"
  | "stale"
  | "stopped"
  | "error";

export interface ProtocolMessage<TPayload = unknown> {
  protocolVersion: typeof PROTOCOL_VERSION;
  type: ProtocolMessageType;
  sessionId: string;
  revision: number;
  requestId?: string;
  payload?: TPayload;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface CreateSessionRequest {
  userId?: string;
  rootId: string;
  rootName: string;
  sourceType?: "figma";
  fileKey?: string;
}

export interface CreateSessionResponse {
  userId: string;
  sessionId: string;
  previewUrl: string;
  dashboardUrl: string;
  wsUrl: string;
  capabilityToken: string;
  revision: number;
  status: SessionSyncStatus;
}

export interface FixtureRenderPayload {
  kind: "fixture";
  html: string;
  css?: string;
  title?: string;
  width?: number;
  height?: number;
}
