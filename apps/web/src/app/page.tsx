import { headers } from "next/headers";
import { LandingPage } from "@/components/LandingPage";
import "./portal-ui.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const displayHost =
    process.env.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ||
    (host ? `${proto}://${host}` : "http://127.0.0.1:3000");

  return <LandingPage displayHost={displayHost} />;
}
