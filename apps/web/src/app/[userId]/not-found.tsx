import Link from "next/link";
import EmptyState from "@/components/ui/empty-state-04";
import "../portal-ui.css";

export default function UserNotFound() {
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
            <span>Live Engine</span>
          </span>
        </div>
      </nav>

      <header className="workspace-head">
        <div>
          <span className="eyebrow">Workspace Not Found</span>
          <h1 style={{ marginTop: 10 }}>Invalid or unknown User ID.</h1>
          <p className="workspace-sub">
            Each Figma Desktop installation uses a private hashed workspace ID
            (for example <code>/u-&lt;hash&gt;</code>).
          </p>
        </div>
      </header>

      <EmptyState
        title="No Workspace Found"
        description="This workspace ID is invalid or doesn't exist yet. Launch the Portal plugin in Figma Desktop to generate your private workspace URL."
        primaryHref="/"
        primaryLabel="Back to Setup Guide"
        secondaryHref="/manifest.json"
        secondaryLabel="Download manifest.json"
      />
      </div>
    </div>
  );
}
