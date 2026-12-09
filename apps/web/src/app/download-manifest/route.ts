import { NextRequest, NextResponse } from "next/server";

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

export async function GET(req: NextRequest) {
  const cookieHeader = req.headers.get("cookie") || "";

  let authUser: { userId: string } | null = null;
  if (cookieHeader) {
    try {
      const authRes = await fetch(`${getEngineUrl()}/api/auth/me`, {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      });
      if (authRes.ok) {
        const body = (await authRes.json()) as {
          data?: { user?: { userId?: string } };
        };
        if (body?.data?.user?.userId) {
          authUser = { userId: body.data.user.userId };
        }
      }
    } catch {
      authUser = null;
    }
  }

  if (!authUser) {
    const accept = req.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return NextResponse.redirect(new URL("/login?next=download", req.url));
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
