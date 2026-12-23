"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Trash2 } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import { ProfileMenuModal } from "@/components/ProfileMenuModal";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import EmptyState from "@/components/ui/empty-state-04";

export interface WorkspaceSessionItem {
  userId: string;
  sessionId: string;
  rootId: string;
  rootName: string;
  revision: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceUserRecord {
  userId: string;
  name: string;
  email: string;
  verified?: boolean;
}

interface WorkspacePageProps {
  userId: string;
  displayHost: string;
  initialSessions: WorkspaceSessionItem[];
  dbUser?: WorkspaceUserRecord | null;
}

export function WorkspacePage({
  userId,
  initialSessions,
  dbUser = null,
}: WorkspacePageProps) {
  const [sessions, setSessions] =
    useState<WorkspaceSessionItem[]>(initialSessions);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("download") === "1") {
      url.searchParams.delete("download");
      window.history.replaceState({}, "", url.pathname + url.search);
      const link = document.createElement("a");
      link.href = "/download-manifest";
      link.download = "portalManifest.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }, []);

  const profileUser = {
    userId: dbUser?.userId ?? userId,
    name: dbUser?.name ?? "Portal User",
    email: dbUser?.email ?? "",
  };

  const handleRemoveSession = async (sessionId: string) => {
    const res = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      throw new Error("Failed to remove session");
    }
    setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
  };

  const handleClearAll = async () => {
    await Promise.all(
      sessions.map((s) =>
        fetch(`/api/sessions/${encodeURIComponent(s.sessionId)}`, {
          method: "DELETE",
        }),
      ),
    );
    setSessions([]);
  };

  return (
    <div className="landing-shell">
      <div className="page">
        <nav className="nav" aria-label="Workspace">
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
            <ProfileMenuModal user={profileUser} />
          </div>
        </nav>

        <header className="workspace-head">
          <div>
            <span className="eyebrow">Sessions</span>
            <h1 style={{ marginTop: 12 }}>Preview sessions.</h1>
            <p className="workspace-sub">
              Live HTML &amp; CSS previews synced from your Figma Desktop
              plugin.
            </p>
          </div>

          {sessions.length > 0 ? (
            <div className="head-actions">
              <span id="sessions-count" className="count-pill">
                {sessions.length} active
              </span>
              <AlertDialog>
                <AlertDialogTrigger className="clear-btn bg-radial from-red-500 to bg-red-700" type="button">
                  Clear All
                </AlertDialogTrigger>
                <AlertDialogBackdrop className="dialog-backdrop" />
                <AlertDialogContent className="dialog-content">
                  <div>
                    <span className="eyebrow">Confirm Action</span>
                    <AlertDialogTitle
                      className="dialog-title"
                      style={{ marginTop: 10 }}
                    >
                      Clear all sessions?
                    </AlertDialogTitle>
                    <AlertDialogDescription
                      className="dialog-desc"
                      style={{ marginTop: 6 }}
                    >
                      This permanently removes all {sessions.length} preview
                      session{sessions.length === 1 ? "" : "s"} from your
                      workspace.
                    </AlertDialogDescription>
                  </div>
                  <div className="dialog-actions">
                    <AlertDialogClose className="dialog-cancel" type="button">
                      Cancel
                    </AlertDialogClose>
                    <AlertDialogClose
                      className="dialog-confirm"
                      type="button"
                      action={handleClearAll}
                    >
                      Clear All
                    </AlertDialogClose>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ) : null}
        </header>

        {sessions.length === 0 ? (
          <EmptyState
            title="No Preview Sessions Yet"
            description="Open the Portal plugin in Figma Desktop, select a Frame or Section, and click Preview."
            primaryHref="/"
            primaryLabel="Setup Guide"
            secondaryHref="/download-manifest"
            secondaryLabel="Download portalManifest.json"
          />
        ) : (
          <section
            className="session-editorial-list"
            id="session-list"
            aria-label="Preview sessions"
          >
            {sessions.map((s, idx) => (
              <div
                key={s.sessionId}
                className="session-row"
                data-session-id={s.sessionId}
              >
                <span className="session-row-index">
                  {String(idx + 1).padStart(2, "0")}
                </span>

                <div className="session-row-main">
                  <h2 className="session-row-title">{s.rootName}</h2>
                  <div className="session-row-sub">Revision {s.revision}</div>
                </div>

                <div className="session-row-tags">
                  <span className="session-chip" data-state={s.status}>
                    {s.status}
                  </span>
                  <span className="session-chip">rev {s.revision}</span>
                  <span className="session-chip" title={s.sessionId}>
                    {s.sessionId.slice(0, 18)}&hellip;
                  </span>
                </div>

                <div className="session-row-actions">
                  <Button
                    className="circle-action-btn is-remove"
                    pendingAnnouncement="Removing session"
                    aria-label={`Remove ${s.rootName}`}
                    title="Remove session"
                    onClick={() => handleRemoveSession(s.sessionId)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                  <a
                    className="circle-action-btn is-open"
                    href={`/preview/${encodeURIComponent(s.sessionId)}`}
                    aria-label={`Open ${s.rootName}`}
                    title="Open preview"
                  >
                    <ArrowUpRight className="size-4" />
                  </a>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
