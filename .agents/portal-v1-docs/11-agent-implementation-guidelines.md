# 11 --- AI Agent Implementation Guidelines

## 1. Mission

Implement Portal V1 according to the product and architecture documents
in this directory.

Portal is a Figma-to-browser live preview system for UI/UX designers. It
extracts selected Figma designs, converts them into a normalized design
representation, renders them as browser content and synchronizes updates
to localhost.

## 2. Source of truth

Read these documents before making architectural changes: 1.
`01-product-vision-and-scope.md` 2. `02-user-workflow.md` 3.
`03-system-architecture.md` 4. `05-design-data-model.md` 5.
`06-rendering-engine.md` 6. `07-realtime-sync.md` 7.
`09-security-and-reliability.md` 8.
`10-roadmap-and-acceptance-criteria.md`

If implementation details conflict, preserve the confirmed product
decisions and ask for clarification before changing product scope.

## 3. Non-negotiable decisions

-   Product name is Portal.
-   V1 design source is Figma.
-   Primary integration is a Figma plugin.
-   Preview selected sections and complete frames.
-   Use hybrid rendering: native HTML/CSS first, SVG/image fallback when
    appropriate.
-   Synchronization is automatic while the plugin is active.
-   Browser preview is served locally.
-   Generated preview output must not require React, Next.js or another
    frontend framework.
-   Figma design data, not generated HTML, is the source of truth.
-   Portal IR separates Figma extraction from browser rendering.

## 4. Engineering rules

-   Use TypeScript for plugin and local engine code.
-   Keep modules small and responsibilities explicit.
-   Define shared protocol types once.
-   Validate all runtime messages and payloads.
-   Version the design schema and protocol.
-   Keep Figma API objects out of the renderer.
-   Keep generated preview files separate from application source.
-   Use stable source node IDs for renderer mapping.
-   Prefer full-root re-rendering before complex incremental DOM
    patching.
-   Add tests for each renderer mapping.
-   Report unsupported properties rather than silently ignoring them.
-   Do not add a database unless a demonstrated requirement needs one.
-   Do not add a framework to the generated preview.

## 5. Implementation workflow for the agent

For each task: 1. Read the relevant architecture documents. 2. Inspect
the existing repository before changing files. 3. Identify the smallest
vertical slice that proves the task. 4. State assumptions when Figma API
details are uncertain. 5. Check current official Figma Plugin API
documentation for API and manifest details. 6. Implement types and
validation before relying on loosely typed payloads. 7. Add tests for
success, invalid input and failure recovery. 8. Run relevant checks and
report their actual results. 9. Update the relevant documentation if
architecture or contracts change.

## 6. Avoid these mistakes

-   Do not claim Figma exports arbitrary frames as ready-to-use
    HTML/CSS.
-   Do not render every design as one screenshot.
-   Do not flatten all auto layout into absolute coordinates.
-   Do not assume a fixed Figma frame reveals responsive intent.
-   Do not execute arbitrary design text as HTML or JavaScript.
-   Do not assume the Figma plugin remains active after it closes.
-   Do not send the entire Figma document when only one selected root is
    needed.
-   Do not implement node-level diffing before reliable snapshots work.
-   Do not silently substitute missing fonts or unsupported effects
    without diagnostics.
-   Do not claim pixel-perfect output without testing.

## 7. Definition of a completed engineering task

A task is complete only when: - Its behavior matches the relevant
product requirement. - Types and runtime validation are updated where
needed. - Relevant automated tests pass. - Errors are handled visibly. -
Security implications have been considered. - Documentation reflects any
changed contract. - The agent reports what changed and what was actually
verified.

## 8. First implementation assignment

Start with Phase 0 and Phase 1: - Inspect the repository (or create the
initial monorepo if empty). - Verify Figma's current
local-network/plugin requirements. - Define the first protocol and
minimal Portal IR. - Build the local engine with health, session and
preview routes. - Accept a simple HTML/CSS fixture. - Serve it on
localhost. - Add a WebSocket notification that causes the browser to
update when a new revision is accepted.

Do not start by attempting to render every Figma node. First prove the
local preview infrastructure end to end.
