# Portal V1 --- Documentation Index

Portal is a Figma-to-browser live preview tool for UI/UX designers.

Its purpose is to let a designer select a frame or section in Figma,
preview it in a real browser on their local machine, and see relevant
design changes reflected automatically while the Figma plugin remains
active.

Portal is **not primarily a Figma-to-code generator**. Its V1 priority
is accurate browser representation of a design, using native HTML/CSS
wherever practical and SVG or raster fallbacks where necessary.

## Product decisions

-   Product name: **Portal**
-   Initial integration: **Figma**
-   Target user: UI/UX designers
-   Preview scope: individual sections/components and complete
    frames/pages
-   Rendering strategy: hybrid HTML + CSS + SVG + image fallback
-   Synchronization: automatic, with a manual recovery/refresh control
-   Preview location: local browser served by a local Portal engine
-   Frontend framework requirement: none for the preview output

## Read the documentation in this order

  -------------------------------------------------------------------------
  File                                      Purpose
  ----------------------------------------- -------------------------------
  `01-product-vision-and-scope.md`          Product purpose, users,
                                            principles and V1 boundaries

  `02-user-workflow.md`                     End-to-end designer experience

  `03-system-architecture.md`               Components, responsibilities
                                            and data flow

  `04-figma-plugin.md`                      Plugin responsibilities,
                                            extraction and lifecycle

  `05-design-data-model.md`                 Normalized internal
                                            representation (Portal IR)

  `06-rendering-engine.md`                  How design data becomes browser
                                            content

  `07-realtime-sync.md`                     Initial snapshot, change
                                            detection and update strategy

  `08-local-preview-server.md`              Local server, sessions, routes
                                            and browser behavior

  `09-security-and-reliability.md`          Local security, validation and
                                            failure recovery

  `10-roadmap-and-acceptance-criteria.md`   Phased implementation and
                                            definition of done

  `11-agent-implementation-guidelines.md`   Instructions for an AI coding
                                            agent working on Portal
  -------------------------------------------------------------------------

## Core architecture in one sentence

The Figma plugin extracts the selected design as structured node data
and assets; the local Portal engine normalizes and renders that data
into HTML, CSS, SVG and image assets; the browser displays the result
and receives updates over a local real-time connection.

## Important implementation rule

Do not assume Figma provides production-ready HTML/CSS for arbitrary
frames. Portal must interpret Figma's node tree and supported
properties, then generate its own browser representation.

## Status

These documents define the intended V1 architecture and workflow. They
are an implementation blueprint, not a claim that the application has
already been built. Validate exact Figma Plugin API capabilities and
manifest permissions against the current official documentation during
implementation.
