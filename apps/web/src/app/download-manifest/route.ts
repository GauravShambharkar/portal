import { NextRequest, NextResponse } from "next/server";
import { syncAuthenticatedClerkUser } from "@/lib/clerk-user";

export async function GET(req: NextRequest) {
  const authUser = await syncAuthenticatedClerkUser();

  if (!authUser) {
    const accept = req.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return NextResponse.redirect(new URL("/auth?next=download", req.url));
    }
    return NextResponse.json(
      { error: "Please sign in to download manifest.json" },
      { status: 401 },
    );
  }

  const dynamicManifest = {
    name: "Portal",
    id: "1711364551533923555",
    api: "1.0.0",
    main: "dist/code.js",
    ui: "dist/ui.html",
    editorType: ["figma"],
    documentAccess: "dynamic-page",
    userId: authUser.userId,
    networkAccess: {
      allowedDomains: [
        "https://liveportalui.vercel.app",
        "https://portal-api-ykx7.onrender.com",
      ],
      reasoning:
        "Portal connects to the cloud preview engine to render live browser previews.",
    },
  };

  return new NextResponse(JSON.stringify(dynamicManifest, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="manifest.json"',
      "Cache-Control": "no-store",
    },
  });
}
