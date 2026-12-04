# 03 --- System Architecture

## 1. Architecture overview

Portal V1 contains three main runtime components and a set of shared
packages.

``` text
┌─────────────────────────────┐
│         Figma App           │
│                             │
│  ┌───────────────────────┐  │
│  │    Portal Plugin      │  │
│  │                       │  │
│  │ Selection / extraction│  │
│  │ Change detection      │  │
│  │ Asset export          │  │
│  │ Plugin UI             │  │
│  └───────────┬───────────┘  │
└──────────────┼──────────────┘
               │ HTTP + WebSocket
               │ localhost
┌──────────────▼──────────────┐
│       Portal Engine         │
│                             │
│ API / Connection Manager    │
│ Session Manager             │
│ Design Parser / Validator   │
│ Normalized Design Model     │
│ Hybrid Rendering Engine     │
│ Asset Manager               │
│ Preview HTTP Server         │
└──────────────┬──────────────┘
               │ HTTP
┌──────────────▼──────────────┐
│       Browser Preview       │
│                             │
│ Generated HTML              │
│ Generated CSS               │
│ SVG / image assets          │
│ Preview runtime             │
│ Live update client          │
└─────────────────────────────┘
```

## 2. Component responsibilities

### A. Figma plugin

Responsible for: - Reading the current selection. - Validating the
selected preview root. - Traversing the selected node's descendants. -
Extracting supported visual properties. - Exporting required assets. -
Detecting relevant document changes. - Communicating with the local
engine. - Displaying connection and sync status.

The plugin should not contain the full rendering engine. It should
extract and transmit design information.

### B. Local Portal engine

Responsible for: - Exposing local HTTP endpoints. - Accepting plugin
connections. - Managing preview sessions. - Validating incoming
payloads. - Storing snapshots and assets. - Converting raw Figma data
into Portal's normalized design model. - Rendering HTML, CSS and
fallback assets. - Broadcasting preview updates. - Serving the preview
document and assets.

### C. Browser preview

Responsible for: - Rendering the generated document. - Displaying the
selected design at its intended dimensions. - Supporting fit and
viewport modes. - Receiving update notifications. - Applying updated
markup/styles or requesting refreshed output. - Showing a useful error
state if the preview cannot load.

## 3. Shared packages

Suggested packages:

  -----------------------------------------------------------------------
  Package                             Responsibility
  ----------------------------------- -----------------------------------
  `design-schema`                     Types and validation for Portal's
                                      normalized design model

  `figma-parser`                      Maps extracted Figma properties to
                                      normalized nodes

  `renderer`                          Generates browser output from
                                      normalized nodes

  `asset-manager`                     Stores, references and serves
                                      assets

  `shared`                            Protocol messages, common types,
                                      constants and utilities
  -----------------------------------------------------------------------

Avoid circular dependencies. The renderer should consume the normalized
schema, not depend directly on Figma runtime objects.

## 4. Recommended technology

  Layer                            Technology
  -------------------------------- ---------------------------------
  Figma plugin                     TypeScript
  Plugin UI                        HTML, CSS and TypeScript
  Local engine                     Node.js + TypeScript
  HTTP server                      Express
  Real-time channel                WebSocket (`ws`)
  Internal design representation   Typed JSON
  Rendering output                 HTML + CSS + SVG + image assets
  Asset storage                    Local filesystem
  Preview                          Native browser

A build tool such as Vite may be used for developer convenience and
plugin bundling. The generated preview itself should not require React,
Next.js, Vue or another UI framework.

## 5. Main data flow

### Initial preview

``` text
Figma selection
  → Extract selected node tree
  → Export assets
  → Send full snapshot
  → Validate payload
  → Normalize to Portal IR
  → Render HTML/CSS/SVG
  → Store preview output
  → Serve localhost URL
  → Browser renders preview
```

### Subsequent update

``` text
Figma document change
  → Check whether change affects preview root
  → Re-extract relevant design data
  → Send update
  → Validate and normalize
  → Re-render affected root (initial implementation may re-render full root)
  → Notify browser
  → Browser applies updated output
```

## 6. Architectural boundary

Figma is the design source of truth. Portal's normalized design model is
the rendering input. Generated browser output is derived and can be
rebuilt at any time from the latest accepted snapshot.

Do not treat generated HTML as the canonical design data. Do not attempt
to edit Figma through browser-preview interactions in V1.
