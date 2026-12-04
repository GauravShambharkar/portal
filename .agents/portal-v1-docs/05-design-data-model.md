# 05 --- Portal Design Data Model (Portal IR)

## 1. Why Portal IR exists

Figma's API objects are specific to Figma and should not be passed
directly through every Portal module.

Portal needs a normalized, framework-independent representation of a
design. This internal model is called **Portal IR** (Intermediate
Representation).

Pipeline:

``` text
Figma API objects
  → Figma extraction payload
  → Portal IR
  → Renderer
  → HTML / CSS / SVG / assets
```

Benefits: - Renderer does not depend on Figma runtime objects. - Data
can be validated before rendering. - The schema can support future
design-source integrations. - Tests can use fixture JSON without opening
Figma. - Renderer behavior can evolve independently of extraction.

## 2. Design principles

-   Use explicit types and version the schema.
-   Preserve source node IDs for traceability.
-   Preserve hierarchy and child order.
-   Separate layout, typography, paint and effects.
-   Represent unsupported properties explicitly.
-   Reference assets by ID rather than embedding large base64 strings in
    every node.
-   Store dimensions and numeric values with documented units.
-   Do not assume all nodes map to one HTML element.

## 3. Conceptual top-level shape

The following is illustrative, not a finalized exhaustive schema:

``` json
{
  "schemaVersion": "1.0",
  "sessionId": "session-example",
  "revision": 1,
  "source": {
    "type": "figma",
    "fileKey": "optional-file-key"
  },
  "root": {
    "id": "12:34",
    "type": "FRAME",
    "name": "Hero Section",
    "geometry": {
      "width": 1440,
      "height": 650
    },
    "layout": {
      "mode": "horizontal"
    },
    "children": []
  },
  "assets": []
}
```

Do not include secrets or unnecessary document metadata.

## 4. Suggested normalized node fields

  Field           Meaning
  --------------- ------------------------------------------
  `id`            Stable source node identifier
  `type`          Normalized node type
  `name`          Human-readable layer name
  `visible`       Whether the node is visible
  `opacity`       Node opacity
  `geometry`      Width, height and relevant position data
  `layout`        Auto layout, alignment, gaps and sizing
  `fills`         Solid, gradient or asset-backed fills
  `strokes`       Stroke paint, width and alignment
  `radii`         Corner radii
  `typography`    Text content and text style
  `effects`       Shadows, blur and supported effects
  `assetRefs`     Referenced image/vector assets
  `children`      Ordered descendant nodes
  `unsupported`   Properties that need fallback or warning

Use discriminated unions for node-specific data rather than one enormous
type full of unrelated optional fields.

## 5. Layout representation

Preserve the distinction between: - Absolute positioning. - Horizontal
auto layout. - Vertical auto layout. - Wrapping. - Alignment and
distribution. - Fixed, hug-content and fill-container sizing. - Padding
and item spacing. - Constraints and sizing behavior.

Do not flatten every frame into absolute coordinates. That would damage
the meaning of auto layout and make browser rendering less faithful.

## 6. Text representation

Text nodes may need: - Characters. - Font family and style. - Font
size. - Font weight where available. - Line height. - Letter spacing. -
Text alignment. - Text decoration. - Paragraph and range-level styles. -
Text case and truncation settings where supported.

Mixed-style text may require multiple spans rather than one uniform CSS
rule.

## 7. Asset representation

Example:

``` json
{
  "id": "asset-hero-image",
  "kind": "image",
  "mimeType": "image/png",
  "relativePath": "assets/asset-hero-image.png",
  "width": 1200,
  "height": 800,
  "contentHash": "optional-hash"
}
```

The actual file is stored by the local engine. The IR contains a safe
reference to it.

## 8. Unsupported features

Never silently drop unsupported properties.

Represent them with: - Source node ID. - Property or effect name. -
Reason it is unsupported. - Chosen fallback, if any. - Severity
(informational, warning or error).

This makes visual fidelity limitations observable and debuggable.

## 9. Schema versioning

Every snapshot must include `schemaVersion`. The engine should reject
unknown incompatible versions with a clear protocol error. Add optional
fields compatibly where possible; use a deliberate migration when a
breaking schema change is required.
