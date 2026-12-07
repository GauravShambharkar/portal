"use client";

import Link from "next/link";
import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { FeaturesBento } from "./FeaturesBento";

interface LandingPageProps {
  liveUrl: string | null;
}

export function LandingPage({ liveUrl }: LandingPageProps) {
  const handleDownloadManifest = async () => {
    const res = await fetch("/manifest.json");
    if (!res.ok) {
      throw new Error("Failed to download manifest.json");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "manifest.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    await new Promise((resolve) => setTimeout(resolve, 900));
  };

  const handleCopyLiveUrl = async () => {
    if (!liveUrl) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(liveUrl);
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  };

  return (
    <div className="page">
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
          <Popover>
            <PopoverTrigger className="btn-ghost" type="button">
              Privacy
            </PopoverTrigger>
            <PopoverContent className="popover-panel" side="bottom" align="end">
              <PopoverTitle className="popover-title">
                Isolated Workspaces
              </PopoverTitle>
              <PopoverDescription className="popover-desc">
                Each Figma Desktop installation generates a random{" "}
                <code>userId</code> stored locally. Previews are served at{" "}
                <code>/{"{userId}"}/preview/{"{sessionId}"}</code> and never
                listed publicly.
              </PopoverDescription>
            </PopoverContent>
          </Popover>
        </div>
      </nav>

      <section className="split">
        <div className="hero-copy">
          <span className="eyebrow">Figma Plugin &rarr; Real Browser DOM</span>
          <h1>See your Figma frames as real HTML &amp; CSS.</h1>
          <p>
            Select any frame or section in Figma Desktop, launch Portal, and
            inspect real typography, flex layout, gradients, and SVGs at a
            private URL.
          </p>
          <div className="hero-actions">
            <Button
              className="btn-primary"
              pendingAnnouncement="Downloading manifest.json"
              onClick={handleDownloadManifest}
            >
              <span className="btn-label-stack">
                <span data-show="idle">Download manifest.json</span>
                <span data-show="pending">Downloaded</span>
              </span>
              <span className="btn-icon-stack" aria-hidden="true">
                <svg
                  data-show="idle"
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M8 2.5v7.5" vectorEffect="non-scaling-stroke" />
                  <path
                    d="M5 7.5 8 10.5l3-3"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path d="M3 12.5h10" vectorEffect="non-scaling-stroke" />
                </svg>
                <svg
                  data-show="pending"
                  width="14"
                  height="14"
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

            {liveUrl ? (
              <Button
                className="host-copy-btn"
                pendingAnnouncement="Copied live URL"
                onClick={handleCopyLiveUrl}
              >
                <span className="btn-label-stack">
                  <span data-show="idle">{liveUrl}</span>
                  <span data-show="pending">Copied URL</span>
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
            ) : null}
          </div>
        </div>

        <div className="workbench">
          <Tabs className="workbench-tabs" defaultValue="setup">
            <TabsList className="tab-list" aria-label="Portal guide">
              <TabsTab value="setup" className="tab-btn">
                Figma Setup
              </TabsTab>
              <TabsTab value="sync" className="tab-btn">
                Live Sync
              </TabsTab>
            </TabsList>

            <TabsPanel value="setup" className="workbench-panel">
              <div className="flow-row">
                <span className="flow-num">1</span>
                <div>
                  <div className="flow-title">Import in Figma Desktop</div>
                  <div className="flow-desc">
                    Open{" "}
                    <strong>
                      Plugins &rarr; Development &rarr; Import plugin from
                      manifest...
                    </strong>{" "}
                    and pick the downloaded <code>manifest.json</code>.
                  </div>
                </div>
              </div>
              <div className="flow-row">
                <span className="flow-num">2</span>
                <div>
                  <div className="flow-title">Select a Frame or Section</div>
                  <div className="flow-desc">
                    Portal validates the selection and shows its dimensions in
                    the compact plugin bar.
                  </div>
                </div>
              </div>
              <div className="flow-row">
                <span className="flow-num">3</span>
                <div>
                  <div className="flow-title">Open Private Preview</div>
                  <div className="flow-desc">
                    Click <strong>Preview</strong> to render real HTML/CSS at
                    your private <code>/{"{userId}"}/preview/...</code> link.
                  </div>
                </div>
              </div>
            </TabsPanel>

            <TabsPanel value="sync" className="workbench-panel">
              <div className="flow-row">
                <span className="flow-num">1</span>
                <div>
                  <div className="flow-title">Keep Plugin Open</div>
                  <div className="flow-desc">
                    Edits inside your active root frame are debounced and pushed
                    automatically while the plugin window stays open.
                  </div>
                </div>
              </div>
              <div className="flow-row">
                <span className="flow-num">2</span>
                <div>
                  <div className="flow-title">Inspect Viewport Sizes</div>
                  <div className="flow-desc">
                    Use the bottom-right <strong>Portal</strong> pill to toggle
                    Full (100%), Actual Size, Fit, Desktop, Tablet, and Mobile.
                  </div>
                </div>
              </div>
              <div className="flow-row">
                <span className="flow-num">3</span>
                <div>
                  <div className="flow-title">Use Auto Layout</div>
                  <div className="flow-desc">
                    Horizontal and vertical flex frames map directly to CSS
                    Flexbox for the cleanest responsive behavior.
                  </div>
                </div>
              </div>
            </TabsPanel>
          </Tabs>
        </div>
      </section>

      <FeaturesBento />

      <section className="compare-strip" aria-label="Workflow comparison">
        <div className="compare-card">
          <div className="compare-kicker">Inspect Real Layout</div>
          <p className="compare-copy">
            Test actual browser computed styles, responsive breakpoints, text
            wrapping, and gradients instead of guessing from static canvas
            frames.
          </p>
        </div>
        <div className="compare-card">
          <div className="compare-kicker">Zero Public Exposure</div>
          <p className="compare-copy">
            No sign-up required. Every Figma Desktop install generates a
            constant 64-char hashed <code>userId</code> stored locally, with
            previews and assets auto-deleted after 24 hours.
          </p>
        </div>
      </section>

      <footer className="site-footer">
        <span className="footer-note">
          Portal &middot; Figma Desktop &rarr; Real Browser DOM
        </span>
        <button
          type="button"
          className="footer-action"
          onClick={handleDownloadManifest}
        >
          Download manifest.json
        </button>
      </footer>
    </div>
  );
}
