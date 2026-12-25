import { NextRequest, NextResponse } from "next/server";
import { syncAuthenticatedClerkUser } from "@/lib/clerk-user";
import { buildPluginArchive } from "@/lib/plugin-archive";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const authUser = await syncAuthenticatedClerkUser();

  if (!authUser) {
    const accept = req.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return NextResponse.redirect(new URL("/auth?next=download", req.url));
    }
    return NextResponse.json(
      { error: "Please sign in to download portalManifest.zip" },
      { status: 401 },
    );
  }

  const archive = await buildPluginArchive(authUser.userId);
  if (!archive) {
    return NextResponse.json(
      {
        error:
          "Portal plugin bundle is not built yet. Run `npm run build -w @repo/plugin` and try again.",
      },
      { status: 503 },
    );
  }

  return new NextResponse(new Uint8Array(archive), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="portalManifest.zip"',
      "Content-Length": String(archive.length),
      "Cache-Control": "no-store",
    },
  });
}
