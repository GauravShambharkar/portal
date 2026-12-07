"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@ui-sdk/react/button";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";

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
    <div className="page page-workspace">
      <nav className="nav" aria-label="Workspace">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect
                x="2.5"
                y="2.5"
                width="11"
                height="11"
                rx="2.5"
                vectorEffect="non-scaling-stroke"
              />
              <path d="M6 6h4v4H6z" vectorEffect="non-scaling-stroke" />
            </svg>
          </span>
          <span className="brand-title">Portal</span>
        </Link>
        <div className="nav-right">
          <span className="user-chip" title={userId}>
            {userId}
          </span>
          <span className="pill-status">
            <span className="pill-dot" />
            <span>Workspace Active</span>
          </span>
        </div>
      </nav>

      <header className="workspace-head">
        <div>
          <h1>Your Preview Sessions</h1>
          <p className="workspace-sub">
            {displayHost}/{userId}
          </p>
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

      <section className="surface" aria-label="Sessions">
        {sessions.length === 0 ? (
          <div className="empty">
            <div className="empty-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect
                  x="2.5"
                  y="2.5"
                  width="11"
                  height="11"
                  rx="2.5"
                  vectorEffect="non-scaling-stroke"
                />
                <path d="M5.5 8h5M8 5.5v5" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
            <div className="empty-title">No preview sessions yet</div>
            <p className="empty-desc">
              Open the <strong>Portal</strong> plugin in Figma Desktop, select a
              Frame or Section, and click <strong>Preview</strong>.
            </p>
            <Link className="btn-ghost" href="/">
              Setup Guide
            </Link>
          </div>
        ) : (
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
                    <span data-show="idle">Remove</span>
                    <span data-show="pending">Removing...</span>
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
        )}
      </section>
    </div>
  );
}
