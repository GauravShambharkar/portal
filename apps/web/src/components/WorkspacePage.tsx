"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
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

interface WorkspacePageProps {
  userId: string;
  displayHost: string;
  initialSessions: WorkspaceSessionItem[];
}

export function WorkspacePage({
  userId,
  displayHost,
  initialSessions,
}: WorkspacePageProps) {
  const [sessions, setSessions] =
    useState<WorkspaceSessionItem[]>(initialSessions);

  const workspaceUrl = `${displayHost}/${userId}`;

  const handleCopyWorkspaceUrl = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(workspaceUrl);
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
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
          <span className="pill-status">
            <span>Workspace Active</span>
          </span>
          <Popover>
            <PopoverTrigger className="btn-ghost" type="button">
              Privacy
            </PopoverTrigger>
            <PopoverContent className="popover-panel" side="bottom" align="end">
              <PopoverTitle className="popover-title">
                Isolated Workspace
              </PopoverTitle>
              <PopoverDescription className="popover-desc">
                Sessions under <code>{userId.slice(0, 14)}&hellip;</code> are
                private to this URL and automatically expire from Redis after 24
                hours.
              </PopoverDescription>
            </PopoverContent>
          </Popover>
        </div>
      </nav>

      <header className="workspace-head">
        <div>
          <span className="">Private Workspace</span>
          <h1 style={{ marginTop: 10 }}>Your Preview Sessions</h1>
          <div style={{ marginTop: 10 }}>
            <Button
              className="host-copy-btn"
              pendingAnnouncement="Copied workspace URL"
              onClick={handleCopyWorkspaceUrl}
              title={workspaceUrl}
            >
              <span className="btn-label-stack">
                <span data-show="idle">
                  {displayHost}/{userId.slice(0, 18)}&hellip;
                </span>
                <span data-show="pending">Copied Workspace URL</span>
              </span>
              <span className="btn-icon-stack" aria-hidden="true">
                <svg
                  data-show="idle"
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect
                    x="5"
                    y="5"
                    width="8.5"
                    height="8.5"
                    rx="2"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2H3.5A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <svg
                  data-show="pending"
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    d="M3.5 8.5 6.5 11.5 12.5 4.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </span>
            </Button>
          </div>
        </div>

        <div className="head-actions">
          <span id="sessions-count" className="count-pill">
            {sessions.length} session{sessions.length === 1 ? "" : "s"}
          </span>
          {sessions.length > 0 ? (
            <AlertDialog>
              <AlertDialogTrigger className="clear-btn" type="button">
                Clear All
              </AlertDialogTrigger>
              <AlertDialogBackdrop className="dialog-backdrop" />
              <AlertDialogContent className="dialog-content">
                <AlertDialogTitle className="dialog-title">
                  Clear all sessions?
                </AlertDialogTitle>
                <AlertDialogDescription className="dialog-desc">
                  This permanently removes all preview sessions from your
                  workspace.
                </AlertDialogDescription>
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
          ) : null}
        </div>
      </header>

      {sessions.length === 0 ? (
        <EmptyState
          title="No Preview Sessions Yet"
          description="Open the Portal plugin in Figma Desktop, select a Frame or Section, and click Preview to render a live browser URL."
          primaryHref="/"
          primaryLabel="Setup Guide"
          secondaryHref="/manifest.json"
          secondaryLabel="Download manifest.json"
        />
      ) : (
        <section className="surface" aria-label="Sessions">
          <div className="session-list" id="session-list">
            {sessions.map((s) => (
              <div
                key={s.sessionId}
                className="session-card"
                data-session-id={s.sessionId}
              >
                <div className="session-info">
                  <div className="session-name">{s.rootName}</div>
                  <div className="session-meta">
                    <span className="badge" data-state={s.status}>
                      {s.status}
                    </span>
                    <span>rev {s.revision}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>{s.sessionId}</span>
                  </div>
                </div>
                <div className="card-actions">
                  <Button
                    className="btn-danger"
                    pendingAnnouncement="Removing"
                    onClick={() => handleRemoveSession(s.sessionId)}
                  >
                    <span className="btn-label-stack">
                      <span data-show="idle">Remove</span>
                      <span data-show="pending">Removing...</span>
                    </span>
                  </Button>
                  <a
                    className="btn-open"
                    href={`/${encodeURIComponent(userId)}/preview/${encodeURIComponent(s.sessionId)}`}
                  >
                    <span>Open</span>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path
                        d="M3.5 8h9M9 4.5 12.5 8 9 11.5"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
