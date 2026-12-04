# Portal V1 --- Product Requirements Document (PRD)

**Document status:** V1 product definition\
**Product:** Portal\
**Initial integration:** Figma\
**Primary audience:** UI/UX designers\
**Platform:** Local application/engine with browser-based preview

------------------------------------------------------------------------

## 1. Executive summary

Portal is a live browser-preview companion for UI/UX designers working
in Figma.

A designer selects a frame or section in Figma and starts a Portal
preview. Portal's Figma plugin extracts the selected design's structure
and required assets, then sends them to a local Portal engine. The
engine converts the design into browser-renderable HTML, CSS, SVG and
image assets and serves the result at a localhost URL.

While the Portal plugin remains open and connected, relevant changes to
the previewed design are synchronized automatically to the browser.

Portal's primary job is to help designers validate how their work
appears in a real browser. It is not intended to replace Figma or to be
a general-purpose production-code generator.

## 2. Problem statement

Designers can create polished interfaces in Figma, but the design canvas
is not the browser. Differences in layout behavior, typography,
rendering, assets and viewport dimensions may become apparent only when
the design is implemented or previewed in a browser.

The usual validation process can require manual asset export, markup and
CSS recreation, developer assistance or repeated handoffs. This makes
quick visual iteration slower than it needs to be.

Portal aims to shorten this loop:

**Design in Figma → Preview in a real browser → Edit in Figma → See the
browser update.**

## 3. Product vision and positioning

### Vision

Make browser validation a natural, low-friction part of the Figma design
workflow.

### Positioning

-   Figma is where designers create.
-   Portal is where designers validate.

Portal complements Figma. It does not replace the design editor, and it
does not claim that every Figma design can be converted perfectly into
production-ready code.

## 4. Target users

### Primary persona: UI/UX designer

A designer who creates web or app interfaces in Figma and wants to
inspect a selected component, section or page in a real browser before
handing it to developers.

### User needs

-   Preview a selected frame without manually rebuilding it.
-   Preview a section independently from its parent page.
-   See the design at its intended frame dimensions.
-   See relevant design edits reflected automatically.
-   Inspect the result in a browser rather than only inside the Figma
    canvas.
-   Test how a design behaves at different browser viewport sizes.
-   Understand when a property cannot be represented accurately.

## 5. Core user stories

1.  As a designer, I want to select a Figma frame and open a browser
    preview so that I can validate it outside the design canvas.
2.  As a designer, I want to select a nested section or component and
    preview it independently so that I can focus on one part of a page.
3.  As a designer, I want the browser to update when I edit the active
    preview root so that I do not have to export or refresh manually
    after every change.
4.  As a designer, I want to preview a complete page frame so that I can
    inspect the composition as a whole.
5.  As a designer, I want to see the original frame dimensions so that I
    can compare the browser output with my Figma design.
6.  As a designer, I want to fit the preview to my available browser
    area or inspect it at actual size.
7.  As a designer, I want viewport presets so that I can inspect the
    output at desktop, tablet and mobile viewport sizes.
8.  As a designer, I want Portal to indicate unsupported or approximated
    visual properties so that I know where the browser result may
    differ.
9.  As a designer, I want the last successful preview to remain
    available if the plugin disconnects so that I do not lose the work
    already rendered.
10. As a designer, I want to reconnect and resynchronize so that the
    browser returns to the latest Figma state.

## 6. Product decisions for V1

  -----------------------------------------------------------------------
  Area                                Decision
  ----------------------------------- -----------------------------------
  Product name                        Portal

  Initial design source               Figma

  Integration                         Figma plugin

  Preview target                      Selected frame or section

  Preview scope                       Both individual sections/components
                                      and complete frames/pages

  Rendering                           Hybrid HTML/CSS with SVG and raster
                                      fallback

  Synchronization                     Automatic while plugin is active

  Recovery                            Manual refresh/full resync
                                      available

  Preview hosting                     Local Portal engine

  Browser output                      Actual browser-rendered document

  Frontend framework                  Not required for generated preview

  Canonical source                    Figma design; Portal IR is the
                                      normalized rendering input
  -----------------------------------------------------------------------

## 7. V1 functional requirements

### FR-01 --- Figma plugin access

The user must be able to open the Portal plugin from a Figma file.

The plugin must display whether it can connect to the local Portal
engine.

### FR-02 --- Selection detection

The plugin must detect the user's current selection and determine
whether it can be used as a preview root.

If the selection is empty or unsupported, the plugin must explain what
the user should select.

### FR-03 --- Selected design extraction

The plugin must extract the selected root and its relevant descendants,
including supported: - Node types and hierarchy. - Dimensions and
geometry. - Layout and auto layout properties. - Text and typography. -
Fills, strokes and gradients. - Corner radii and opacity. - Supported
effects. - Image and vector asset references.

Extraction must be type-aware and use only properties supported by the
current Figma Plugin API.

### FR-04 --- Asset transfer

The plugin must export or transfer assets required by the selected
design.

Assets should be deduplicated where practical. Font files must not be
extracted or redistributed unless licensing and API permissions permit
it.

### FR-05 --- Start preview

The user must be able to start a preview for the selected frame or
section.

Portal must create a preview session and provide a stable localhost URL
for that session.

### FR-06 --- Browser rendering

The local engine must convert the extracted design into a
browser-renderable document using: 1. Native HTML/CSS where practical.
2. SVG for vector content or complex shapes where appropriate. 3. Raster
image fallback for visual features that cannot be represented reliably
otherwise.

The output must not be a screenshot-only representation.

### FR-07 --- Frame dimensions

Portal must preserve the selected frame's original dimensions and expose
them in the preview controls.

### FR-08 --- Automatic synchronization

While the plugin is active and connected, relevant changes inside the
active preview root must trigger an automatic update.

The system must debounce bursts of document changes and avoid
unnecessary updates for unrelated areas of the Figma document.

### FR-09 --- Preview-root stability

Once a preview starts, the active preview root must remain stable.
Merely selecting another layer in Figma must not unexpectedly replace
the current preview.

The user must explicitly start or switch to a different preview target.

### FR-10 --- Preview controls

V1 must provide: - Preview in Browser. - Connection/sync status. -
Current preview root name. - Original frame dimensions. - Fit-to-window
mode. - Actual-size mode. - Common desktop, tablet and mobile viewport
presets. - Manual refresh/full resync. - Stop preview or end session.

### FR-11 --- Diagnostics

Portal must report important rendering limitations, including missing
fonts, unsupported effects, asset failures and other known visual
approximations.

### FR-12 --- Reconnection

If the plugin disconnects, the last successfully rendered preview should
remain available. When the plugin reconnects, it should be able to send
a full snapshot and restore synchronization.

## 8. V1 non-functional requirements

### NFR-01 --- Local-first behavior

The preview engine should run locally and serve preview content from
loopback (`127.0.0.1`) by default.

### NFR-02 --- Responsiveness

The preview should update promptly after a relevant Figma edit. The
implementation should measure extraction, transfer, normalization and
render durations. Establish performance targets after a representative
prototype has been benchmarked rather than inventing unsupported
guarantees.

### NFR-03 --- Reliability

A failed update must not destroy the last valid preview. Updates should
be applied atomically so the browser does not load partially written
output.

### NFR-04 --- Data integrity

Every snapshot/update must include a session ID, protocol version and
monotonically increasing revision. Stale or out-of-order revisions must
not replace newer content.

### NFR-05 --- Security

-   Authenticate state-changing local requests and WebSocket messages.
-   Validate incoming payloads and assets.
-   Escape text and safely handle SVG.
-   Do not execute arbitrary JavaScript supplied by design content.
-   Prevent file path traversal.
-   Keep the local server bound to loopback by default.
-   Restrict cross-origin access to the minimum required.

### NFR-06 --- Maintainability

Keep Figma extraction, normalized design data, rendering, session
management and browser preview as separate modules.

### NFR-07 --- Extensibility

The normalized design model and renderer should not be coupled directly
to Figma API objects. This preserves the option to support other design
sources in the future without committing to them in V1.

## 9. Rendering requirements and limitations

Portal must prioritize browser-native output but should not promise
perfect equivalence for every Figma feature.

  Design property         Expected approach
  ----------------------- -----------------------------------
  Text                    HTML text and CSS typography
  Auto layout             CSS Flexbox
  Grid-like layout        CSS Grid where appropriate
  Shapes and rectangles   HTML/CSS
  Images                  Image elements or CSS backgrounds
  Simple vectors          CSS or SVG
  Complex vectors         SVG
  Gradients               CSS where equivalent
  Shadows and blur        CSS where sufficiently equivalent
  Complex masks/effects   SVG or raster fallback

Important limitations: - Browser font availability can change text
metrics. - Some Figma effects have no exact CSS equivalent. - A
fixed-size Figma frame does not define all responsive behavior. - A
visual button does not automatically become a functional application
button. - Portal V1 validates visual representation; it does not
generate application business logic.

## 10. User experience requirements

The plugin should use clear states:

  State          Expected communication
  -------------- -------------------------------------------
  Disconnected   Portal engine not reachable; show retry
  Connected      Local engine available
  No selection   Ask user to select a frame or section
  Ready          Preview action available
  Extracting     Preparing design
  Rendering      Building browser preview
  Live           Preview is synchronized
  Syncing        Applying latest design update
  Warning        Some design properties use approximations
  Error          Explain failure and offer recovery

The browser should distinguish between: - Live and synchronized. -
Showing the last successful preview while disconnected. - Stale output
after a failed update.

## 11. Out of scope for V1

-   Production-ready React/Next.js or other framework code generation.
-   Replacing Figma's editor.
-   Cloud-hosted collaboration or sharing.
-   Automatic creation of application behavior or backend integrations.
-   Guaranteed pixel-perfect conversion of every Figma feature.
-   Automatic inference of all responsive breakpoints.
-   Full visual regression testing platform.
-   Editing the Figma document from the browser preview.
-   Integrations with design tools other than Figma.

## 12. Success metrics

The first release should be evaluated using observable measures:

-   Time from selecting a supported frame to seeing the first browser
    preview.
-   Percentage of supported test frames that render without a blocking
    error.
-   Time from a Figma edit to the corresponding browser update.
-   Frequency of failed or stale synchronization events.
-   Number and severity of visual mismatches in a representative test
    suite.
-   Successful recovery rate after plugin or WebSocket reconnection.
-   Designer ability to complete the workflow without manually exporting
    or writing code.

Do not set numerical targets until the initial prototype provides a
realistic baseline.

## 13. V1 acceptance criteria

V1 is ready for its initial release when a designer can:

1.  Open the Portal plugin in Figma.
2.  Connect to the local Portal engine.
3.  Select a supported frame or nested section.
4.  Start a browser preview at a stable localhost URL.
5.  See a real HTML/CSS-based representation with appropriate SVG/image
    fallbacks.
6.  See the original frame dimensions.
7.  Continue editing the active preview root and see relevant changes
    reflected automatically.
8.  Use fit, actual-size and viewport preview controls.
9.  Receive useful diagnostics for unsupported properties or missing
    assets.
10. Recover from a temporary disconnection without losing the last
    successful preview.

## 14. Risks and mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Figma API does not expose a desired Verify API support early; document
  property in the expected context    and test fallbacks

  Plugin lifecycle interrupts live    Keep last preview locally;
  sync                                reconnect with full snapshot

  Visual fidelity is inconsistent     Build a representative fixture
                                      suite and report approximations

  Large frames/assets make updates    Debounce, deduplicate assets and
  slow                                measure payload sizes

  Incremental updates become complex  Start with full preview-root
                                      snapshots; optimize later

  Localhost communication is blocked  Validate manifest/network
  by plugin permissions               requirements in Phase 0

  Unsafe imported content affects     Validate data, sanitize SVG,
  local machine                       isolate preview and authenticate
                                      local API
  -----------------------------------------------------------------------

## 15. Delivery phases

### Phase 0 --- Feasibility and contracts

Verify Figma API access, plugin lifecycle, localhost networking, asset
export and initial schema/protocol.

### Phase 1 --- Local preview infrastructure

Build the local engine, session management, HTML/CSS fixture preview and
browser update notification.

### Phase 2 --- Figma integration

Extract a selected frame, transfer assets and display the first
Figma-derived browser preview.

### Phase 3 --- Hybrid rendering

Implement Portal IR and common HTML/CSS/SVG mappings with diagnostics.

### Phase 4 --- Automatic synchronization

Detect relevant edits, debounce, send versioned snapshots and update the
browser with recovery behavior.

### Phase 5 --- Designer experience

Add viewport controls, section/page workflows, multiple sessions if
stable, and polished error states.

## 16. First end-to-end demonstration

Use a Figma frame with a known size, for example 1440 × 650,
containing: - A background. - A heading. - A paragraph. - A button. - An
image.

Demonstrate: 1. Select the frame. 2. Start Portal preview. 3. Verify
that the browser displays actual HTML/CSS output and assets. 4. Edit the
heading in Figma. 5. Verify automatic browser update. 6. Change the
background. 7. Verify another update. 8. Close the plugin. 9. Verify
that the last preview remains available and indicates that live
synchronization has stopped. 10. Reopen the plugin and verify full
resynchronization.

This demonstration validates Portal's central product promise before the
team invests in broad feature coverage.
