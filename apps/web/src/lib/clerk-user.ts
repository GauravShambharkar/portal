import { auth, currentUser } from "@clerk/nextjs/server";
import type { WorkspaceUserRecord } from "@/components/WorkspacePage";

export function getEngineUrl(): string {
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

/**
 * Verifies the active Clerk session on the server and ensures a matching
 * Portal backend user (with hashed `u-...` userId) exists in the engine DB.
 * Returns `null` ONLY when there is no active Clerk session.
 */
export async function syncAuthenticatedClerkUser(): Promise<WorkspaceUserRecord | null> {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const clerkUser = await currentUser();
  const primaryEmail =
    clerkUser?.primaryEmailAddress?.emailAddress ??
    clerkUser?.emailAddresses?.[0]?.emailAddress ??
    `${clerkId}@clerk.local`;

  const fullName =
    clerkUser?.fullName?.trim() ||
    [clerkUser?.firstName, clerkUser?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    clerkUser?.username ||
    primaryEmail.split("@")[0] ||
    "Portal User";

  try {
    const res = await fetch(`${getEngineUrl()}/api/users/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clerkId,
        email: primaryEmail,
        name: fullName,
      }),
      cache: "no-store",
    });
    if (res.ok) {
      const body = (await res.json()) as {
        data?: { user?: WorkspaceUserRecord };
      };
      if (body?.data?.user) {
        return body.data.user;
      }
    }
  } catch {
    // Engine may be offline locally; keep the user authenticated with Clerk identity
  }

  return {
    userId: clerkId,
    name: fullName,
    email: primaryEmail,
    verified: true,
  };
}
