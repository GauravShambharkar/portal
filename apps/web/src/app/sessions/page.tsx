import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  WorkspacePage,
  type WorkspaceSessionItem,
} from "@/components/WorkspacePage";
import { getEngineUrl, syncAuthenticatedClerkUser } from "@/lib/clerk-user";
import "../portal-ui.css";

export const dynamic = "force-dynamic";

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

export default async function SessionsRoute() {
  const authUser = await syncAuthenticatedClerkUser();

  if (!authUser) {
    redirect("/auth?next=/sessions");
  }

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const displayHost =
    process.env.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ||
    (host ? `${proto}://${host}` : "http://127.0.0.1:3000");

  const sessions = await fetchUserSessions(authUser.userId);

  return (
    <WorkspacePage
      userId={authUser.userId}
      displayHost={displayHost}
      initialSessions={sessions}
      dbUser={authUser}
    />
  );
}
