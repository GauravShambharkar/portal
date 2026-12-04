# 10 --- Roadmap and Acceptance Criteria

## 1. Implementation strategy

Build Portal in vertical slices. First prove that the local preview
pipeline works, then connect Figma, then improve fidelity and
synchronization.

Do not attempt a complete design renderer before the first end-to-end
preview works.

## Phase 0 --- Contracts and technical spike

Tasks: - Confirm current Figma Plugin API and manifest networking
requirements. - Create a small Figma plugin that reads a selected
frame. - Confirm localhost connectivity from the plugin context. - Test
export of a text node, image and vector. - Define initial protocol and
Portal IR types.

Exit criteria: - A test plugin can extract a small frame and transfer a
valid payload to a local test server.

## Phase 1 --- Local preview infrastructure

Tasks: - Create Node.js + TypeScript local engine. - Add health
endpoint. - Add session creation. - Accept a simple HTML/CSS fixture. -
Serve a preview page. - Add WebSocket browser notification. - Add basic
session cleanup.

Exit criteria: - A test client can send HTML/CSS to Portal and see it
rendered in localhost. - A new revision causes the browser to update.

## Phase 2 --- Figma integration

Tasks: - Build plugin UI and plugin execution code. - Detect selected
frame. - Extract a basic node tree. - Export required image assets. -
Send the initial snapshot to Portal. - Open the corresponding preview
URL.

Exit criteria: - A simple Figma frame with text, rectangles and images
appears in the browser.

## Phase 3 --- Portal IR and hybrid renderer

Tasks: - Finalize versioned Portal IR. - Add runtime schema
validation. - Implement text and shape rendering. - Implement auto
layout mapping. - Add image and SVG assets. - Add typography, fills,
borders, radii and shadows. - Add fallback diagnostics.

Exit criteria: - A representative collection of common UI designs
renders with documented fidelity limitations.

## Phase 4 --- Automatic synchronization

Tasks: - Subscribe to supported Figma document-change events. - Filter
changes against the active preview root. - Debounce event bursts. -
Re-extract and send updated snapshots. - Add revision ordering and
acknowledgements. - Update the browser. - Add reconnect and full-resync
behavior.

Exit criteria: - Text, color, layout, add, delete and image changes
inside the preview root appear in the browser without manual export.

## Phase 5 --- Designer experience

Tasks: - Original-size and fit modes. - Viewport presets. - Section and
full-frame preview. - Multiple sessions if stable. - Clear plugin status
and diagnostics. - Error recovery and session cleanup.

Exit criteria: - A designer can use Portal in a repeatable workflow
without needing to understand its internal architecture.

## 2. V1 acceptance checklist

### Figma integration

-   [ ] Plugin can be opened from Figma.
-   [ ] Selected supported frame can be detected.
-   [ ] Selected section can be previewed independently.
-   [ ] Nested children are extracted.
-   [ ] Required image/vector assets are transferred.
-   [ ] Unsupported selections show clear guidance.

### Rendering

-   [ ] Text renders as HTML.
-   [ ] Common layout renders using CSS.
-   [ ] Auto layout is represented using appropriate browser layout
    rules.
-   [ ] Images load correctly.
-   [ ] Vector fallback works.
-   [ ] Typography properties are preserved where possible.
-   [ ] Unsupported effects produce diagnostics.

### Synchronization

-   [ ] Initial snapshot creates a preview.
-   [ ] Relevant edits trigger automatic updates.
-   [ ] Unrelated document edits do not unnecessarily replace the
    preview.
-   [ ] Revision ordering prevents stale updates.
-   [ ] Reconnection triggers a full resync.
-   [ ] Last successful preview remains available after a failed update.

### Browser experience

-   [ ] Preview uses a stable localhost URL.
-   [ ] Original frame dimensions are preserved.
-   [ ] Fit and actual-size modes work.
-   [ ] Viewport presets work.
-   [ ] Sections and complete frames can be previewed.

### Security and stability

-   [ ] Local server binds to loopback by default.
-   [ ] Mutating requests are authenticated.
-   [ ] Payloads and assets are validated.
-   [ ] SVG and text are safely handled.
-   [ ] Session files cannot escape the storage root.
-   [ ] Errors are visible and recoverable.

## 3. Recommended first demo

Build one end-to-end demo before broadening the renderer:

1.  Create a Figma frame measuring 1440 × 650.
2.  Add a background, heading, paragraph, button and image.
3.  Select the frame and launch Portal.
4.  Confirm the browser shows a real HTML/CSS representation.
5.  Change the heading text in Figma.
6.  Confirm the browser updates automatically.
7.  Change the background color.
8.  Confirm the browser updates again.
9.  Close the plugin and confirm the last preview remains available with
    a disconnected/stale status.

This demo validates the central product promise.
