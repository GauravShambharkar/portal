---
name: portalui_brandguide
description: Portal UI/UX Brand Guidelines extracted from the landing page (apps/web). Use when designing or updating any Portal web route, empty state, 404, or workspace UI so all surfaces, typography, pills, and micro-animations stay cohesive.
---

# Portal UI/UX Brand Guidelines

This guide captures the visual language and interaction standards of **Portal** (`apps/web`), grounded in `@ui-sdk/react`, `better-ui`, and `emil-design-eng`.

## 1. Color Tokens & Surfaces

- **Landing Shell Canvas (`.landing-shell`)**:
  - Base: `#0b1424`
  - Ambient Radial + Vertical Gradient:
    - `radial-gradient(ellipse 80% 45% at 50% 0%, rgba(29, 58, 138, 0.55), transparent 70%)`
    - `radial-gradient(ellipse 65% 40% at 85% 45%, rgba(29, 58, 138, 0.35), transparent 70%)`
    - `linear-gradient(180deg, #0b1424 0%, #102046 38%, #1d3a8a 72%, #0b1424 100%)`
  - Primary Ink on `.landing-shell`: `#ffffff`
  - Secondary Ink on `.landing-shell`: `rgba(255, 255, 255, 0.72)`
  - Muted Ink on `.landing-shell`: `rgba(255, 255, 255, 0.6)`–`0.68`
  - Glass Surfaces & Rings: `rgba(255, 255, 255, 0.05)`–`0.08` fill with `0 0 0 1px rgba(255, 255, 255, 0.12)`–`0.14` hairline ring (hover `0.14` fill / `0.24` ring)
  - Primary CTA inside `.landing-shell`: `#ffffff` fill with `#0b1424` text
  - Scrollbars: `8px` thin pill thumb (`rgba(255, 255, 255, 0.2)`, hover `0.36`) inset with `2px solid #0b1424` on a `#0b1424` track (`scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.22) #0b1424`)
- **Matte Gradient Black (Status / Live Pill)**:
  - Background: `linear-gradient(180deg, #262629 0%, #111827 100%)`
  - Text: `#f9fafb`
  - Depth: `inset 0 1px 0 oklch(1 0 0 / 0.1), 0px 0px 0px 1px oklch(0 0 0 / 0.14), 0px 2px 4px -1px oklch(0 0 0 / 0.18)`
  - Sheen: subtle diagonal `::after` shimmer (`oklch(1 0 0 / 0.16)`) over `3s var(--ease-out) infinite` (disabled under `prefers-reduced-motion: reduce`).
- **Hairline Shadow Rings (No Harsh Borders)**:
  - Always use `border: 1px solid transparent` paired with multi-layered `oklch` box-shadows:
    - `--ring`: `0px 0px 0px 1px oklch(0 0 0 / 0.06), 0px 1px 2px -1px oklch(0 0 0 / 0.06), 0px 2px 4px 0px oklch(0 0 0 / 0.04)`
    - `--ring-hover`: `0px 0px 0px 1px oklch(0 0 0 / 0.1), 0px 2px 6px -1px oklch(0 0 0 / 0.08), 0px 4px 10px 0px oklch(0 0 0 / 0.05)`
- **Semantic Status Badges**:
  - `live`: `#ecfdf5` bg / `#059669` text
  - `stopped` / `stale`: `#fffbeb` bg / `#d97706` text
  - `error` / danger: `#fef2f2` bg / `#dc2626` text with `0 0 0 1px oklch(0.55 0.22 25 / 0.2)` ring

## 2. Concentric Radii & Layout Rhythm

- **Page Container**: Centered column (`max-width: 960px` for marketing/landing, `760px` for focused workspace/utility views), `padding: 28px 24px 64px`, vertical `gap: 32px–48px`.
- **Concentric Surface Nesting (`outerRadius = innerRadius + padding`)**:
  - Outer `.workbench` / `.surface` container: `border-radius: 22px; padding: 10px; background: var(--surface); box-shadow: var(--ring);`
  - Inner cards / panels (`.workbench-panel`, `.session-card`, `.empty`): `border-radius: 12px; padding: 14px; background: var(--bg); box-shadow: var(--ring);`
  - Standalone feature cards (`.metric-card`): `border-radius: 16px; padding: 14px;`
  - Popovers & Modal Dialogs: `border-radius: 18px–22px`, `overscroll-behavior: contain`.
  - Pills & Buttons: `border-radius: 9999px` (full capsule).
  - Brand Mark: `28px × 28px`, `border-radius: 8px`, `overflow: hidden`, `box-shadow: var(--ring)`, rendering `/logo.jpg`.

## 3. Typography & Optical Alignment

- **Font Stack**: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` with `-webkit-font-smoothing: antialiased`.
- **Headings**: Tight negative letter-spacing (`-0.035em` for hero H1, `-0.03em` for page H1), `font-weight: 600`.
- **Numbers & IDs**: Always apply `font-variant-numeric: tabular-nums` on counts, revisions, dimensions, and timestamps. Long hashed `userId`s use `overflow-wrap: anywhere` in subtitles and `text-overflow: ellipsis` in compact nav chips.
- **Icons**: `13px–15px` crisp stroke icons using `currentColor` and `vectorEffect="non-scaling-stroke"`; primary CTAs with trailing icons use optical inline padding (`padding-inline-start: 16px; padding-inline-end: 14px;`).

## 4. Motion, Micro-Animations & Accessibility

- **Easing**: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`.
- **Press Feedback**: `.btn-*:active { transform: scale(0.97); }`.
- **Hover Guard**: Wrap hover lift/shadow rules in `@media (hover: hover) and (pointer: fine)` so touch devices never get stuck hover states.
- **Zero-Shift Button States**:
  - Never toggle `display: none` between idle and pending button labels (this causes horizontal layout jumps).
  - Use a CSS Grid stack (`display: inline-grid; grid-area: 1 / 1;`) and cross-fade with `opacity`, `translateY(±4px) scale(0.96)`, and `filter: blur(2px)` over `180ms–200ms var(--ease-out)`.
- **Overlays (Popovers & AlertDialogs)**:
  - Asymmetric enter (`200ms–220ms var(--ease-out)`) and exit (`140ms`) transitions using `[data-starting-style]` and `[data-ending-style]`.
- **Reduced Motion**: Always include `@media (prefers-reduced-motion: reduce)` falling back to `opacity` transitions and disabling `transform`/`filter`/keyframe animations.
