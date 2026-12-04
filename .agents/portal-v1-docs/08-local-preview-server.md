# 08 --- Local Preview Server

## 1. Purpose

The local Portal engine receives design data from the Figma plugin,
creates browser output and serves it on localhost.

The browser is an ordinary browser page. It is not a Figma canvas and
does not need a frontend framework.

## 2. Network binding

Bind the server to loopback only, preferably `127.0.0.1`, unless a
deliberate future use case requires a different network interface.

Do not expose the preview server to the local network by default.

## 3. Suggested routes

Illustrative route structure:

  -------------------------------------------------------------------------------
  Method                  Route                           Purpose
  ----------------------- ------------------------------- -----------------------
  `GET`                   `/health`                       Local engine health
                                                          check

  `POST`                  `/api/sessions`                 Create preview session

  `GET`                   `/api/sessions/:id`             Read session status

  `POST`                  `/api/sessions/:id/snapshot`    Submit full snapshot

  `POST`                  `/api/sessions/:id/update`      Submit updated snapshot
                                                          or patch

  `POST`                  `/api/sessions/:id/stop`        Stop session

  `GET`                   `/preview/:id`                  Serve browser preview

  `GET`                   `/assets/:sessionId/:assetId`   Serve validated session
                                                          asset

  `WS`                    `/ws`                           Real-time messages and
                                                          browser notifications
  -------------------------------------------------------------------------------

These are proposed routes. Finalize exact methods and payload contracts
in the shared protocol before implementation.

## 4. Preview URL

Example:

``` text
http://127.0.0.1:4173/preview/session-abc
```

The URL should be stable for the lifetime of the session. The browser
should not need a new URL for every design revision.

## 5. Session model

A session should contain: - Unique session ID. - Preview root ID and
name. - Latest accepted revision. - Latest normalized design snapshot. -
Generated output location. - Asset references. - Connection/sync
status. - Creation and last-update timestamps.

Do not store the full Figma document if only one selected root is being
previewed.

## 6. File layout

An illustrative runtime storage layout:

``` text
portal-data/
  sessions/
    session-abc/
      manifest.json
      snapshot.json
      output/
        index.html
        styles.css
        runtime.js
      assets/
        image-001.png
        vector-001.svg
```

Keep generated session data separate from source code and package files.
Provide a cleanup policy for stopped or old sessions.

## 7. Viewport behavior

Support at least: - Original frame dimensions. - Fit to available
browser area. - Actual-size display. - Common desktop, tablet and mobile
viewport presets.

Keep two concepts separate: 1. **Design frame dimensions:** the
dimensions extracted from Figma. 2. **Browser viewport dimensions:** the
dimensions used to test the preview.

If a 1440px design is displayed inside a 390px viewport, Portal should
not silently scale the design and call it responsive. It should render
at the selected viewport and report overflow or layout behavior
honestly.

## 8. Browser runtime

The preview page may include a small Portal-owned runtime script to: -
Connect to the local update channel. - Receive revision notifications. -
Fetch new output. - Apply a safe refresh/update. - Display preview
diagnostics.

The generated design itself should remain ordinary HTML/CSS/SVG/assets.

## 9. Local persistence

V1 may use filesystem storage rather than a database. Use atomic writes
or temporary output directories followed by a safe swap so the browser
does not read partially generated files.

A database is not required for the initial local-only product.
