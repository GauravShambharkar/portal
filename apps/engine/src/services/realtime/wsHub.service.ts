import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { PROTOCOL_VERSION, type ProtocolMessage } from "@repo/shared";

interface ClientRecord {
  socket: WebSocket;
  sessionId: string;
}

class WsHubService {
  private wss: WebSocketServer | null = null;
  private readonly clients = new Set<ClientRecord>();

  public attach(server: Server, wsPath: string): void {
    this.wss = new WebSocketServer({ server, path: wsPath });

    this.wss.on("connection", (socket, req) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      const sessionId = url.searchParams.get("sessionId") ?? "";

      if (!sessionId) {
        socket.close(1008, "Missing sessionId");
        return;
      }

      const record: ClientRecord = { socket, sessionId };
      this.clients.add(record);

      const readyMessage: ProtocolMessage = {
        protocolVersion: PROTOCOL_VERSION,
        type: "connection.ready",
        sessionId,
        revision: 0,
      };
      socket.send(JSON.stringify(readyMessage));

      socket.on("close", () => {
        this.clients.delete(record);
      });

      socket.on("error", () => {
        this.clients.delete(record);
      });
    });
  }

  public broadcast(sessionId: string, message: ProtocolMessage): void {
    const serialized = JSON.stringify(message);
    for (const client of this.clients) {
      if (
        client.sessionId === sessionId &&
        client.socket.readyState === WebSocket.OPEN
      ) {
        client.socket.send(serialized);
      }
    }
  }

  public close(): void {
    this.wss?.close();
    this.clients.clear();
  }
}

export const wsHub = new WsHubService();
