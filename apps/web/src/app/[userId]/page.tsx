import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { userIdSchema } from "@repo/shared";
import { type WorkspaceUserRecord } from "@/components/WorkspacePage";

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

  const hdrs = await headers();
  const cookieHeader = hdrs.get("cookie") || "";
  const authUser = await fetchAuthenticatedUser(cookieHeader);

  if (!authUser) {
    redirect("/login?next=/sessions");
  }

  redirect("/sessions");
}
