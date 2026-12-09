import {
  PORTAL_IR_SCHEMA_VERSION,
  type IrAssetRef,
  type IrDiagnostic,
  type IrEffect,
  type IrFill,
  type IrLayout,
  type IrNode,
  type IrRadii,
  type IrStroke,
  type PortalIrSnapshot,
} from "@repo/design-schema";
import type {
  RawFigmaEffect,
  RawFigmaExtraction,
  RawFigmaNode,
  RawFigmaPaint,
} from "../../types/figma/rawFigma.type.js";

function computeLinearAngleDeg(
  handles?: Array<{ x: number; y: number }>,
): number {
  if (!handles || handles.length < 2) return 180;
  const start = handles[0];
  const end = handles[1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  // CSS linear-gradient: 0deg is bottom-to-top, 90deg is left-to-right, 180deg is top-to-bottom
  const rad = Math.atan2(dy, dx);
  return Math.round(((rad * 180) / Math.PI + 90 + 360) % 360);
}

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
        ...(paint.scaleMode ? { imageScaleMode: paint.scaleMode } : {}),
      });
    } else if (paint.type === "GRADIENT_LINEAR" && paint.gradientStops) {
      result.push({
        type: "gradient-linear",
        visible: true,
        opacity: paint.opacity ?? 1,
        gradientAngleDeg: computeLinearAngleDeg(paint.gradientHandlePositions),
        gradientStops: paint.gradientStops.map((stop) => ({
          position: stop.position,
          color: {
            r: stop.color.r,
            g: stop.color.g,
            b: stop.color.b,
            a: stop.color.a ?? 1,
          },
        })),
      });
    } else {
      diagnostics.push({
        nodeId,
        property: `fills.${paint.type}`,
        reason: `Fill type "${paint.type}" is not supported`,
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
  dashPattern: number[] | undefined,
  diagnostics: IrDiagnostic[],
): IrStroke[] | undefined {
  if (!strokes || strokes.length === 0 || !strokeWeight) return undefined;
  const result: IrStroke[] = [];
  const isDashed = Array.isArray(dashPattern) && dashPattern.length > 0;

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
        dashed: isDashed || undefined,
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

function mapEffects(
  nodeId: string,
  effects: RawFigmaEffect[] | undefined,
  diagnostics: IrDiagnostic[],
): IrEffect[] | undefined {
  if (!effects || effects.length === 0) return undefined;
  const mapped: IrEffect[] = [];

  for (const effect of effects) {
    if (effect.visible === false) continue;
    if (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW") {
      mapped.push({
        type: effect.type === "DROP_SHADOW" ? "drop-shadow" : "inner-shadow",
        visible: true,
        color: effect.color
          ? {
              r: effect.color.r,
              g: effect.color.g,
              b: effect.color.b,
              a: effect.color.a ?? 1,
            }
          : { r: 0, g: 0, b: 0, a: 0.25 },
        offsetX: effect.offset?.x ?? 0,
        offsetY: effect.offset?.y ?? 4,
        radius: effect.radius ?? 4,
        spread: effect.spread ?? 0,
      });
    } else if (effect.type === "LAYER_BLUR" || effect.type === "BACKGROUND_BLUR") {
      mapped.push({
        type:
          effect.type === "LAYER_BLUR" ? "layer-blur" : "background-blur",
        visible: true,
        radius: effect.radius ?? 4,
      });
    } else {
      diagnostics.push({
        nodeId,
        property: `effects.${effect.type}`,
        reason: `Effect "${effect.type}" is not supported`,
        fallback: "Omitted effect",
        severity: "info",
      });
    }
  }

  return mapped.length > 0 ? mapped : undefined;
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

function mapSizing(val?: string): "fixed" | "hug" | "fill" | undefined {
  if (val === "FIXED") return "fixed";
  if (val === "HUG") return "hug";
  if (val === "FILL") return "fill";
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
    sizingHorizontal: mapSizing(node.layoutSizingHorizontal),
    sizingVertical: mapSizing(node.layoutSizingVertical),
  };
}

function inferWeightFromStyle(style?: string): number {
  if (!style) return 400;
  const lower = style.toLowerCase();
  if (lower.includes("thin")) return 100;
  if (lower.includes("extralight") || lower.includes("extra light")) return 200;
  if (lower.includes("light")) return 300;
  if (lower.includes("medium")) return 500;
  if (lower.includes("semibold") || lower.includes("semi bold")) return 600;
  if (lower.includes("extrabold") || lower.includes("extra bold")) return 800;
  if (lower.includes("bold")) return 700;
  if (lower.includes("black") || lower.includes("heavy")) return 900;
  return 400;
}

function parseNode(raw: RawFigmaNode, rootDiagnostics: IrDiagnostic[]): IrNode {
  const nodeDiagnostics: IrDiagnostic[] = [];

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
    rotation:
      typeof raw.rotation === "number" && Math.abs(raw.rotation) > 0.01
        ? raw.rotation
        : undefined,
    positioning:
      raw.layoutPositioning === "ABSOLUTE"
        ? ("absolute" as const)
        : ("auto" as const),
    layoutGrow: typeof raw.layoutGrow === "number" ? raw.layoutGrow : undefined,
    layoutAlign:
      raw.layoutAlign === "STRETCH"
        ? ("stretch" as const)
        : ("inherit" as const),
    sizingHorizontal: mapSizing(raw.layoutSizingHorizontal),
    sizingVertical: mapSizing(raw.layoutSizingVertical),
    fills: mapFills(raw.id, raw.fills, nodeDiagnostics),
    strokes: mapStrokes(
      raw.id,
      raw.strokes,
      raw.strokeWeight,
      raw.strokeAlign,
      raw.dashPattern,
      nodeDiagnostics,
    ),
    effects: mapEffects(raw.id, raw.effects, nodeDiagnostics),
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
    const decMap: Record<string, "none" | "underline" | "line-through"> = {
      NONE: "none",
      UNDERLINE: "underline",
      STRIKETHROUGH: "line-through",
    };
    const caseMap: Record<string, "original" | "upper" | "lower" | "title"> = {
      ORIGINAL: "original",
      UPPER: "upper",
      LOWER: "lower",
      TITLE: "title",
    };
    const autoResizeMap: Record<
      string,
      "none" | "width-and-height" | "height" | "truncate"
    > = {
      NONE: "none",
      WIDTH_AND_HEIGHT: "width-and-height",
      HEIGHT: "height",
      TRUNCATE: "truncate",
    };

    const isItalic = raw.fontStyle?.toLowerCase().includes("italic");
    return {
      ...base,
      type: "TEXT",
      typography: {
        characters: raw.characters ?? "",
        fontFamily: raw.fontFamily ?? "Inter",
        fontWeight: raw.fontWeight ?? inferWeightFromStyle(raw.fontStyle),
        fontStyle: isItalic ? "italic" : "normal",
        fontSize: raw.fontSize ?? 16,
        lineHeightPx: raw.lineHeightPx,
        lineHeightPercent: raw.lineHeightPercent,
        letterSpacingPx: raw.letterSpacingPx,
        letterSpacingPercent: raw.letterSpacingPercent,
        textAlignHorizontal: raw.textAlignHorizontal
          ? alignMap[raw.textAlignHorizontal]
          : undefined,
        textDecoration: raw.textDecoration
          ? decMap[raw.textDecoration]
          : undefined,
        textCase: raw.textCase ? caseMap[raw.textCase] : undefined,
        textAutoResize: raw.textAutoResize
          ? autoResizeMap[raw.textAutoResize]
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
    raw.type === "COMPONENT_SET" ||
    raw.type === "INSTANCE" ||
    raw.type === "GROUP" ||
    (!raw.vectorAssetId && Array.isArray(raw.children) && raw.children.length > 0)
  ) {
    const normalizedType =
      raw.type === "SECTION" ||
      raw.type === "COMPONENT" ||
      raw.type === "INSTANCE" ||
      raw.type === "GROUP"
        ? raw.type
        : "FRAME";
    return {
      ...base,
      type: normalizedType,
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
