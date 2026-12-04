# 06 --- Hybrid Rendering Engine

## 1. Purpose

The Portal renderer converts Portal IR into a real browser document.

It is not a screenshot viewer and not a general-purpose production-code
generator. Its goal is to reproduce the selected Figma design as
faithfully as practical in a browser.

## 2. Rendering strategy

Use a hybrid renderer with this priority:

1.  Native HTML and CSS for common UI structure and styling.
2.  SVG for vector content and complex shapes that are better
    represented as vectors.
3.  Raster image fallback for complex effects or content that cannot be
    reproduced reliably with native browser primitives.

Do not convert every node to an image. Do not force every vector or
complex effect into CSS.

## 3. Mapping guide

  -----------------------------------------------------------------------
  Figma content                       Preferred browser representation
  ----------------------------------- -----------------------------------
  Frame / section                     `div`, `section` or another
                                      suitable semantic element

  Text                                HTML text elements

  Horizontal auto layout              CSS Flexbox

  Vertical auto layout                CSS Flexbox

  Grid-like repeated layout           CSS Grid when appropriate

  Rectangle                           CSS box

  Ellipse                             CSS shape

  Solid fill                          CSS background

  Linear/radial gradient              CSS gradient where equivalent

  Border                              CSS border

  Corner radius                       CSS border radius

  Image                               `<img>` or CSS background as
                                      appropriate

  Simple vector                       CSS shape or SVG

  Complex vector                      SVG

  Complex masks/effects               SVG or raster fallback

  Shadow                              CSS box/text shadow when equivalent
  -----------------------------------------------------------------------

The mapping is a guide, not a one-to-one guarantee. The renderer should
make decisions using the full node context.

## 4. Layout fidelity

For auto layout: - Translate direction to flex direction. - Translate
alignment and distribution to flex alignment rules. - Translate padding
and spacing. - Preserve wrapping where supported. - Preserve fixed,
content-based and fill sizing semantics where possible.

For absolute layouts: - Preserve relative positioning and dimensions
within the preview root. - Avoid using viewport coordinates
accidentally. - Ensure nested positioning contexts are handled
consistently.

The preview root should reproduce the selected frame's intended canvas
dimensions. The browser may display it at actual size or scale it to fit
the available preview area.

## 5. Typography fidelity

Typography differences can substantially alter a design.

The renderer should: - Apply available font family and style
information. - Preserve font size, line height, letter spacing and
alignment. - Handle mixed text styles. - Report missing or unavailable
fonts. - Avoid silently pretending a fallback font is identical.

Do not extract, package or redistribute font files unless legally and
technically permitted. The browser may use fonts already installed or
otherwise legitimately available.

## 6. Effects and fidelity reporting

Some Figma effects do not have an exact browser equivalent. For each
unsupported or approximate effect: - Use the best practical fallback. -
Record the fallback in render diagnostics. - Expose a warning when the
difference may be noticeable.

Do not claim pixel-perfect output as a universal guarantee.

## 7. Browser document output

The renderer should produce a self-contained preview document plus
referenced assets, for example:

``` text
preview-output/
  index.html
  styles.css
  runtime.js
  assets/
    image-001.png
    vector-002.svg
```

The exact storage layout may be session-based. Keep generated output
separate from application source files.

## 8. Safe output generation

-   Escape text content.
-   Do not execute arbitrary strings as JavaScript.
-   Sanitize SVG and validate asset types.
-   Avoid injecting untrusted HTML from Figma text fields.
-   Generate CSS from validated typed properties.
-   Use stable generated element identifiers tied to source node IDs.
-   Keep a source-node-to-rendered-element mapping for diagnostics and
    future inspection.

## 9. Interactivity boundary

V1 reproduces visual design. A Figma button is not automatically a
working application feature.

Portal may support basic preview interactions such as hover/focus
styling when that behavior is represented or explicitly configured, but
it must not invent application navigation, API calls or business logic.

## 10. Testing the renderer

Build fixture-based tests for: - Text and typography. - Nested frames. -
Horizontal and vertical auto layout. - Images. - Gradients. - Borders
and radii. - Shadows. - SVG assets. - Missing fonts. - Unsupported
effects.

Use browser screenshots for visual regression tests. Compare against
reference captures while allowing documented differences caused by font
rendering and browser/platform variations.
