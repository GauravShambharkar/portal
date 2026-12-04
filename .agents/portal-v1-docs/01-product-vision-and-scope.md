# 01 --- Product Vision and V1 Scope

## 1. Product definition

**Portal** is a live browser-preview companion for UI/UX designers
working in Figma.

A designer creates a frame or section in Figma and wants to see how that
design appears in an actual browser. Portal transfers the selected
design's structure and assets to a local engine, which generates a
browser-renderable version and serves it on localhost.

The designer continues working in Figma. While the Portal plugin is
running, relevant changes are synchronized to the browser preview
automatically.

## 2. The problem

A design can look correct inside a design canvas but look different when
represented in a browser. Designers need a quick way to validate layout,
typography, spacing, assets and visual composition in a real browser
before handing work to developers.

The current manual process can involve exporting assets, rebuilding
markup, writing CSS or asking a developer to create a preview. Portal
aims to remove that friction for visual validation.

## 3. Product positioning

-   **Figma is where designers create.**
-   **Portal is where designers validate.**

Portal should complement Figma, not replace it. It is not intended to
become another design editor.

## 4. Target user

Primary V1 user: UI/UX designers who create web or app interfaces in
Figma and want to inspect their work in a browser.

Typical use cases: - Preview a hero section. - Preview a navigation bar,
card, form or other component. - Preview a complete landing page or
dashboard frame. - Check the original frame dimensions in a browser. -
See design edits reflected without repeating a manual export. - Inspect
a design at other browser viewport sizes.

## 5. Confirmed V1 product decisions

  Decision                V1 choice
  ----------------------- ---------------------------------------------
  Design source           Figma
  Integration             Figma plugin
  Preview scope           Selected sections and complete frames/pages
  Rendering               Hybrid: HTML/CSS first, SVG/image fallback
  Synchronization         Automatic while plugin is active
  Browser output          Actual browser-rendered document
  Hosting                 Local Portal engine and localhost
  Framework requirement   No framework required for generated preview

## 6. Product principles

1.  **Low-friction workflow:** select a frame and start previewing.
2.  **Design fidelity first:** preserve the visible design as closely as
    practical.
3.  **Browser-native output:** use real DOM, CSS and browser assets
    wherever possible.
4.  **No false responsiveness:** a fixed-size frame does not reveal
    every responsive rule.
5.  **Explicit preview root:** the frame selected for preview remains
    the preview target until the designer changes it intentionally.
6.  **Incremental improvement:** start with reliable whole-frame
    updates, then optimize to node-level patches.
7.  **Graceful limitations:** unsupported effects must use a fallback or
    be reported, not silently discarded.

## 7. V1 non-goals

Do not expand V1 into: - A general-purpose Figma-to-production-code
generator. - A replacement for Figma's design canvas. - A complete
application runtime that invents backend behavior. - A collaborative
cloud-hosted preview platform. - A universal converter for every Figma
feature. - Automatic inference of all responsive breakpoints and
interaction states. - A full visual regression testing suite.

## 8. Success definition

A designer can open the Portal plugin, select a Figma frame or section,
launch a localhost preview, and see a useful browser representation.
While the plugin remains active, relevant edits are reflected
automatically. The output uses real browser elements where practical and
clearly handles unsupported visual features.
