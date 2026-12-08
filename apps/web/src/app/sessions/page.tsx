import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  WorkspacePage,
  type WorkspaceSessionItem,
  type WorkspaceUserRecord,
} from "@/components/WorkspacePage";
import "../portal-ui.css";

export const dynamic = "force-dynamic";

function getEngineUrl(): string {
  const defaultEngineUrl =
    process.env.VERCEL === "1" || process.env.NODE_ENV === "production"
      ? "https://portal-api-ykx7.onrender.com"
      : "http://127.0.0.1:4173";

  return (
    process.env.PORTAL_ENGINE_URL ||
    process.env.NEXT_PUBLIC_PORTAL_ENGINE_URL ||
    defaultEngineUrl
  ).replace(/\/+$/, "");
}

async function fetchAuthenticatedUser(
  cookieHeader: string,
): Promise<WorkspaceUserRecord | null> {
  if (!cookieHeader) return null;
  try {
    const res = await fetch(`${getEngineUrl()}/api/auth/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      data?: { user?: WorkspaceUserRecord };
    };
    return body?.data?.user ?? null;
  } catch {
    return null;
  }
}

async function fetchUserSessions(
  userId: string,
): Promise<WorkspaceSessionItem[]> {
  try {
    const res = await fetch(
      `${getEngineUrl()}/api/users/${encodeURIComponent(userId)}/sessions`,
      { cache: "no-store" },
    );
    if (!res.ok) return [];
    const body = (await res.json()) as {
      data?: { sessions?: WorkspaceSessionItem[] };
    };
    return Array.isArray(body?.data?.sessions) ? body.data.sessions : [];
  } catch {
    return [];
  }
}

async function fetchDatabaseUser(
  userId: string,
): Promise<WorkspaceUserRecord | null> {
  try {
    const res = await fetch(
      `${getEngineUrl()}/api/users/${encodeURIComponent(userId)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const body = (await res.json()) as {
      data?: { user?: WorkspaceUserRecord };
    };
    return body?.data?.user ?? null;
  } catch {
    return null;
  }
}

export default async function SessionsRoute() {
  const hdrs = await headers();
  const cookieHeader = hdrs.get("cookie") || "";
  const authUser = await fetchAuthenticatedUser(cookieHeader);

  if (!authUser) {
    redirect("/login?next=/sessions");
  }

  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const displayHost =
    process.env.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ||
    (host ? `${proto}://${host}` : "http://127.0.0.1:3000");

  const [sessions, dbUser] = await Promise.all([
    fetchUserSessions(authUser.userId),
    fetchDatabaseUser(authUser.userId),
  ]);

  return (
    <WorkspacePage
      userId={dbUser?.userId ?? authUser.userId}
      displayHost={displayHost}
      initialSessions={sessions}
      dbUser={dbUser ?? authUser}
    />
  );
}
