import Link from "next/link";
import EmptyState from "@/components/ui/empty-state-04";
import "./portal-ui.css";

export default function GlobalNotFound() {
  return (
    <div className="landing-shell">
      <div className="page page-workspace">
      <nav className="nav" aria-label="Primary">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            <img
              src="/logo.jpg"
              alt=""
              className="brand-logo"
              width={28}
              height={28}
            />
          </span>
          <span className="brand-title">Portal</span>
        </Link>
        <div className="nav-right">
          <span className="pill-status">
            <span>404</span>
          </span>
        </div>
      </nav>

      <header className="workspace-head">
        <div>
          <span className="eyebrow">404 &middot; Route Not Found</span>
          <h1 style={{ marginTop: 10 }}>This preview route doesn&apos;t exist.</h1>
          <p className="workspace-sub">
            Check your private <code>/{"{userId}"}/preview/{"{sessionId}"}</code>{" "}
            URL or return to the Portal setup guide.
          </p>
        </div>
      </header>

      <EmptyState
        title="Page Not Found"
        description="The workspace or preview link you opened may have expired after 24 hours or the URL is incomplete."
        primaryHref="/"
        primaryLabel="Back to Home"
        secondaryHref="/manifest.json"
        secondaryLabel="Download manifest.json"
      />
      </div>
    </div>
  );
}
