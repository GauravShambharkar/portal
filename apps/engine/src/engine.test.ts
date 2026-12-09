import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

describe("Portal Engine API", () => {
  let baseUrl = "";
  let closeServer: () => Promise<void>;

  beforeAll(async () => {
    process.env.REDIS_URL = "";
    process.env.UPSTASH_REDIS_REST_URL = "";
    process.env.UPSTASH_REDIS_REST_TOKEN = "";
    process.env.MONGODB_URI = "";
    const { createEngineApp } = await import("./app.js");
    const { server } = createEngineApp();
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
    closeServer = () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
  });

  afterAll(async () => {
    await closeServer();
  });

  it("serves health, creates session, accepts fixture snapshot, rejects stale revision, and serves preview", async () => {
    const healthRes = await fetch(`${baseUrl}/health`);
    expect(healthRes.status).toBe(200);

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: "test-engine@portal.local",
        password: "test-password-123",
      }),
    });
    expect(regRes.status).toBe(201);
    const registered = (await regRes.json()) as {
      data: { user: { userId: string } };
    };
    const registeredUserId = registered.data.user.userId;

    const createRes = await fetch(`${baseUrl}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: registeredUserId,
        rootId: "12:34",
        rootName: "Hero Section",
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      data: {
        userId: string;
        sessionId: string;
        previewUrl: string;
        capabilityToken: string;
      };
    };
    const { userId, sessionId, capabilityToken } = created.data;
    expect(userId).toBe(registeredUserId);
    expect(created.data.previewUrl).toContain(`/preview/${sessionId}`);

    // Unauthorized snapshot must fail
    const unauthRes = await fetch(`${baseUrl}/api/sessions/${sessionId}/snapshot`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        revision: 1,
        payload: { kind: "fixture", html: "<h1>Hello</h1>" },
      }),
    });
    expect(unauthRes.status).toBe(401);

    // Authorized snapshot must succeed
    const snapRes = await fetch(`${baseUrl}/api/sessions/${sessionId}/snapshot`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Portal-Token": capabilityToken,
      },
      body: JSON.stringify({
        revision: 1,
        payload: {
          kind: "fixture",
          html: "<h1>Portal Live</h1>",
          width: 1440,
          height: 650,
        },
      }),
    });
    expect(snapRes.status).toBe(200);

    // Stale revision must be rejected
    const staleRes = await fetch(`${baseUrl}/api/sessions/${sessionId}/update`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Portal-Token": capabilityToken,
      },
      body: JSON.stringify({
        revision: 1,
        payload: { kind: "fixture", html: "<h1>Stale</h1>" },
      }),
    });
    expect(staleRes.status).toBe(409);

    // Preview HTML must be served at /preview/:id
    const previewRes = await fetch(`${baseUrl}/preview/${sessionId}`);
    expect(previewRes.status).toBe(200);
    const html = await previewRes.text();
    expect(html).toContain("Portal Live");
    expect(html).toContain("1440");

    // Another userId must not access this session
    const otherUserRes = await fetch(
      `${baseUrl}/u-otheruser/preview/${sessionId}`,
    );
    expect(otherUserRes.status).toBe(404);

    // Asset upload and retrieval must succeed
    const pngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const assetUploadRes = await fetch(`${baseUrl}/api/sessions/${sessionId}/assets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Portal-Token": capabilityToken,
      },
      body: JSON.stringify({
        assetId: "img-pixel",
        mimeType: "image/png",
        dataBase64: pngBase64,
      }),
    });
    expect(assetUploadRes.status).toBe(201);

    const assetGetRes = await fetch(`${baseUrl}/assets/${sessionId}/img-pixel`);
    expect(assetGetRes.status).toBe(200);
    expect(assetGetRes.headers.get("content-type")).toContain("image/png");

    // Delete session must remove it
    const deleteRes = await fetch(`${baseUrl}/api/sessions/${sessionId}`, {
      method: "DELETE",
    });
    expect(deleteRes.status).toBe(200);

    const afterDeleteRes = await fetch(`${baseUrl}/api/sessions/${sessionId}`);
    expect(afterDeleteRes.status).toBe(404);
  });
});
