"use client";

import Link from "next/link";
import EmptyState from "@/components/ui/empty-state-04";
import "../portal-ui.css";

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
      </nav>

      <EmptyState
        title="Workspace Unavailable"
        description="We couldn't load sessions for this workspace right now. Make sure the Portal engine is reachable and try again."
        primaryHref="/"
        primaryLabel="Back to Home"
        secondaryHref="/download-manifest"
        secondaryLabel="Download portalManifest.json"
      />
      </div>
    </div>
  );
}
