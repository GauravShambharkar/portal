import http from "node:http";
import express from "express";
import cors from "cors";
import { endpoints } from "@repo/shared";
import { envConfig } from "./config/env.config.js";
import { requireSessionToken } from "./middlewares/auth/capabilityAuth.middleware.js";
import { errorHandler } from "./middlewares/error/errorHandler.middleware.js";
import {
  createSession,
  deleteSession,
  getHealth,
  getIndex,
  getSessionStatus,
  getUserIndex,
  listUserSessions,
  serveAsset,
  servePreview,
  stopSession,
  submitRevision,
  uploadAsset,
} from "./controllers/session/session.controller.js";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  sendVerificationCode,
  verifyEmailAndSignIn,
} from "./controllers/auth/auth.controller.js";
import {
  createUserRecord,
  deleteUserRecord,
  getUserRecord,
  listUserRecords,
  updateUserRecord,
} from "./controllers/user/user.controller.js";
import { wsHub } from "./services/realtime/wsHub.service.js";

export function createEngineApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    const requestHost = req.get("host");
    const sameOriginHttp = requestHost ? `http://${requestHost}` : "";
    const sameOriginHttps = requestHost ? `https://${requestHost}` : "";

    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          origin === "null" ||
          origin === sameOriginHttp ||
          origin === sameOriginHttps ||
          origin.startsWith("http://127.0.0.1") ||
          origin.startsWith("http://localhost") ||
          origin === "https://www.figma.com" ||
          (envConfig.PORTAL_PUBLIC_URL &&
            origin === envConfig.PORTAL_PUBLIC_URL.replace(/\/+$/, ""))
        ) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by Portal engine CORS"));
      },
      credentials: true,
    })(req, res, next);
  });

  app.use(express.json({ limit: "50mb" }));

  app.get("/", getIndex);
  app.get(endpoints.system.health, getHealth);
  app.post(endpoints.auth.sendVerification, sendVerificationCode);
  app.post(endpoints.auth.verifyEmail, verifyEmailAndSignIn);
  app.post(endpoints.auth.register, registerUser);
  app.post(endpoints.auth.login, loginUser);
  app.get(endpoints.auth.me, getCurrentUser);
  app.post(endpoints.auth.logout, logoutUser);
  app.get(endpoints.users.list, listUserRecords);
  app.post(endpoints.users.create, createUserRecord);
  app.get(endpoints.users.get, getUserRecord);
  app.patch(endpoints.users.update, updateUserRecord);
  app.delete(endpoints.users.delete, deleteUserRecord);
  app.post(endpoints.session.create, createSession);
  app.get(endpoints.session.listByUser, listUserSessions);
  app.get(endpoints.session.get, getSessionStatus);
  app.delete(endpoints.session.delete, deleteSession);
  app.post(endpoints.session.snapshot, requireSessionToken, submitRevision);
  app.post(endpoints.session.update, requireSessionToken, submitRevision);
  app.post(endpoints.session.assets, requireSessionToken, uploadAsset);
  app.post(endpoints.session.stop, requireSessionToken, stopSession);
  app.get(endpoints.preview.asset, serveAsset);
  app.get(endpoints.preview.page, servePreview);
  app.get(endpoints.preview.userPage, servePreview);
  app.get(endpoints.preview.userIndex, getUserIndex);

  app.use(errorHandler);

  const server = http.createServer(app);
  wsHub.attach(server, endpoints.realtime.ws);

  return { app, server };
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

const defaultInstance =
  process.env.VERCEL === "1" ? createEngineApp() : null;

export default defaultInstance?.app;

if (isEntrypoint && process.env.VERCEL !== "1") {
  const { server } = createEngineApp();
  server.listen(envConfig.PORTAL_PORT, envConfig.PORTAL_HOST, () => {
    console.log(
      `Portal engine listening on http://${envConfig.PORTAL_HOST}:${envConfig.PORTAL_PORT}`,
    );
  });
}
