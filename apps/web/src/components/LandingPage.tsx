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
import { BorderBeam } from "./ui/border-beam";
import {
  ChecklistVisual,
  FeatureUIRow,
  FlexLayoutVisual,
  LiveSyncVisual,
  TimelineVisual,
  TypographyVisual,
} from "./ui/feature-ui-row";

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
    <div className="landing-shell">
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

      <section className="hero-centered">
        <span className="hero-eyebrow">
          <span className="eyebrow-rule" aria-hidden="true" />
          <span>Figma Plugin &rarr; Real Browser DOM</span>
          <span className="eyebrow-rule" aria-hidden="true" />
        </span>
        <h1>Your Figma frames, live in the browser.</h1>
        <p>
          Select any frame or section in Figma Desktop, launch Portal, and
          inspect real typography, flex layout, gradients, and SVGs at a private
          URL.
        </p>
        <div className="hero-actions hero-actions-centered">
          <BorderBeam
            className="inline-flex rounded-full"
            color="#60a5fa"
            length={18}
            thickness={1.5}
            speed={4}
            pressScale
          >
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
          </BorderBeam>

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
      </section>

      <section className="setup-section" aria-label="Setup guide">
        <div className="section-intro">
          <span className="hero-eyebrow">
            <span className="eyebrow-rule" aria-hidden="true" />
            <span>Quick Setup</span>
            <span className="eyebrow-rule" aria-hidden="true" />
          </span>
          <h2 className="section-heading">Up and running in three steps</h2>
        </div>

        <div className="workbench-showcase">
          <div
            aria-hidden="true"
            className="workbench-hairline workbench-hairline-left"
          />
          <div
            aria-hidden="true"
            className="workbench-hairline workbench-hairline-right"
          />
          <div className="workbench-glass">
            <Tabs className="workbench-tabs" defaultValue="setup">
              <div className="workbench-bar">
                <TabsList className="tab-list tab-list-dark" aria-label="Portal guide">
                  <TabsTab value="setup" className="tab-btn tab-btn-dark">
                    Figma Setup
                  </TabsTab>
                  <TabsTab value="sync" className="tab-btn tab-btn-dark">
                    Live Sync
                  </TabsTab>
                </TabsList>
                <span className="workbench-step-pill">3 steps</span>
              </div>

              <TabsPanel value="setup" className="workbench-card">
                <div className="flow-row flow-row-lined">
                  <span className="flow-num flow-num-dark">1</span>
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
                <div className="flow-row flow-row-lined">
                  <span className="flow-num flow-num-dark">2</span>
                  <div>
                    <div className="flow-title">Select a Frame or Section</div>
                    <div className="flow-desc">
                      Portal validates the selection and shows its dimensions in
                      the compact plugin bar.
                    </div>
                  </div>
                </div>
                <div className="flow-row flow-row-lined">
                  <span className="flow-num flow-num-dark">3</span>
                  <div>
                    <div className="flow-title">Open Private Preview</div>
                    <div className="flow-desc">
                      Click <strong>Preview</strong> to render real HTML/CSS at
                      your private <code>/{"{userId}"}/preview/...</code> link.
                    </div>
                  </div>
                </div>
              </TabsPanel>

              <TabsPanel value="sync" className="workbench-card">
                <div className="flow-row flow-row-lined">
                  <span className="flow-num flow-num-dark">1</span>
                  <div>
                    <div className="flow-title">Keep Plugin Open</div>
                    <div className="flow-desc">
                      Edits inside your active root frame are debounced and
                      pushed automatically while the plugin window stays open.
                    </div>
                  </div>
                </div>
                <div className="flow-row flow-row-lined">
                  <span className="flow-num flow-num-dark">2</span>
                  <div>
                    <div className="flow-title">Inspect Computed Layout</div>
                    <div className="flow-desc">
                      Open your private preview link to inspect live HTML,
                      Flexbox alignment, typography, and SVG vectors in the
                      browser.
                    </div>
                  </div>
                </div>
                <div className="flow-row flow-row-lined">
                  <span className="flow-num flow-num-dark">3</span>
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
        </div>
      </section>

      <section className="flex flex-col gap-16 py-4" aria-label="Portal features">
        <div className="section-intro">
          <span className="hero-eyebrow">
            <span className="eyebrow-rule" aria-hidden="true" />
            <span>Features &amp; Architecture</span>
            <span className="eyebrow-rule" aria-hidden="true" />
          </span>
          <h2 className="section-heading">
            Built for pixel-true browser previews
          </h2>
        </div>
        <FeatureUIRow
          eyebrow="For Figma Designers"
          title="Inspect frames as real HTML & CSS"
          body="Portal extracts typography, Flexbox Auto Layout, gradients, shadows, and vector SVGs straight from your Figma Desktop selection into a live browser DOM."
          visual={
            <ChecklistVisual
              title="Portal render pipeline"
              rows={[
                { label: "Typography & fonts", value: "Matched" },
                { label: "Auto Layout flex", value: "CSS Flexbox" },
                { label: "Gradients & vectors", value: "Native SVG" },
                { label: "Live edit sync", value: "WebSocket" },
              ]}
              stat={{ value: 250, suffix: "ms", label: "Live edit debounce" }}
            />
          }
        />
        <FeatureUIRow
          reverse
          tone="night"
          eyebrow="Isolated Workspaces"
          title="Private per-user URLs with 24h TTL"
          body="Every Figma Desktop installation generates a constant 64-character hashed userId stored locally. Your preview sessions stay private and auto-expire after 24 hours."
          visual={
            <TimelineVisual
              title="Session & asset retention"
              stages={[
                { label: "Active live sync", units: 8 },
                { label: "Private preview cache", units: 16 },
              ]}
              total={24}
              unitLabel="hours"
              note="Sessions, HTML, and assets auto-delete after 24h"
            />
          }
        />
        <FeatureUIRow
          tone="royal"
          eyebrow="Typography Fidelity"
          title="Exact font families, sizes & tracking"
          body="Text layers preserve font family, weight, line height, letter spacing, and text box widths so headings and body copy render true to your Figma canvas."
          visual={
            <TypographyVisual
              title="Extracted text styles"
              specimens={[
                {
                  role: "Display",
                  sample: "Pixel-true headings",
                  meta: "Inter · 32px / 700 · -0.03em · 420px",
                },
                {
                  role: "Body",
                  sample: "Balanced reading rhythm",
                  meta: "Inter · 15px / 400 · 1.6 line-height",
                },
                {
                  role: "Mono",
                  sample: "tabular-nums · 12px",
                  meta: "JetBrains Mono · 12px / 500 · 280px",
                },
              ]}
            />
          }
        />
        <FeatureUIRow
          reverse
          tone="night"
          eyebrow="Auto Layout & Flex"
          title="Figma Auto Layout maps to CSS Flexbox"
          body="Horizontal, vertical, and space-between frames translate directly into Flexbox containers with exact padding, alignment, and gap spacing."
          visual={
            <FlexLayoutVisual
              title="Hero Container"
              cssRule="display: flex; flex-direction: row; gap: 12px; padding: 16px;"
              items={["Nav Bar", "Copy Block", "Action Pill"]}
            />
          }
        />
        <FeatureUIRow
          tone="royal"
          eyebrow="Instant Live Sync"
          title="Zero-export updates as you design"
          body="Keep the Portal plugin open while editing your selected frame. Changes debounce in 250ms and stream straight to your open browser preview."
          visual={
            <LiveSyncVisual
              title="WebSocket revision stream"
              revisions={[
                { rev: "rev 3", change: "Updated hero padding", time: "just now" },
                { rev: "rev 2", change: "Adjusted heading tracking", time: "4s ago" },
                { rev: "rev 1", change: "Initial snapshot uploaded", time: "18s ago" },
              ]}
            />
          }
        />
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
    </div>
  );
}
