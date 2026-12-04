# 07 --- Real-Time Synchronization

## 1. Goal

When the designer edits the active preview root in Figma, Portal should
update the browser automatically while the plugin is running.

The Figma document remains the source of truth.

## 2. Recommended strategy: snapshot first, patches later

Use two stages of synchronization maturity.

### V1 initial implementation

-   Send one complete snapshot when preview starts.
-   On relevant changes, debounce and re-extract the active preview
    root.
-   Send a new revision of that root.
-   Re-render the root.
-   Notify the browser to refresh or replace its rendered output.

This approach is simpler and more reliable than implementing
fine-grained DOM patches immediately.

### Later optimization

Introduce node-level updates for changed, added and deleted nodes. Reuse
unchanged assets and renderer output where safe.

Do not make incremental patches a prerequisite for the first working
prototype.

## 3. Event processing

Suggested flow:

``` text
Figma document-change event
  → Collect changed node IDs
  → Debounce event burst
  → Check active preview-root relationship
  → Re-extract preview root
  → Increment revision
  → Send update to engine
  → Validate and normalize
  → Render updated output
  → Notify browser
```

Document-change notifications may be batched. Do not assume one event
equals one user edit.

## 4. Preview-root filtering

Only changes that can affect the active preview root should trigger a
sync.

A change may be relevant if: - The changed node is the root. - The
changed node is a descendant of the root. - A relevant ancestor property
affects the root's rendering context. - The root was deleted or became
invalid.

Unrelated changes elsewhere in the Figma document should be ignored.

If precise filtering is not reliable initially, use a conservative
strategy and re-extract the root when in doubt.

## 5. Message protocol

Every message should have: - Protocol version. - Message type. - Session
ID. - Revision number. - Payload or error details. - Optional
request/correlation ID.

Illustrative message:

``` json
{
  "protocolVersion": 1,
  "type": "preview.snapshot",
  "sessionId": "session-example",
  "revision": 3,
  "payload": {
    "schemaVersion": "1.0",
    "root": {}
  }
}
```

Possible message types: - `connection.hello` - `connection.ready` -
`preview.start` - `preview.snapshot` - `preview.update` -
`preview.stop` - `preview.rendered` - `preview.error` - `sync.status` -
`sync.requestFullSnapshot`

Define message types in a shared package and validate them at runtime.

## 6. Revision handling

Each session should maintain a monotonically increasing revision.

The engine should: - Accept a newer valid revision. - Ignore stale
revisions. - Avoid applying updates out of order. - Request a full
snapshot if it detects a gap or inconsistent state. - Acknowledge
successful processing.

The browser should never display an older revision after a newer
revision has already been accepted.

## 7. Browser update strategy

For early V1: - Engine renders the new output. - Engine sends a small
notification to the browser. - Browser fetches the latest version or
reloads the preview document.

For improved UX: - Preserve browser state where possible. - Update
styles or DOM fragments without full reload when safe. - Keep full
refresh as a recovery mechanism.

Do not implement fragile partial updates before the renderer has stable
element identities.

## 8. Debouncing and backpressure

Rapid drag, resize and text-edit operations can generate many events.

Use: - A short configurable debounce interval. - A per-session update
queue. - Cancellation or replacement of obsolete pending snapshots. -
Payload size limits. - Asset deduplication. - Clear syncing/error state
in the plugin UI.

The latest design state matters more than processing every intermediate
mouse movement.

## 9. Failure recovery

If a message fails: 1. Keep the last successfully rendered preview. 2.
Show that the preview is stale or disconnected. 3. Retry transient
failures with bounded backoff. 4. Offer a manual full resync. 5. Do not
silently discard the latest design state.

When the plugin reconnects, send a full snapshot to restore consistency.
