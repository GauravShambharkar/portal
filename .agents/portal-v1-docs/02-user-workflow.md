# 02 --- User Workflow

## 1. Primary workflow

1.  The designer opens a Figma file.
2.  The designer opens the Portal plugin.
3.  The designer selects a frame or section to preview.
4.  The plugin identifies the selected node and validates that it can be
    previewed.
5.  The designer clicks **Preview in Browser**.
6.  The plugin extracts the selected node tree and required assets.
7.  The plugin sends a complete initial snapshot to the local Portal
    engine.
8.  The engine creates a preview session, normalizes the design data and
    renders the output.
9.  Portal opens or updates the browser preview URL.
10. The designer continues editing in Figma.
11. Relevant changes inside the preview root are detected and
    synchronized automatically.
12. The browser updates without requiring another manual export.

## 2. Selecting a preview root

The selected node at the time the designer starts a preview becomes the
**preview root**.

Examples: - Selecting a hero frame previews only that hero. - Selecting
a card component previews only that card. - Selecting a page frame
previews the complete page. - Selecting a nested section previews that
section independently of its parent.

After a preview starts, ordinary selection changes elsewhere in the
Figma canvas must not unexpectedly replace the active preview. The
designer should explicitly choose another node and start or switch the
preview.

## 3. Plugin UI states

The plugin should communicate its state clearly.

  -----------------------------------------------------------------------
  State                   Meaning                 Suggested UI
  ----------------------- ----------------------- -----------------------
  Disconnected            Local Portal engine     Connect / retry
                          cannot be reached       

  Connected               Local engine is         Connected
                          reachable               

  No selection            No supported node is    Select a frame
                          selected                

  Ready                   A supported preview     Preview in Browser
                          root is selected        

  Extracting              Initial design snapshot Preparing preview
                          is being created        

  Rendering               Engine is generating    Rendering
                          browser output          

  Live                    Preview exists and sync Live
                          is active               

  Syncing                 An update is being      Updating preview
                          processed               

  Warning                 Some properties need    View details
                          fallback or are         
                          unsupported             

  Error                   Preview or sync failed  Retry / details
  -----------------------------------------------------------------------

## 4. Preview controls

V1 should provide: - Preview in Browser. - Stop preview / disconnect
session. - Reconnect. - Manual refresh or full resync. - Current preview
root name. - Original frame width and height. - Fit-to-window and
actual-size modes. - Common viewport presets (desktop, tablet and
mobile). - A visible sync/connection status.

Viewport presets change the browser preview viewport. They do not
automatically imply that Portal can infer responsive behavior absent
from the Figma design.

## 5. Multiple preview sessions

V1 may support multiple active preview sessions, each with a unique
session ID and preview root.

For example: - `session-abc` → Hero Section - `session-def` → Dashboard
Page

The plugin UI should make the active session clear. A change to one
preview root must not accidentally update a different session.

If multi-session complexity threatens the first release, implement one
active session first while keeping session IDs in the protocol so the
architecture can expand without redesign.

## 6. Lifecycle expectations

The Figma plugin is not a permanent background daemon. Automatic
synchronization is available while the plugin is running and connected.

If the plugin closes: - The local preview may remain available using its
last received snapshot. - The preview should indicate that it is no
longer receiving live updates. - Reopening the plugin should allow the
user to reconnect and perform a full resync.

The local Portal engine can continue serving the last preview
independently of the plugin lifecycle.
