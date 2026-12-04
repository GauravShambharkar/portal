import {
  PORTAL_IR_SCHEMA_VERSION,
  type IrAssetRef,
  type IrDiagnostic,
  type IrFill,
  type IrLayout,
  type IrNode,
  type IrRadii,
  type IrStroke,
  type PortalIrSnapshot,
} from "@repo/design-schema";
import type {
  RawFigmaExtraction,
  RawFigmaNode,
  RawFigmaPaint,
} from "../../types/figma/rawFigma.type.js";

function mapFills(
  nodeId: string,
  fills: RawFigmaPaint[] | undefined,
  diagnostics: IrDiagnostic[],
): IrFill[] | undefined {
  if (!fills || fills.length === 0) return undefined;
  const result: IrFill[] = [];

  for (const paint of fills) {
    if (paint.visible === false) continue;
    if (paint.type === "SOLID" && paint.color) {
      result.push({
        type: "solid",
        visible: true,
        opacity: paint.opacity ?? 1,
        color: {
          r: paint.color.r,
          g: paint.color.g,
          b: paint.color.b,
          a: paint.color.a ?? 1,
        },
      });
    } else if (paint.type === "IMAGE" && paint.imageHash) {
      result.push({
        type: "image",
        visible: true,
        opacity: paint.opacity ?? 1,
        assetId: `img-${paint.imageHash.replace(/[^a-zA-Z0-9_-]/g, "")}`,
      });
    } else {
      diagnostics.push({
        nodeId,
        property: `fills.${paint.type}`,
        reason: `Fill type "${paint.type}" is not supported in initial V1 IR`,
        fallback: "Omitted fill",
        severity: "warning",
      });
    }
  }

  return result.length > 0 ? result : undefined;
}

function mapStrokes(
  nodeId: string,
  strokes: RawFigmaPaint[] | undefined,
  strokeWeight: number | undefined,
  strokeAlign: string | undefined,
  diagnostics: IrDiagnostic[],
): IrStroke[] | undefined {
  if (!strokes || strokes.length === 0 || !strokeWeight) return undefined;
  const result: IrStroke[] = [];

  for (const stroke of strokes) {
    if (stroke.visible === false) continue;
    if (stroke.type === "SOLID" && stroke.color) {
      const align =
        strokeAlign === "INSIDE"
          ? "inside"
          : strokeAlign === "OUTSIDE"
            ? "outside"
            : "center";
      result.push({
        type: "solid",
        color: {
          r: stroke.color.r,
          g: stroke.color.g,
          b: stroke.color.b,
          a: stroke.color.a ?? 1,
        },
        weight: strokeWeight,
        align,
      });
    } else {
      diagnostics.push({
        nodeId,
        property: `strokes.${stroke.type}`,
        reason: `Stroke type "${stroke.type}" is not supported`,
        severity: "warning",
      });
    }
  }

  return result.length > 0 ? result : undefined;
}

function mapRadii(node: RawFigmaNode): IrRadii | undefined {
  if (typeof node.cornerRadius === "number" && node.cornerRadius > 0) {
    return {
      topLeft: node.cornerRadius,
      topRight: node.cornerRadius,
      bottomRight: node.cornerRadius,
      bottomLeft: node.cornerRadius,
    };
  }
  const tl = node.topLeftRadius ?? 0;
  const tr = node.topRightRadius ?? 0;
  const br = node.bottomRightRadius ?? 0;
  const bl = node.bottomLeftRadius ?? 0;
  if (tl > 0 || tr > 0 || br > 0 || bl > 0) {
    return { topLeft: tl, topRight: tr, bottomRight: br, bottomLeft: bl };
  }
  return undefined;
}

function mapLayout(node: RawFigmaNode): IrLayout {
  const mode =
    node.layoutMode === "HORIZONTAL"
      ? "horizontal"
      : node.layoutMode === "VERTICAL"
        ? "vertical"
        : "none";

  const primaryMap: Record<string, IrLayout["primaryAxisAlign"]> = {
    MIN: "min",
    CENTER: "center",
    MAX: "max",
    SPACE_BETWEEN: "space-between",
  };

  const counterMap: Record<string, IrLayout["counterAxisAlign"]> = {
    MIN: "min",
    CENTER: "center",
    MAX: "max",
    STRETCH: "stretch",
  };

  const sizingMap: Record<string, "fixed" | "hug" | "fill"> = {
    FIXED: "fixed",
    HUG: "hug",
    FILL: "fill",
  };

  return {
    mode,
    wrap: node.layoutWrap === "WRAP" ? true : undefined,
    gap: typeof node.itemSpacing === "number" ? node.itemSpacing : undefined,
    padding:
      typeof node.paddingTop === "number" ||
      typeof node.paddingRight === "number" ||
      typeof node.paddingBottom === "number" ||
      typeof node.paddingLeft === "number"
        ? {
            top: node.paddingTop ?? 0,
            right: node.paddingRight ?? 0,
            bottom: node.paddingBottom ?? 0,
            left: node.paddingLeft ?? 0,
          }
        : undefined,
    primaryAxisAlign: node.primaryAxisAlignItems
      ? primaryMap[node.primaryAxisAlignItems]
      : undefined,
    counterAxisAlign: node.counterAxisAlignItems
      ? counterMap[node.counterAxisAlignItems]
      : undefined,
    sizingHorizontal: node.layoutSizingHorizontal
      ? sizingMap[node.layoutSizingHorizontal]
      : undefined,
    sizingVertical: node.layoutSizingVertical
      ? sizingMap[node.layoutSizingVertical]
      : undefined,
  };
}

function parseNode(raw: RawFigmaNode, rootDiagnostics: IrDiagnostic[]): IrNode {
  const nodeDiagnostics: IrDiagnostic[] = [];

  if (raw.effects && raw.effects.some((e) => e.visible !== false)) {
    nodeDiagnostics.push({
      nodeId: raw.id,
      property: "effects",
      reason: "Figma effects are not yet mapped in Phase 2",
      fallback: "Rendered without effects",
      severity: "info",
    });
  }

  const base = {
    id: raw.id,
    name: raw.name,
    visible: raw.visible ?? true,
    opacity: raw.opacity ?? 1,
    geometry: {
      x: raw.x,
      y: raw.y,
      width: Math.max(0, raw.width),
      height: Math.max(0, raw.height),
    },
    fills: mapFills(raw.id, raw.fills, nodeDiagnostics),
    strokes: mapStrokes(
      raw.id,
      raw.strokes,
      raw.strokeWeight,
      raw.strokeAlign,
      nodeDiagnostics,
    ),
    radii: mapRadii(raw),
    unsupported: nodeDiagnostics.length > 0 ? nodeDiagnostics : undefined,
  };

  rootDiagnostics.push(...nodeDiagnostics);

  if (raw.type === "TEXT") {
    const alignMap: Record<string, "left" | "center" | "right" | "justified"> = {
      LEFT: "left",
      CENTER: "center",
      RIGHT: "right",
      JUSTIFIED: "justified",
    };
    return {
      ...base,
      type: "TEXT",
      typography: {
        characters: raw.characters ?? "",
        fontFamily: raw.fontFamily ?? "Inter",
        fontWeight: raw.fontWeight ?? 400,
        fontSize: raw.fontSize ?? 16,
        lineHeightPx: raw.lineHeightPx,
        letterSpacingPx: raw.letterSpacingPx,
        textAlignHorizontal: raw.textAlignHorizontal
          ? alignMap[raw.textAlignHorizontal]
          : undefined,
      },
    };
  }

  if (raw.type === "RECTANGLE" || raw.type === "ELLIPSE") {
    return {
      ...base,
      type: raw.type,
    };
  }

  if (
    raw.type === "FRAME" ||
    raw.type === "SECTION" ||
    raw.type === "COMPONENT" ||
    raw.type === "INSTANCE" ||
    raw.type === "GROUP"
  ) {
    return {
      ...base,
      type: raw.type,
      layout: mapLayout(raw),
      clipsContent: raw.clipsContent,
      children: (raw.children ?? []).map((child) =>
        parseNode(child, rootDiagnostics),
      ),
    };
  }

  return {
    ...base,
    type: "VECTOR",
    assetId: raw.vectorAssetId,
  };
}

export function parseFigmaExtractionToIr(
  extraction: RawFigmaExtraction,
): PortalIrSnapshot {
  const diagnostics: IrDiagnostic[] = [];
  const root = parseNode(extraction.root, diagnostics);

  const extMap: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/svg+xml": "svg",
  };

  const assets: IrAssetRef[] = extraction.assets.map((asset) => ({
    id: asset.id,
    kind: asset.kind,
    mimeType: asset.mimeType,
    relativePath: `assets/${asset.id}.${extMap[asset.mimeType] ?? "bin"}`,
    width: asset.width,
    height: asset.height,
    contentHash: asset.contentHash,
  }));

  return {
    schemaVersion: PORTAL_IR_SCHEMA_VERSION,
    sessionId: extraction.sessionId,
    revision: extraction.revision,
    source: {
      type: "figma",
      fileKey: extraction.fileKey,
    },
    root,
    assets,
    diagnostics: diagnostics.length > 0 ? diagnostics : undefined,
  };
}
