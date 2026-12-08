import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { userIdSchema } from "@repo/shared";
import {
  WorkspacePage,
  type WorkspaceSessionItem,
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

export default async function UserWorkspaceRoute({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId: rawUserId } = await params;
  const parsed = userIdSchema.safeParse(rawUserId);
  if (!parsed.success || !/^u-[a-f0-9]{32,}$/.test(parsed.data)) {
    notFound();
  }

  const userId = parsed.data;
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const displayHost =
    process.env.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ||
    (host ? `${proto}://${host}` : "http://127.0.0.1:3000");

  const sessions = await fetchUserSessions(userId);

  return (
    <WorkspacePage
      userId={userId}
      displayHost={displayHost}
      initialSessions={sessions}
    />
  );
}
