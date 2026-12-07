import { headers } from "next/headers";
import { LandingPage } from "@/components/LandingPage";
import "./portal-ui.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const publicUrl = process.env.PORTAL_PUBLIC_URL?.replace(/\/+$/, "");
  const isLocalHost = !host || /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const liveUrl = publicUrl || (!isLocalHost ? `${proto}://${host}` : null);

  return <LandingPage liveUrl={liveUrl} />;
}
