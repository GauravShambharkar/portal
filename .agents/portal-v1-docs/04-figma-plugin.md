# 04 --- Figma Plugin Responsibilities

## 1. Purpose

The Portal Figma plugin is the bridge between the Figma document and the
local Portal engine. It extracts design information and assets; it does
not generate the final browser document itself.

## 2. Plugin responsibilities

1.  Read the current Figma selection.
2.  Choose a supported preview root.
3.  Traverse its descendant node tree.
4.  Extract supported properties into serializable data.
5.  Export image/vector assets where required.
6.  Start or reconnect a preview session.
7.  Listen for document changes while the plugin is active.
8.  Determine whether a change affects the active preview root.
9.  Send snapshots or updates to the local engine.
10. Display connection, progress, warning and error states.

## 3. Node extraction

Extract only the properties needed for rendering. Avoid blindly
serializing complete Figma API objects because they may contain
non-serializable values, large payloads or irrelevant properties.

Potential properties include: - Node ID, type and name. - Parent/child
relationships. - Width, height and relative geometry. - Position and
layout information. - Visibility and opacity. - Fills and strokes. -
Corner radii. - Text characters and text styles. - Auto layout
settings. - Constraints and sizing modes where available. - Effects such
as shadows and blur. - Image references and exported asset
identifiers. - Vector export references.

The exact property availability depends on the Figma node type and
current Plugin API. Implement type-specific extraction and verify every
property against the current official API.

## 4. Asset extraction

Some visual data is better exported than reconstructed.

Examples: - Raster images should be exported or referenced as image
assets. - Complex vectors may be exported as SVG. - Simple geometric
shapes should normally remain native HTML/CSS. - Font files must not be
extracted or redistributed unless licensing and API permissions allow
it.

Asset extraction should be deduplicated. Use stable asset IDs or content
hashes so unchanged assets do not need to be resent for every update.

## 5. Change detection

Use Figma's supported document-change mechanisms while the plugin is
active.

A change event may represent multiple edits and should not be assumed to
map one-to-one to a user action.

Recommended process: 1. Receive document-change notification. 2.
Debounce a short interval to coalesce rapid edits. 3. Determine whether
the changed nodes intersect the preview root or its descendants. 4.
Ignore unrelated changes. 5. Re-extract the affected preview root or
relevant subtree. 6. Send an update with a monotonically increasing
revision number.

If reliable affected-node detection is difficult in the first
implementation, re-extract the complete preview root after relevant
document changes. Correctness is more important than premature
optimization.

## 6. Plugin-to-UI communication

Figma plugin execution code and plugin UI may run in separate contexts.
Use the supported plugin messaging mechanism to pass messages between
them.

Keep responsibilities clear: - Plugin/main context: Figma document API
access and extraction. - Plugin UI: controls, connection feedback and
any UI-side networking that is supported. - Local engine: persistence,
normalization and rendering.

Confirm the exact networking permissions and supported context for local
connections in the current Figma plugin manifest/API documentation
before implementation.

## 7. Plugin lifecycle

The plugin is not a background service. When it closes, live extraction
and synchronization stop.

The local preview engine may continue serving the last successfully
received version. On plugin reopen, reconnect and perform a full
snapshot sync to eliminate stale state.

## 8. Error handling

Handle at least: - No selected node. - Unsupported selection type. -
Empty or hidden frame. - Asset export failure. - Local engine
unavailable. - Network permission or connection failure. - Oversized
payload. - Partial extraction failure. - Plugin closed during
transfer. - Preview root deleted or no longer accessible.

Provide a clear message and a recovery action instead of silently
failing.

## 9. Profile linking (profileToken)

Previews are private to a user's Portal profile (`userId`, shown in the UI
as **Profile Token**). Users should not have to paste or revoke it by hand.

Figma does not expose custom `manifest.json` fields to plugin code at
runtime, and Figma rejects unknown manifest keys (such as `userId` or
`profileToken`) when importing a plugin. The profile token therefore
travels inside the plugin bundle:

1.  Authenticated `GET /download-manifest` returns
    `portalManifest.zip`, an archive with `manifest.json`,
    `src/code.js`, and `src/ui.html`.
2.  Before zipping, the route injects the signed-in user's profile token
    into `src/ui.html` as both
    `<meta name="portal-profile-token" content="u-…">` and
    `window.__PORTAL_PROFILE_TOKEN__`.
3.  `ui.ts` reads that token on boot, auto-fills the **Profile Token**
    input field (masked), persists it, and validates it against the engine.

For local plugin builds, `scripts/bundleUi.mjs` injects a profile token from
`PORTAL_PROFILE_TOKEN` (or legacy `PORTAL_PROFILE_ID` / `PORTAL_USER_ID`) or
`apps/plugin/portal.config.json` (`{ "profileToken": "u-…" }`, copy from
`portal.config.example.json`; git-ignored).

When a profile token is injected, the Revoke control is available so the
user can clear it and enter a token manually. If none is available the
plugin keeps the manual paste / lock / revoke fallback.

