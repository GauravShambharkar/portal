# 09 --- Security and Reliability

## 1. Security objective

Portal is a local developer/designer tool. It should accept design data
from its own Figma plugin without becoming an open local service that
arbitrary websites or processes can control.

## 2. Local network protection

-   Bind to `127.0.0.1` by default.
-   Use a per-run or per-session random capability token.
-   Require authorization for state-changing API requests and WebSocket
    messages.
-   Validate `Origin` where applicable, while not treating Origin as the
    only security control.
-   Restrict CORS to the required plugin origin(s) and local preview
    origin.
-   Do not expose the service to external interfaces by default.
-   Avoid predictable unauthenticated control endpoints.

The plugin's ability to contact localhost must be configured using the
currently supported Figma manifest/network permission mechanism. Verify
the current official requirements during implementation.

## 3. Input validation

Treat all incoming design payloads and asset content as untrusted input.

Validate: - Protocol version. - Schema version. - Session ID format. -
Node types and property shapes. - Maximum tree depth. - Maximum node
count. - Maximum payload size. - Asset count and asset size. - MIME type
and file extension consistency. - Numeric values and dimensions. -
Revision ordering.

Reject malformed payloads with useful errors.

## 4. HTML, CSS and SVG safety

-   Escape text before inserting it into HTML.
-   Never interpret Figma text content as executable HTML.
-   Do not execute JavaScript supplied by the design payload.
-   Generate CSS from validated values rather than concatenating
    arbitrary input.
-   Sanitize SVG before serving it.
-   Reject dangerous or unexpected asset formats.
-   Use a restrictive Content Security Policy where practical.
-   Keep preview content isolated from the Portal engine's privileged
    control surface.

An iframe with an appropriate sandbox policy can help isolate rendered
content. Test the exact permissions required for local assets and
browser features rather than granting broad sandbox permissions.

## 5. File system safety

-   Resolve asset paths within the session's designated directory.
-   Prevent path traversal.
-   Do not accept arbitrary output paths from the plugin.
-   Use generated asset names or IDs.
-   Write updates atomically.
-   Clean up old sessions safely.

## 6. Reliability

Handle: - Local engine not started. - Port already in use. - Plugin
closed. - WebSocket disconnected. - Browser tab closed. - Invalid
snapshot. - Asset export failure. - Rendering exception. - Out-of-order
update. - Preview root deleted. - Local storage full or unwritable.

Keep the last valid preview available when an update fails.

## 7. Observability

Log: - Session creation and closure. - Snapshot revision
accepted/rejected. - Extraction and render duration. - Asset transfer
failures. - WebSocket connection lifecycle. - Unsupported-property
warnings. - Render errors.

Avoid logging private design content unnecessarily. Prefer IDs, counts,
timings and error codes.

## 8. User-facing reliability states

The UI should distinguish: - Connected and live. - Connected but
rendering. - Disconnected; showing last successful preview. - Stale
preview. - Unsupported design properties. - Failed update with retry
available.

Do not display a success state until the engine confirms that it
accepted and rendered the revision.
