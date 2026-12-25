# 001 — Refine Download portalManifest.json label & icon stack micro-animation

- **Status**: TODO
- **Commit**: 4f7c777
- **Severity**: MEDIUM
- **Category**: Physicality & origin / Cohesion & tokens / Interruptibility
- **Estimated scope**: 2 files (`apps/web/src/app/portal-ui.css`, `apps/web/src/components/LandingPage.tsx`), ~50 lines changed

## Problem

The hero CTA button in `apps/web/src/components/LandingPage.tsx:151-196` swaps between `"Download portalManifest.json"` and `"Downloaded"` using `.btn-label-stack` and `.btn-icon-stack`, driven by `@ui-sdk/react/button`'s `data-pending` attribute:

```tsx
/* apps/web/src/components/LandingPage.tsx:151-196 — current */
<Button
  className="btn-primary"
  pendingAnnouncement="Downloading portalManifest.json"
  onClick={handleDownloadManifest}
>
  <span className="btn-label-stack w-fit">
    <span data-show="idle">Download portalManifest.json</span>
    <span data-show="pending">Downloaded</span>
  </span>
  <span className="btn-icon-stack" aria-hidden="true">
    <svg data-show="idle" ...>...</svg>
    <svg data-show="pending" ...>
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" vectorEffect="non-scaling-stroke" />
    </svg>
  </span>
</Button>
```

Four issues hurt how this transition feels and behaves:

1. **Awkward left-aligned dead space during swap (`apps/web/src/app/portal-ui.css:1116-1119`)**: Because `.btn-label-stack` is an `inline-grid` locking both spans into `grid-area: 1 / 1` with `justify-self: start`, `"Downloaded"` is far narrower than `"Download portalManifest.json"` and sits pinned to the left edge with ~115px of empty pill before the checkmark icon.
2. **Hardcoded pixel vertical offsets (`apps/web/src/app/portal-ui.css:1078-1105`)**: The idle/pending swap uses `translateY(4px)` / `translateY(-4px)` with `scale(0.96)` instead of height-relative percentages (`translateY(100%)` / `translateY(-100%)` or `translateY(35%)` / `translateY(-35%)`), which couples the motion to a fixed font size and feels timid on a tall primary pill.
3. **Unclipped blur-only crossfade & duplicated CSS selectors (`apps/web/src/app/portal-ui.css:1071-1105`, `1154-1167`)**: The exact same `[data-pending]` rules are duplicated across `.btn-primary`, bare `button`, and `.host-copy-btn` (and `.btn-danger` at `2080-2093`). Meanwhile, the label stack lacks `overflow: hidden`, so vertical travel blurs slightly outside the line box instead of reading as a crisp slot-machine/ticker swap.
4. **Symmetric press/response timing & subtle icon confirmation (`apps/web/src/app/portal-ui.css:1107-1114`)**: Both idle→pending (system confirmation) and pending→idle (reset) run the exact same `opacity 180ms`, `transform 200ms`, `filter 180ms` curve. The checkmark SVG path also fades in flat instead of drawing or settling cleanly on confirmation, while the button does not show an immediate visual confirmation if `handleDownloadManifest` resolves quickly.

Current CSS excerpt:

```css
/* apps/web/src/app/portal-ui.css:1071-1119 — current */
.btn-primary:not([data-pending]) [data-show="pending"],
.btn-primary[data-pending] [data-show="idle"] {
  opacity: 0;
  filter: blur(2px);
  pointer-events: none;
}

.btn-primary:not([data-pending]) [data-show="pending"] {
  transform: translateY(4px) scale(0.96);
}

.btn-primary[data-pending] [data-show="idle"] {
  transform: translateY(-4px) scale(0.96);
}

.btn-label-stack,
.btn-icon-stack {
  display: inline-grid;
  place-items: center;
}

button:not([data-pending]) [data-show="pending"],
button[data-pending] [data-show="idle"] {
  opacity: 0;
  filter: blur(2px);
  pointer-events: none;
}

button:not([data-pending]) [data-show="pending"] {
  transform: translateY(4px) scale(0.96);
}

button[data-pending] [data-show="idle"] {
  transform: translateY(-4px) scale(0.96);
}

.btn-label-stack > span,
.btn-icon-stack > svg {
  grid-area: 1 / 1;
  transition:
    opacity 180ms var(--ease-out),
    transform 200ms var(--ease-out),
    filter 180ms var(--ease-out);
}

.btn-label-stack > span {
  justify-self: start;
  white-space: nowrap;
}
```

## Target

- **Single shared CSS rule** for `[data-pending]` label/icon stacks (removing the redundant `.btn-primary` / `.host-copy-btn` / `button` duplicates while keeping `.btn-danger` untouched unless matching).
- **Zero layout jump, visually balanced centering**: Keep `.btn-label-stack` as `display: inline-grid; overflow: hidden;` with `padding-block: 1px;` (so descenders in `portalManifest.json` aren't clipped) and center the text inside the locked width (`justify-self: center`) on `.btn-primary .btn-label-stack > span` so `"Downloaded"` feels intentionally anchored instead of stranded on the left.
- **Percentage-based vertical swap with subtle blur mask (`filter: blur(2px)`)**:
  - Hidden idle span (while pending): `opacity: 0; filter: blur(2px); transform: translateY(-55%); pointer-events: none;`
  - Hidden pending span (while idle): `opacity: 0; filter: blur(2px); transform: translateY(55%); pointer-events: none;`
  - Visible span: `opacity: 1; filter: blur(0px); transform: translateY(0%);`
- **Strong `ease-out` and crisp duration budget (< 300ms, CSS transitions so rapid clicks retarget without restarting from zero)**:
  - Entering / confirming state (`[data-pending]`): `transform 220ms var(--ease-out), opacity 180ms var(--ease-out), filter 180ms var(--ease-out)`
  - Returning to idle (`:not([data-pending])`): `transform 180ms var(--ease-out), opacity 140ms var(--ease-out), filter 140ms var(--ease-out)` (slightly snappier reset)
- **Checkmark SVG draw-in** using `pathLength="1"` and `stroke-dasharray: 1; stroke-dashoffset` transitioning from `1` → `0` over `240ms var(--ease-out)` with a `40ms` delay when `data-pending` is set, resetting smoothly to `1` on exit.
- **Press feedback** preserved: `.btn-primary:not(:disabled):active { transform: scale(0.97); }` with `transition: transform 140ms var(--ease-out), opacity 140ms ease;` (within the 100–160ms button press budget).
- **Reduced motion preserved & extended**: Under `@media (prefers-reduced-motion: reduce)`, drop `transform`, `filter`, and `stroke-dashoffset` transitions, keeping `opacity 140ms ease` only.

```css
/* target */
.btn-label-stack,
.btn-icon-stack {
  display: inline-grid;
  place-items: center;
  overflow: hidden;
  padding-block: 1px;
}

.btn-label-stack > span,
.btn-icon-stack > svg {
  grid-area: 1 / 1;
  transition:
    opacity 140ms var(--ease-out),
    transform 180ms var(--ease-out),
    filter 140ms var(--ease-out);
}

button[data-pending] .btn-label-stack > span,
button[data-pending] .btn-icon-stack > svg {
  transition:
    opacity 180ms var(--ease-out),
    transform 220ms var(--ease-out),
    filter 180ms var(--ease-out);
}

.btn-label-stack > span {
  justify-self: center;
  white-space: nowrap;
}

button:not([data-pending]) [data-show="pending"],
button[data-pending] [data-show="idle"] {
  opacity: 0;
  filter: blur(2px);
  pointer-events: none;
}

button:not([data-pending]) [data-show="pending"] {
  transform: translateY(55%);
}

button[data-pending] [data-show="idle"] {
  transform: translateY(-55%);
}

.btn-icon-stack > svg[data-show="pending"] path {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 180ms var(--ease-out);
}

button[data-pending] .btn-icon-stack > svg[data-show="pending"] path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 240ms var(--ease-out) 40ms;
}
```

## Repo conventions to follow

- Shared easing token lives in `apps/web/src/app/globals.css:16`:
  ```css
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  ```
  Reuse `var(--ease-out)` everywhere — do not introduce a parallel curve token.
- Reduced-motion overrides live at the bottom of `apps/web/src/app/portal-ui.css:2300-2345`, keeping `opacity 140ms ease` while removing movement (`transform: none !important; filter: none !important;`).
- Exemplary existing press feedback: `.profile-trigger-btn` (`apps/web/src/app/portal-ui.css:597-600`) uses `140ms var(--ease-out)`.

## Steps

1. In `apps/web/src/app/portal-ui.css:1071-1168`, remove the duplicate `.btn-primary:not([data-pending])...` (lines `1071-1084`) and `.host-copy-btn:not([data-pending])...` (lines `1154-1167`) blocks, and replace lines `1086-1119` with the exact target CSS block above (including `overflow: hidden; padding-block: 1px;`, percentage-based `translateY(±55%)`, asymmetric `data-pending` timing, `justify-self: center`, and the `stroke-dashoffset` checkmark rule).
2. In `apps/web/src/app/portal-ui.css:2322-2327` inside `@media (prefers-reduced-motion: reduce)`, add the checkmark path reset so reduced-motion users see the checkmark instantaneously via opacity without stroke motion:
   ```css
   .btn-label-stack > span,
   .btn-icon-stack > svg {
     transition: opacity 140ms ease;
     transform: none !important;
     filter: none !important;
   }

   .btn-icon-stack > svg[data-show="pending"] path {
     stroke-dasharray: none;
     stroke-dashoffset: 0;
     transition: none;
   }
   ```
3. In `apps/web/src/components/LandingPage.tsx:189-192`, add `pathLength={1}` to the checkmark `<path>` inside `<span className="btn-icon-stack" aria-hidden="true">` so `stroke-dasharray: 1` matches the exact geometric length of the checkmark across browsers:
   ```tsx
   <path
     d="M3.5 8.5 6.5 11.5 12.5 4.5"
     pathLength={1}
     vectorEffect="non-scaling-stroke"
   />
   ```
4. Check `apps/web/src/components/LandingPage.tsx:156`: removing the redundant `w-fit` Tailwind class on `<span className="btn-label-stack w-fit">` is optional — keep it or leave it alone since `display: inline-grid` already shrink-wraps to the widest grid child (`"Download portalManifest.json"`).

## Boundaries

- Do NOT modify `BorderBeam`, `handleDownloadManifest`, or the `900ms` confirmation hold in `apps/web/src/components/LandingPage.tsx:48-73`.
- Do NOT touch `.btn-danger[data-pending]` rules in `apps/web/src/app/portal-ui.css:2075-2093`.
- Do NOT change the `<Button>` component import (`@ui-sdk/react/button`) or its `pendingAnnouncement` prop.
- Do NOT add new dependencies (pure CSS transitions + existing SVG attribute only).
- If `apps/web/src/components/ProfileMenuModal.tsx` uses `.btn-label-stack` / `.btn-icon-stack` (lines `106-122`), verify its pending copy-ID checkmark also benefits cleanly; if its text alignment looks off when centered, scope `justify-self: center` to `.btn-primary .btn-label-stack > span` and leave the generic rule as `justify-self: start`.

## Verification

- **Mechanical**:
  - Run `npm run typecheck -w @repo/web` — expect exit code `0`.
  - Confirm no duplicate `button:not([data-pending])` selectors remain outside the single consolidated block.
- **Feel check**:
  - On `/` (signed in), click **Download portalManifest.json** and verify:
    - The pill width stays completely locked (zero horizontal layout jump).
    - `"Download portalManifest.json"` exits upward cleanly inside the masked stack (`translateY(-55%)`) while `"Downloaded"` rises from below (`translateY(55%) → 0%`) centered inside the pill.
    - The checkmark strokes smoothly onto the screen with a slight `40ms` lead-in after the label begins settling.
    - Clicking rapidly mid-transition reverses/retargets smoothly without restarting from zero (CSS transition interruptibility).
  - Open DevTools → **Animations**, set playback to **10%**, and confirm descenders (`p`, `j`) are not clipped by `overflow: hidden` and the `filter: blur(2px)` mask prevents double-exposed overlap.
  - Open DevTools → **Rendering** → emulate `prefers-reduced-motion: reduce`, click again, and confirm all vertical translation, blur, and stroke-draw motion are removed while the `140ms` opacity crossfade remains.
- **Done when**: Mechanical typecheck passes and all four feel-check criteria (including slow-motion descender check and reduced-motion check) pass on `/`.
