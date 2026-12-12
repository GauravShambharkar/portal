import { NextResponse } from "next/server";
import { syncAuthenticatedClerkUser } from "@/lib/clerk-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await syncAuthenticatedClerkUser();
  if (!user) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 },
    );
  }
  return NextResponse.json({ statusCode: 200, data: { user } });
}
