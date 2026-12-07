"use client";

import { useState } from "react";

const LAYERS = [
  { name: "Hero Frame", css: "display: flex; gap: 16px;" },
  { name: "Mesh Gradient", css: "linear-gradient(135deg, #6366f1, #ec4899)" },
  { name: "Vector Icon", css: "vector-effect: non-scaling-stroke;" },
];

const TYPE_SPECIMENS = [
  {
    id: "display",
    label: "Display",
    sample: "Pixel-true headings.",
    fontFamily: "system-ui, -apple-system, sans-serif",
    fontSize: "20px",
    fontWeight: 700,
    letterSpacing: "-0.03em",
    lineHeight: "1.15",
    metrics: "Inter · 32px / 700 · -0.03em · 420px",
  },
  {
    id: "editorial",
    label: "Serif",
    sample: "Editorial contrast.",
    fontFamily: "Georgia, Cambria, serif",
    fontSize: "19px",
    fontWeight: 500,
    letterSpacing: "-0.01em",
    lineHeight: "1.2",
    metrics: "Georgia · 24px / 500 · -0.01em · 360px",
  },
  {
    id: "mono",
    label: "Mono",
    sample: "font-variant: tabular;",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: "15px",
    fontWeight: 500,
    letterSpacing: "-0.01em",
    lineHeight: "1.35",
    metrics: "Mono · 14px / 500 · tabular · 280px",
  },
] as const;

const LAYOUT_MODES = [
  {
    id: "row",
    label: "Row",
    css: "display: flex; flex-direction: row; gap: 10px;",
  },
  {
    id: "column",
    label: "Column",
    css: "display: flex; flex-direction: column; gap: 6px;",
  },
  {
    id: "space",
    label: "Space Between",
    css: "display: flex; justify-content: space-between;",
  },
] as const;

export function FeaturesBento() {
  const [activeLayer, setActiveLayer] = useState(0);
  const [rev, setRev] = useState(4);
  const [copiedMini, setCopiedMini] = useState(false);
  const [typeIdx, setTypeIdx] = useState(0);
  const [layoutIdx, setLayoutIdx] = useState(0);

  const cycleLayer = () => setActiveLayer((i) => (i + 1) % LAYERS.length);
  const bumpRev = () => setRev((r) => r + 1);

  const handleMiniCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCopiedMini(true);
    setTimeout(() => setCopiedMini(false), 1100);
  };

  const currentType = TYPE_SPECIMENS[typeIdx];
  const currentLayout = LAYOUT_MODES[layoutIdx];

  return (
    <section className="features-bento" aria-label="Features and benefits">
      {/* 1. Hybrid DOM + CSS Inspector */}
      <article className="feature-card span-2">
        <div
          className="mock-stage mock-inspector mock-wash-violet"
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
          Auto Layout frames compile to Flexbox, gradients stay CSS-native, and
          vectors export as crisp SVGs. Click to cycle layers.
        </p>
      </article>

      {/* 2. Live Sync Stream */}
      <article className="feature-card span-2">
        <div
          className="mock-stage mock-sync mock-glow-emerald"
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
      <article className="feature-card span-2">
        <div className="mock-stage mock-privacy mock-wash-amber">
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

      {/* 4. Typography & Font Replication (Wide) */}
      <article className="feature-card span-3">
        <div className="mock-stage mock-typography mock-wash-rose">
          <div className="mock-viewport-bar">
            <div className="mock-vp-pills" role="group" aria-label="Typography style">
              {TYPE_SPECIMENS.map((spec, idx) => (
                <button
                  key={spec.id}
                  type="button"
                  className="mock-vp-btn"
                  data-selected={idx === typeIdx ? "true" : undefined}
                  onClick={() => setTypeIdx(idx)}
                >
                  {spec.label}
                </button>
              ))}
            </div>
            <span className="mock-type-tag">Aa</span>
          </div>

          <div className="mock-type-canvas">
            <div
              key={currentType.id}
              className="mock-type-sample"
              style={{
                fontFamily: currentType.fontFamily,
                fontSize: currentType.fontSize,
                fontWeight: currentType.fontWeight,
                letterSpacing: currentType.letterSpacing,
                lineHeight: currentType.lineHeight,
              }}
            >
              {currentType.sample}
            </div>
            <div key={`${currentType.id}-meta`} className="mock-type-metrics">
              {currentType.metrics}
            </div>
          </div>
        </div>
        <div className="feature-title">Typography &amp; Font Fidelity</div>
        <p className="feature-copy">
          Replicates font families, sizes, weights, letter spacing, line height,
          and text box widths directly from your Figma text layers.
        </p>
      </article>

      {/* 5. Auto Layout & Flex Replication (Wide) */}
      <article className="feature-card span-3">
        <div className="mock-stage mock-layout mock-glow-indigo">
          <div className="mock-viewport-bar">
            <div className="mock-vp-pills" role="group" aria-label="Flex layout mode">
              {LAYOUT_MODES.map((mode, idx) => (
                <button
                  key={mode.id}
                  type="button"
                  className="mock-vp-btn"
                  data-selected={idx === layoutIdx ? "true" : undefined}
                  onClick={() => setLayoutIdx(idx)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <span className="mock-layout-tag">Flex</span>
          </div>

          <div
            className="mock-layout-canvas"
            data-mode={currentLayout.id}
          >
            <div className="mock-layout-item mock-item-a" />
            <div className="mock-layout-item mock-item-b" />
            <div className="mock-layout-item mock-item-c" />
          </div>

          <div className="mock-code-chip">
            <code key={currentLayout.id} className="mock-code-text">
              {currentLayout.css}
            </code>
          </div>
        </div>
        <div className="feature-title">Auto Layout &amp; Flex Fidelity</div>
        <p className="feature-copy">
          Horizontal, vertical, and spaced Figma Auto Layout frames translate
          directly into CSS Flexbox with exact padding and gaps.
        </p>
      </article>
    </section>
  );
}
