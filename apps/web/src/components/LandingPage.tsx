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

interface LandingPageProps {
  displayHost: string;
}

export function LandingPage({ displayHost }: LandingPageProps) {
  const handleCopyManifest = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText("apps/plugin/manifest.json");
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  };

  return (
    <div className="page">
      <nav className="nav" aria-label="Primary">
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
          <span className="pill-status">
            <span className="pill-dot" />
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
              pendingAnnouncement="Copied manifest path"
              onClick={handleCopyManifest}
            >
              <span data-show="idle">Copy manifest path</span>
              <span data-show="pending">Copied</span>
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
            </Button>
            <span className="host-tag">{displayHost}</span>
          </div>
        </div>

        <div className="workbench">
          <Tabs defaultValue="setup">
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
                    and pick <code>apps/plugin/manifest.json</code>.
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

      <section className="metrics" aria-label="Capabilities">
        <div className="metric-card">
          <div className="metric-label">Hybrid HTML/CSS + SVG</div>
          <div className="metric-copy">
            Text, Flexbox auto layout, gradients, shadows, and crisp exported
            vector SVGs.
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Private Per-User URLs</div>
          <div className="metric-copy">
            Each user gets an isolated workspace ID so designs never leak to
            other visitors.
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Local &amp; Cloud Ready</div>
          <div className="metric-copy">
            Connects to your local engine when running, or falls back to the
            cloud preview server.
          </div>
        </div>
      </section>
    </div>
  );
}
