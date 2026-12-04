import type {
  IrColor,
  IrDiagnostic,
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

function toCssColor(color: IrColor, extraOpacity = 1): string {
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  const a = Number((color.a * extraOpacity).toFixed(4));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function buildBackgroundCss(fills: IrFill[] | undefined, sessionId: string): string {
  if (!fills || fills.length === 0) return "";
  const visibleFill = fills.find((f) => f.visible);
  if (!visibleFill) return "";
  if (visibleFill.type === "solid" && visibleFill.color) {
    return `background-color: ${toCssColor(visibleFill.color, visibleFill.opacity ?? 1)};`;
  }
  if (visibleFill.type === "image" && visibleFill.assetId) {
    const safeAsset = encodeURIComponent(visibleFill.assetId);
    const safeSession = encodeURIComponent(sessionId);
    return `background-image: url('/assets/${safeSession}/${safeAsset}'); background-size: cover; background-position: center;`;
  }
  return "";
}

function buildLayoutCss(node: IrFrameNode): string {
  const styles: string[] = [];
  if (node.layout.mode === "horizontal" || node.layout.mode === "vertical") {
    styles.push("display: flex;");
    styles.push(
      `flex-direction: ${node.layout.mode === "horizontal" ? "row" : "column"};`,
    );
    if (node.layout.wrap) styles.push("flex-wrap: wrap;");
    if (typeof node.layout.gap === "number") {
      styles.push(`gap: ${node.layout.gap}px;`);
    }
    if (node.layout.padding) {
      const p = node.layout.padding;
      styles.push(`padding: ${p.top}px ${p.right}px ${p.bottom}px ${p.left}px;`);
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
      styles.push(`justify-content: ${justifyMap[node.layout.primaryAxisAlign]};`);
    }
    if (node.layout.counterAxisAlign) {
      styles.push(`align-items: ${alignMap[node.layout.counterAxisAlign]};`);
    }
  } else {
    styles.push("position: relative;");
  }

  if (node.clipsContent) {
    styles.push("overflow: hidden;");
  }

  return styles.join(" ");
}

function buildCommonStyle(
  node: IrNode,
  sessionId: string,
  absolutePosition: boolean,
): string {
  const styles: string[] = [];
  if (!node.visible) styles.push("display: none;");
  if (node.opacity < 1) styles.push(`opacity: ${node.opacity};`);
  if (absolutePosition) {
    styles.push("position: absolute;");
    styles.push(`left: ${node.geometry.x ?? 0}px;`);
    styles.push(`top: ${node.geometry.y ?? 0}px;`);
  }
  styles.push(`width: ${node.geometry.width}px;`);
  styles.push(`height: ${node.geometry.height}px;`);

  if (node.type !== "TEXT") {
    const bg = buildBackgroundCss(node.fills, sessionId);
    if (bg) styles.push(bg);
  }

  if (node.strokes && node.strokes.length > 0) {
    const stroke = node.strokes[0];
    styles.push(`border: ${stroke.weight}px solid ${toCssColor(stroke.color)};`);
  }

  if (node.radii) {
    const r = node.radii;
    styles.push(
      `border-radius: ${r.topLeft}px ${r.topRight}px ${r.bottomRight}px ${r.bottomLeft}px;`,
    );
  } else if (node.type === "ELLIPSE") {
    styles.push("border-radius: 9999px;");
  }

  return styles.join(" ");
}

function renderNodeHtml(
  node: IrNode,
  sessionId: string,
  diagnostics: IrDiagnostic[],
  absolutePosition = false,
): string {
  if (node.unsupported && node.unsupported.length > 0) {
    diagnostics.push(...node.unsupported);
  }

  const safeId = escapeHtml(node.id);
  const safeName = escapeHtml(node.name);
  const commonStyle = buildCommonStyle(node, sessionId, absolutePosition);

  if (node.type === "TEXT") {
    const t = node.typography;
    const textFill = node.fills?.find((f) => f.visible && f.type === "solid" && f.color);
    const colorCss = textFill?.color
      ? `color: ${toCssColor(textFill.color, textFill.opacity ?? 1)};`
      : "";
    const lineHeightCss = t.lineHeightPx ? `line-height: ${t.lineHeightPx}px;` : "";
    const letterSpacingCss =
      typeof t.letterSpacingPx === "number"
        ? `letter-spacing: ${t.letterSpacingPx}px;`
        : "";
    const alignCss = t.textAlignHorizontal
      ? `text-align: ${t.textAlignHorizontal === "justified" ? "justify" : t.textAlignHorizontal};`
      : "";

    const style = `${commonStyle} font-family: ${escapeHtml(t.fontFamily)}, sans-serif; font-weight: ${t.fontWeight}; font-size: ${t.fontSize}px; ${lineHeightCss} ${letterSpacingCss} ${alignCss} ${colorCss} margin: 0; white-space: pre-wrap;`;
    return `<div data-node-id="${safeId}" data-node-name="${safeName}" style="${escapeHtml(style)}">${escapeHtml(t.characters)}</div>`;
  }

  if (node.type === "VECTOR") {
    if (node.assetId) {
      const src = `/assets/${encodeURIComponent(sessionId)}/${encodeURIComponent(node.assetId)}`;
      return `<img data-node-id="${safeId}" data-node-name="${safeName}" src="${src}" alt="${safeName}" style="${escapeHtml(commonStyle)} display: block;" />`;
    }
    return `<div data-node-id="${safeId}" data-node-name="${safeName}" style="${escapeHtml(commonStyle)}"></div>`;
  }

  if (node.type === "RECTANGLE" || node.type === "ELLIPSE") {
    return `<div data-node-id="${safeId}" data-node-name="${safeName}" style="${escapeHtml(commonStyle)}"></div>`;
  }

  if (!("children" in node)) {
    return "";
  }

  const layoutCss = buildLayoutCss(node);
  const childrenUseAbsolute = node.layout.mode === "none";
  const childrenHtml = node.children
    .map((child) =>
      renderNodeHtml(child, sessionId, diagnostics, childrenUseAbsolute),
    )
    .join("\n");

  return `<div data-node-id="${safeId}" data-node-name="${safeName}" style="${escapeHtml(`${commonStyle} ${layoutCss}`)}">\n${childrenHtml}\n</div>`;
}

export function renderIrSnapshot(snapshot: PortalIrSnapshot): {
  output: RenderedOutput;
  diagnostics: IrDiagnostic[];
} {
  const diagnostics: IrDiagnostic[] = [...(snapshot.diagnostics ?? [])];
  const bodyHtml = renderNodeHtml(snapshot.root, snapshot.sessionId, diagnostics);

  const output = buildPreviewDocument({
    sessionId: snapshot.sessionId,
    revision: snapshot.revision,
    title: snapshot.root.name || "Untitled Frame",
    frameWidth: Math.round(snapshot.root.geometry.width),
    frameHeight: Math.round(snapshot.root.geometry.height),
    bodyHtml,
    css: "",
    diagnosticsCount: diagnostics.length,
  });

  return { output, diagnostics };
}
