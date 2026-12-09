import type {
  IrColor,
  IrDiagnostic,
  IrEffect,
  IrFill,
  IrFrameNode,
  IrNode,
  PortalIrSnapshot,
} from "@repo/design-schema";
import { escapeHtml } from "../../utils/html/escapeHtml.util.js";
import {
  buildPreviewDocument,
  type RenderedOutput,
} from "../../services/preview/previewShell.service.js";

const SYSTEM_FONTS = new Set([
  "arial",
  "helvetica",
  "times new roman",
  "georgia",
  "courier new",
  "verdana",
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
  "sf pro",
  "sf pro display",
  "sf pro text",
]);

function toCssColor(color: IrColor, extraOpacity = 1): string {
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  const a = Number((color.a * extraOpacity).toFixed(4));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function buildBackgroundCss(fills: IrFill[] | undefined, sessionId: string): string[] {
  if (!fills || fills.length === 0) return [];
  const rules: string[] = [];
  const visibleFills = fills.filter((f) => f.visible);
  if (visibleFills.length === 0) return [];

  const solidFill = [...visibleFills].reverse().find((f) => f.type === "solid" && f.color);
  if (solidFill?.color) {
    rules.push(`background-color: ${toCssColor(solidFill.color, solidFill.opacity ?? 1)};`);
  }

  const bgLayers: string[] = [];
  const bgSizes: string[] = [];
  const bgPositions: string[] = [];
  const bgRepeats: string[] = [];

  for (const fill of [...visibleFills].reverse()) {
    if (fill.type === "gradient-linear" && fill.gradientStops?.length) {
      const stops = fill.gradientStops
        .map(
          (s) =>
            `${toCssColor(s.color, fill.opacity ?? 1)} ${Math.round(s.position * 100)}%`,
        )
        .join(", ");
      bgLayers.push(
        `linear-gradient(${fill.gradientAngleDeg ?? 180}deg, ${stops})`,
      );
      bgSizes.push("100% 100%");
      bgPositions.push("center");
      bgRepeats.push("no-repeat");
    } else if (fill.type === "image" && fill.assetId) {
      const safeAsset = encodeURIComponent(fill.assetId);
      const safeSession = encodeURIComponent(sessionId);
      bgLayers.push(`url('/assets/${safeSession}/${safeAsset}')`);
      if (fill.imageScaleMode === "FIT") {
        bgSizes.push("contain");
        bgPositions.push("center");
        bgRepeats.push("no-repeat");
      } else if (fill.imageScaleMode === "TILE") {
        bgSizes.push("auto");
        bgPositions.push("top left");
        bgRepeats.push("repeat");
      } else {
        bgSizes.push("cover");
        bgPositions.push("center");
        bgRepeats.push("no-repeat");
      }
    }
  }

  if (bgLayers.length > 0) {
    rules.push(`background-image: ${bgLayers.join(", ")};`);
    rules.push(`background-size: ${bgSizes.join(", ")};`);
    rules.push(`background-position: ${bgPositions.join(", ")};`);
    rules.push(`background-repeat: ${bgRepeats.join(", ")};`);
  }
  return rules;
}

function buildEffectsCss(effects: IrEffect[] | undefined, isText: boolean): string[] {
  if (!effects || effects.length === 0) return [];
  const rules: string[] = [];
  const shadows: string[] = [];

  for (const effect of effects) {
    if (!effect.visible) continue;
    if (effect.type === "drop-shadow" && effect.color) {
      const c = toCssColor(effect.color);
      if (isText) {
        shadows.push(
          `${effect.offsetX ?? 0}px ${effect.offsetY ?? 0}px ${effect.radius}px ${c}`,
        );
      } else {
        shadows.push(
          `${effect.offsetX ?? 0}px ${effect.offsetY ?? 0}px ${effect.radius}px ${effect.spread ?? 0}px ${c}`,
        );
      }
    } else if (effect.type === "inner-shadow" && effect.color && !isText) {
      const c = toCssColor(effect.color);
      shadows.push(
        `inset ${effect.offsetX ?? 0}px ${effect.offsetY ?? 0}px ${effect.radius}px ${effect.spread ?? 0}px ${c}`,
      );
    } else if (effect.type === "layer-blur") {
      rules.push(`filter: blur(${(effect.radius / 2).toFixed(2)}px);`);
    } else if (effect.type === "background-blur") {
      rules.push(`backdrop-filter: blur(${(effect.radius / 2).toFixed(2)}px);`);
    }
  }

  if (shadows.length > 0) {
    rules.push(`${isText ? "text-shadow" : "box-shadow"}: ${shadows.join(", ")};`);
  }
  return rules;
}

function buildLayoutCss(node: IrFrameNode): string[] {
  const rules: string[] = ["position: relative;"];
  if (node.layout.mode === "horizontal" || node.layout.mode === "vertical") {
    rules.push("display: flex;");
    rules.push(
      `flex-direction: ${node.layout.mode === "horizontal" ? "row" : "column"};`,
    );
    if (node.layout.wrap) rules.push("flex-wrap: wrap;");
    if (
      typeof node.layout.gap === "number" &&
      node.layout.primaryAxisAlign !== "space-between"
    ) {
      rules.push(`gap: ${node.layout.gap}px;`);
    }
    if (node.layout.padding) {
      const p = node.layout.padding;
      rules.push(`padding: ${p.top}px ${p.right}px ${p.bottom}px ${p.left}px;`);
    }
    const justifyMap: Record<string, string> = {
      min: "flex-start",
      center: "center",
      max: "flex-end",
      "space-between": "space-between",
    };
    const alignMap: Record<string, string> = {
      min: "flex-start",
      center: "center",
      max: "flex-end",
      stretch: "stretch",
    };
    if (node.layout.primaryAxisAlign) {
      rules.push(`justify-content: ${justifyMap[node.layout.primaryAxisAlign]};`);
    } else {
      rules.push("justify-content: flex-start;");
    }
    if (node.layout.counterAxisAlign) {
      rules.push(`align-items: ${alignMap[node.layout.counterAxisAlign]};`);
    } else {
      rules.push("align-items: flex-start;");
    }
  }

  if (node.clipsContent) {
    rules.push("overflow: hidden;");
  }

  return rules;
}

function hasOnlyAbsoluteChildren(node: IrNode): boolean {
  if (!("children" in node)) return false;
  const visibleChildren = node.children.filter((c) => c.visible);
  if (visibleChildren.length === 0) return false;
  if (node.layout.mode === "none") return true;
  return visibleChildren.every((c) => c.positioning === "absolute");
}

function buildSizeAndPositionCss(
  node: IrNode,
  isRoot: boolean,
  parentAbsolute: boolean,
  parentLayoutMode: "none" | "horizontal" | "vertical",
  childIndex: number,
): string[] {
  const rules: string[] = [];

  if (isRoot) {
    rules.push(`width: ${node.geometry.width}px;`);
    if (node.sizingVertical === "hug") {
      rules.push(`min-height: ${node.geometry.height}px;`);
    } else {
      rules.push(`height: ${node.geometry.height}px;`);
    }
    return rules;
  }

  const isSvgVector = node.type === "VECTOR" && Boolean(node.assetId);
  const isAbsolute = parentAbsolute || node.positioning === "absolute";
  if (isAbsolute) {
    rules.push("position: absolute;");
    rules.push(`left: ${node.geometry.x ?? 0}px;`);
    rules.push(`top: ${node.geometry.y ?? 0}px;`);
    rules.push(`z-index: ${childIndex};`);
    if (
      node.type === "TEXT" &&
      node.typography.textAutoResize === "width-and-height"
    ) {
      rules.push("width: fit-content;");
      rules.push(`min-width: ${node.geometry.width}px;`);
    } else if (isSvgVector && node.geometry.width === 0) {
      rules.push("width: auto; min-width: 1px;");
    } else {
      rules.push(`width: ${node.geometry.width}px;`);
    }
    if (node.type === "TEXT") {
      rules.push(`min-height: ${node.geometry.height}px;`);
    } else if (isSvgVector && node.geometry.height === 0) {
      rules.push("height: auto; min-height: 1px;");
    } else {
      rules.push(`height: ${node.geometry.height}px;`);
    }
    return rules;
  }

  if (node.layoutGrow && node.layoutGrow > 0) {
    if (parentLayoutMode === "vertical") {
      rules.push(`flex: ${node.layoutGrow} 1 auto;`);
      rules.push("min-height: 0;");
    } else {
      rules.push(`flex: ${node.layoutGrow} 1 0%;`);
      rules.push("min-width: 0;");
    }
  } else {
    rules.push("flex-shrink: 0;");
  }

  if (node.layoutAlign === "stretch") {
    rules.push("align-self: stretch;");
  }

  const onlyAbsoluteChildren = hasOnlyAbsoluteChildren(node);

  // Horizontal sizing
  if (node.sizingHorizontal === "fill") {
    if (parentLayoutMode === "horizontal") {
      if (!node.layoutGrow) rules.push("flex: 1 1 0%; min-width: 0;");
    } else {
      rules.push("width: 100%;");
    }
  } else if (node.sizingHorizontal === "hug" && !onlyAbsoluteChildren) {
    rules.push("width: fit-content;");
  } else if (isSvgVector && node.geometry.width === 0) {
    rules.push("width: auto; min-width: 1px;");
  } else {
    rules.push(`width: ${node.geometry.width}px;`);
  }

  // Vertical sizing
  if (node.sizingVertical === "fill") {
    if (parentLayoutMode === "vertical") {
      if (!node.layoutGrow) rules.push("flex: 1 1 auto; min-height: 0;");
    } else {
      rules.push("align-self: stretch;");
    }
  } else if (node.sizingVertical === "hug" && !onlyAbsoluteChildren) {
    rules.push("height: fit-content;");
  } else if (node.type === "TEXT") {
    rules.push(`min-height: ${node.geometry.height}px;`);
  } else if (isSvgVector && node.geometry.height === 0) {
    rules.push("height: auto; min-height: 1px;");
  } else {
    rules.push(`height: ${node.geometry.height}px;`);
  }

  return rules;
}

function buildNodeCssRules(
  node: IrNode,
  sessionId: string,
  isRoot: boolean,
  parentAbsolute: boolean,
  parentLayoutMode: "none" | "horizontal" | "vertical",
  childIndex: number,
): string[] {
  const rules: string[] = [];
  if (!node.visible) rules.push("display: none;");
  if (node.opacity < 1) rules.push(`opacity: ${node.opacity};`);
  if (typeof node.rotation === "number" && Math.abs(node.rotation) > 0.01) {
    rules.push(`transform: rotate(${(-node.rotation).toFixed(2)}deg);`);
  }

  rules.push(
    ...buildSizeAndPositionCss(
      node,
      isRoot,
      parentAbsolute,
      parentLayoutMode,
      childIndex,
    ),
  );

  const isSvgVector = node.type === "VECTOR" && Boolean(node.assetId);

  if (node.type !== "TEXT" && !isSvgVector) {
    rules.push(...buildBackgroundCss(node.fills, sessionId));
  }

  if (node.strokes && node.strokes.length > 0 && !isSvgVector) {
    const stroke = node.strokes[0];
    const style = stroke.dashed ? "dashed" : "solid";
    rules.push(`border: ${stroke.weight}px ${style} ${toCssColor(stroke.color)};`);
  }

  if (node.radii && !isSvgVector) {
    const r = node.radii;
    rules.push(
      `border-radius: ${r.topLeft}px ${r.topRight}px ${r.bottomRight}px ${r.bottomLeft}px;`,
    );
  } else if (node.type === "ELLIPSE") {
    rules.push("border-radius: 9999px;");
  }

  rules.push(...buildEffectsCss(node.effects, node.type === "TEXT"));

  if (node.type === "TEXT") {
    const t = node.typography;
    const visibleTextFills = node.fills?.filter((f) => f.visible) ?? [];
    const gradientFill = [...visibleTextFills]
      .reverse()
      .find((f) => f.type === "gradient-linear" && f.gradientStops?.length);
    const solidTextFill = [...visibleTextFills]
      .reverse()
      .find((f) => f.type === "solid" && f.color);

    if (gradientFill?.gradientStops?.length) {
      const stops = gradientFill.gradientStops
        .map(
          (s) =>
            `${toCssColor(s.color, gradientFill.opacity ?? 1)} ${Math.round(s.position * 100)}%`,
        )
        .join(", ");
      rules.push(
        `background-image: linear-gradient(${gradientFill.gradientAngleDeg ?? 180}deg, ${stops});`,
      );
      rules.push("-webkit-background-clip: text;");
      rules.push("background-clip: text;");
      rules.push("color: transparent;");
    } else if (solidTextFill?.color) {
      rules.push(`color: ${toCssColor(solidTextFill.color, solidTextFill.opacity ?? 1)};`);
    }
    const fallback = /serif|garamond|georgia|playfair|times|baskerville|lora|merriweather|instrument|newsreader|editorial/i.test(
      t.fontFamily,
    )
      ? "Georgia, serif"
      : "system-ui, sans-serif";
    rules.push(`font-family: '${t.fontFamily.replace(/'/g, "")}', ${fallback};`);
    rules.push(`font-weight: ${t.fontWeight};`);
    if (t.fontStyle === "italic") {
      rules.push("font-style: italic;");
    }
    rules.push(`font-size: ${t.fontSize}px;`);
    if (typeof t.lineHeightPx === "number" && t.lineHeightPx > 0) {
      const isSingleLine = !t.characters.includes("\n");
      const effectiveLineHeight =
        isSingleLine &&
        node.geometry.height > 0 &&
        t.lineHeightPx > node.geometry.height * 1.15
          ? node.geometry.height
          : t.lineHeightPx;
      rules.push(`line-height: ${effectiveLineHeight}px;`);
    } else if (typeof t.lineHeightPercent === "number" && t.lineHeightPercent > 0) {
      rules.push(`line-height: ${t.lineHeightPercent}%;`);
    }
    if (typeof t.letterSpacingPx === "number") {
      rules.push(`letter-spacing: ${t.letterSpacingPx}px;`);
    } else if (typeof t.letterSpacingPercent === "number") {
      rules.push(`letter-spacing: ${(t.letterSpacingPercent / 100).toFixed(4)}em;`);
    }
    if (t.textAlignHorizontal) {
      rules.push(
        `text-align: ${t.textAlignHorizontal === "justified" ? "justify" : t.textAlignHorizontal};`,
      );
    }
    if (t.textDecoration && t.textDecoration !== "none") {
      rules.push(`text-decoration: ${t.textDecoration};`);
    }
    if (t.textCase === "upper") rules.push("text-transform: uppercase;");
    else if (t.textCase === "lower") rules.push("text-transform: lowercase;");
    else if (t.textCase === "title") rules.push("text-transform: capitalize;");

    rules.push("margin: 0;");
    if (
      t.textAutoResize === "width-and-height" &&
      node.sizingHorizontal === "hug"
    ) {
      rules.push("white-space: pre;");
    } else {
      rules.push("white-space: pre-wrap;");
      rules.push("word-break: break-word;");
    }
  } else if (node.type === "VECTOR" && node.assetId) {
    rules.push("display: block;");
  } else if ("children" in node) {
    rules.push(...buildLayoutCss(node));
  }

  return rules;
}

function toSafeClassSuffix(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function buildGoogleFontsUrls(fonts: Map<string, Set<number>>): string[] {
  const urls: string[] = [];
  for (const [family] of fonts.entries()) {
    if (SYSTEM_FONTS.has(family.toLowerCase())) continue;
    const encodedFamily = encodeURIComponent(family).replace(/%20/g, "+");
    urls.push(
      `https://fonts.googleapis.com/css2?family=${encodedFamily}&display=swap`,
    );
    urls.push(
      `https://fonts.googleapis.com/css2?family=${encodedFamily}:wght@300;400;500;600;700&display=swap`,
    );
  }
  return urls;
}

function renderNodeRecursive(
  node: IrNode,
  sessionId: string,
  diagnostics: IrDiagnostic[],
  cssRules: string[],
  fonts: Map<string, Set<number>>,
  isRoot: boolean,
  parentAbsolute: boolean,
  parentLayoutMode: "none" | "horizontal" | "vertical",
  childIndex: number,
): string {
  if (node.unsupported && node.unsupported.length > 0) {
    diagnostics.push(...node.unsupported);
  }

  if (node.type === "TEXT") {
    const family = node.typography.fontFamily;
    const weight = node.typography.fontWeight;
    let weightSet = fonts.get(family);
    if (!weightSet) {
      weightSet = new Set<number>();
      fonts.set(family, weightSet);
    }
    weightSet.add(weight);
  }

  const className = `p-n-${toSafeClassSuffix(node.id)}`;
  const rules = buildNodeCssRules(
    node,
    sessionId,
    isRoot,
    parentAbsolute,
    parentLayoutMode,
    childIndex,
  );
  cssRules.push(`.${className} {\n  ${rules.join("\n  ")}\n}`);

  const safeId = escapeHtml(node.id);
  const safeName = escapeHtml(node.name);

  if (node.type === "TEXT") {
    return `<div class="${className}" data-node-id="${safeId}" data-node-name="${safeName}">${escapeHtml(node.typography.characters)}</div>`;
  }

  if (node.type === "VECTOR") {
    if (node.assetId) {
      const src = `/assets/${encodeURIComponent(sessionId)}/${encodeURIComponent(node.assetId)}`;
      return `<img class="${className}" data-node-id="${safeId}" data-node-name="${safeName}" src="${src}" alt="${safeName}" />`;
    }
    return `<div class="${className}" data-node-id="${safeId}" data-node-name="${safeName}"></div>`;
  }

  if (!("children" in node)) {
    return `<div class="${className}" data-node-id="${safeId}" data-node-name="${safeName}"></div>`;
  }

  const childrenUseAbsolute = node.layout.mode === "none";
  const childrenHtml = node.children
    .map((child, idx) =>
      renderNodeRecursive(
        child,
        sessionId,
        diagnostics,
        cssRules,
        fonts,
        false,
        childrenUseAbsolute,
        node.layout.mode,
        idx,
      ),
    )
    .join("\n");

  return `<div class="${className}" data-node-id="${safeId}" data-node-name="${safeName}">\n${childrenHtml}\n</div>`;
}

export function renderIrSnapshot(snapshot: PortalIrSnapshot): {
  output: RenderedOutput;
  diagnostics: IrDiagnostic[];
} {
  const diagnostics: IrDiagnostic[] = [...(snapshot.diagnostics ?? [])];
  const cssRules: string[] = [];
  const fonts = new Map<string, Set<number>>();

  const bodyHtml = renderNodeRecursive(
    snapshot.root,
    snapshot.sessionId,
    diagnostics,
    cssRules,
    fonts,
    true,
    false,
    "none",
    0,
  );

  const googleFontsUrls = buildGoogleFontsUrls(fonts);

  const output = buildPreviewDocument({
    sessionId: snapshot.sessionId,
    revision: snapshot.revision,
    title: snapshot.root.name || "Untitled Frame",
    frameWidth: Math.round(snapshot.root.geometry.width),
    frameHeight: Math.round(snapshot.root.geometry.height),
    bodyHtml,
    css: cssRules.join("\n"),
    googleFontsUrls,
    diagnosticsCount: diagnostics.length,
  });

  return { output, diagnostics };
}
