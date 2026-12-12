import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { userIdSchema } from "@repo/shared";

export const dynamic = "force-dynamic";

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

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    redirect("/auth?next=/sessions");
  }

  redirect("/sessions");
}
