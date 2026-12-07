"use client";

import { useState } from "react";

const LAYERS = [
  { name: "Hero Frame", css: "display: flex; gap: 16px;" },
  { name: "Action Pill", css: "border-radius: 9999px;" },
  { name: "Vector Icon", css: "vector-effect: non-scaling-stroke;" },
];

export function FeaturesBento() {
  const [activeLayer, setActiveLayer] = useState(0);
  const [rev, setRev] = useState(4);
  const [copiedMini, setCopiedMini] = useState(false);

  const cycleLayer = () => setActiveLayer((i) => (i + 1) % LAYERS.length);
  const bumpRev = () => setRev((r) => r + 1);

  const handleMiniCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCopiedMini(true);
    setTimeout(() => setCopiedMini(false), 1100);
  };

  return (
    <section className="features-grid" aria-label="Features and benefits">
      {/* 1. Hybrid DOM + CSS Inspector */}
      <article className="feature-card">
        <div
          className="mock-stage mock-inspector"
          onClick={cycleLayer}
          role="button"
          tabIndex={0}
          aria-label="Cycle inspected Figma layer"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              cycleLayer();
            }
          }}
        >
          <div className="mock-layers">
            {LAYERS.map((layer, idx) => (
              <div
                key={layer.name}
                className="mock-layer-row"
                data-active={idx === activeLayer ? "true" : undefined}
              >
                <span className="mock-layer-dot" aria-hidden="true" />
                <span>{layer.name}</span>
              </div>
            ))}
          </div>
          <div className="mock-code-chip">
            <code key={activeLayer} className="mock-code-text">
              {LAYERS[activeLayer].css}
            </code>
          </div>
        </div>
        <div className="feature-title">Real HTML, CSS &amp; SVG</div>
        <p className="feature-copy">
          Auto Layout frames compile to Flexbox, text preserves font metrics,
          and icons export as crisp SVGs. Click to cycle layers.
        </p>
      </article>

      {/* 2. Live Sync Stream */}
      <article className="feature-card">
        <div
          className="mock-stage mock-sync"
          onClick={bumpRev}
          role="button"
          tabIndex={0}
          aria-label="Simulate live sync revision"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              bumpRev();
            }
          }}
        >
          <div className="mock-rail-row">
            <span className="mock-node">Figma</span>
            <span className="mock-rail" aria-hidden="true">
              <span className="mock-packet" />
            </span>
            <span className="mock-node mock-node-dark">Browser</span>
          </div>
          <div className="mock-rev-row">
            <span key={rev} className="mock-rev-badge">
              rev {rev}
            </span>
            <span className="mock-rev-text">Auto-synced in 250ms</span>
          </div>
        </div>
        <div className="feature-title">Instant Live Sync</div>
        <p className="feature-copy">
          Edits inside your selected root frame debounce and push automatically
          over WebSockets—no manual re-exports.
        </p>
      </article>

      {/* 3. Private Workspace Stack */}
      <article className="feature-card">
        <div className="mock-stage mock-privacy">
          <div className="mock-url-bar">
            <span className="mock-lock" aria-hidden="true" />
            <span className="mock-url-text">
              liveportalui.vercel.app/u-9f3c…
            </span>
            <button
              type="button"
              className="mock-ttl-btn"
              onClick={handleMiniCopy}
            >
              {copiedMini ? "Copied" : "24h"}
            </button>
          </div>
          <div className="mock-stack">
            <div className="mock-mini-card mock-mini-back" aria-hidden="true" />
            <div className="mock-mini-card mock-mini-front">
              <span>Checkout Flow</span>
              <span className="mock-live-tag">live</span>
            </div>
          </div>
        </div>
        <div className="feature-title">Isolated &amp; Ephemeral</div>
        <p className="feature-copy">
          Each Figma Desktop install gets a 64-char hashed workspace ID, and
          sessions auto-expire after 24 hours.
        </p>
      </article>
    </section>
  );
}
