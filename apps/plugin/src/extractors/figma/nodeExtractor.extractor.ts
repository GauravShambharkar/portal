import type {
  RawFigmaAssetMeta,
  RawFigmaEffect,
  RawFigmaNode,
  RawFigmaPaint,
} from "@repo/figma-parser";

export interface ExtractedAssetPayload extends RawFigmaAssetMeta {
  dataBase64: string;
}

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function uint8ToBase64(bytes: Uint8Array): string {
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const triplet = (a << 16) | (b << 8) | c;
    result += BASE64_CHARS[(triplet >> 18) & 63];
    result += BASE64_CHARS[(triplet >> 12) & 63];
    result += i + 1 < bytes.length ? BASE64_CHARS[(triplet >> 6) & 63] : "=";
    result += i + 2 < bytes.length ? BASE64_CHARS[triplet & 63] : "=";
  }
  return result;
}

function mapPaints(
  paints: readonly Paint[] | typeof figma.mixed,
): RawFigmaPaint[] | undefined {
  if (paints === figma.mixed || !Array.isArray(paints)) return undefined;
  return paints.map((paint) => {
    if (paint.type === "SOLID") {
      return {
        type: "SOLID",
        visible: paint.visible,
        opacity: paint.opacity,
        color: { r: paint.color.r, g: paint.color.g, b: paint.color.b, a: 1 },
      };
    }
    if (paint.type === "IMAGE") {
      return {
        type: "IMAGE",
        visible: paint.visible,
        opacity: paint.opacity,
        imageHash: paint.imageHash,
        scaleMode:
          paint.scaleMode === "FILL" ||
          paint.scaleMode === "FIT" ||
          paint.scaleMode === "CROP" ||
          paint.scaleMode === "TILE"
            ? paint.scaleMode
            : undefined,
      };
    }
    if (paint.type === "GRADIENT_LINEAR") {
      return {
        type: "GRADIENT_LINEAR",
        visible: paint.visible,
        opacity: paint.opacity,
        gradientStops: paint.gradientStops.map((stop: ColorStop) => ({
          position: stop.position,
          color: {
            r: stop.color.r,
            g: stop.color.g,
            b: stop.color.b,
            a: stop.color.a,
          },
        })),
        gradientHandlePositions: paint.gradientTransform
          ? [
              {
                x: paint.gradientTransform[0][2],
                y: paint.gradientTransform[1][2],
              },
              {
                x: paint.gradientTransform[0][0] + paint.gradientTransform[0][2],
                y: paint.gradientTransform[1][0] + paint.gradientTransform[1][2],
              },
            ]
          : undefined,
      };
    }
    return {
      type: paint.type,
      visible: paint.visible,
      opacity: paint.opacity,
    };
  });
}

function mapEffects(effects: readonly Effect[]): RawFigmaEffect[] {
  return effects.map((effect) => {
    if (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW") {
      return {
        type: effect.type,
        visible: effect.visible,
        color: {
          r: effect.color.r,
          g: effect.color.g,
          b: effect.color.b,
          a: effect.color.a,
        },
        offset: { x: effect.offset.x, y: effect.offset.y },
        radius: effect.radius,
        spread: effect.spread,
      };
    }
    if (effect.type === "LAYER_BLUR" || effect.type === "BACKGROUND_BLUR") {
      return {
        type: effect.type,
        visible: effect.visible,
        radius: effect.radius,
      };
    }
    return {
      type: effect.type,
      visible: effect.visible,
    };
  });
}

async function collectImageAssets(
  paints: RawFigmaPaint[] | undefined,
  assetsMap: Map<string, ExtractedAssetPayload>,
): Promise<void> {
  if (!paints) return;
  for (const paint of paints) {
    if (paint.type !== "IMAGE" || !paint.imageHash || paint.visible === false) {
      continue;
    }
    const assetId = `img-${paint.imageHash.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    if (assetsMap.has(assetId)) continue;

    const image = figma.getImageByHash(paint.imageHash);
    if (!image) continue;
    const bytes = await image.getBytesAsync();
    if (bytes.length === 0) continue;
    const isJpeg = bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
    const isWebp =
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;
    const mimeType = isJpeg
      ? "image/jpeg"
      : isWebp
        ? "image/webp"
        : "image/png";
    assetsMap.set(assetId, {
      id: assetId,
      kind: "image",
      mimeType,
      dataBase64: uint8ToBase64(bytes),
    });
  }
}

const VECTOR_LIKE_TYPES = new Set([
  "VECTOR",
  "STAR",
  "POLYGON",
  "BOOLEAN_OPERATION",
  "LINE",
]);

const GRAPHIC_LEAF_TYPES = new Set([
  "VECTOR",
  "STAR",
  "POLYGON",
  "BOOLEAN_OPERATION",
  "LINE",
  "ELLIPSE",
  "RECTANGLE",
]);

function isPureGraphicGroup(node: SceneNode): boolean {
  if (node.type !== "GROUP") return false;
  if (!("children" in node) || node.children.length === 0) return false;

  const checkSubtree = (children: readonly SceneNode[]): boolean => {
    for (const child of children) {
      if ("isMask" in child && child.isMask) return true;
      if (child.type === "TEXT") return false;
      if (
        child.type === "FRAME" ||
        child.type === "COMPONENT" ||
        child.type === "INSTANCE" ||
        child.type === "SECTION"
      ) {
        return false;
      }
      if (child.type === "GROUP") {
        if ("children" in child && !checkSubtree(child.children)) return false;
      } else if (!GRAPHIC_LEAF_TYPES.has(child.type)) {
        return false;
      }
    }
    return true;
  };

  return checkSubtree(node.children);
}

export async function extractFigmaNodeTree(rootNode: SceneNode): Promise<{
  root: RawFigmaNode;
  assets: ExtractedAssetPayload[];
}> {
  const assetsMap = new Map<string, ExtractedAssetPayload>();

  async function walk(
    node: SceneNode,
    parentBox: Rect | null = null,
  ): Promise<RawFigmaNode> {
    const fills = "fills" in node ? mapPaints(node.fills) : undefined;
    await collectImageAssets(fills, assetsMap);

    const strokes = "strokes" in node ? mapPaints(node.strokes) : undefined;

    const absBox = "absoluteBoundingBox" in node ? node.absoluteBoundingBox : null;
    const nodeX =
      absBox && parentBox
        ? absBox.x - parentBox.x
        : "x" in node
          ? node.x
          : 0;
    const nodeY =
      absBox && parentBox
        ? absBox.y - parentBox.y
        : "y" in node
          ? node.y
          : 0;

    const raw: RawFigmaNode = {
      id: node.id,
      type: node.type,
      name: node.name,
      visible: node.visible,
      opacity: "opacity" in node ? node.opacity : 1,
      x: nodeX,
      y: nodeY,
      width: node.width,
      height: node.height,
      rotation: "rotation" in node ? node.rotation : undefined,
      layoutPositioning:
        "layoutPositioning" in node ? node.layoutPositioning : undefined,
      layoutGrow: "layoutGrow" in node ? node.layoutGrow : undefined,
      layoutAlign: "layoutAlign" in node ? node.layoutAlign : undefined,
      fills,
      strokes,
      strokeWeight:
        "strokeWeight" in node && typeof node.strokeWeight === "number"
          ? node.strokeWeight
          : undefined,
      strokeAlign: "strokeAlign" in node ? node.strokeAlign : undefined,
      dashPattern:
        "dashPattern" in node && Array.isArray(node.dashPattern)
          ? [...node.dashPattern]
          : undefined,
      effects:
        "effects" in node && Array.isArray(node.effects)
          ? mapEffects(node.effects)
          : undefined,
    };

    if ("cornerRadius" in node && typeof node.cornerRadius === "number") {
      raw.cornerRadius = node.cornerRadius;
    } else if ("topLeftRadius" in node) {
      raw.topLeftRadius = node.topLeftRadius;
      raw.topRightRadius = node.topRightRadius;
      raw.bottomRightRadius = node.bottomRightRadius;
      raw.bottomLeftRadius = node.bottomLeftRadius;
    }

    if ("clipsContent" in node) {
      raw.clipsContent = node.clipsContent;
    }

    if ("layoutMode" in node) {
      raw.layoutMode = node.layoutMode;
      raw.layoutWrap = node.layoutWrap;
      raw.itemSpacing = node.itemSpacing;
      raw.paddingTop = node.paddingTop;
      raw.paddingRight = node.paddingRight;
      raw.paddingBottom = node.paddingBottom;
      raw.paddingLeft = node.paddingLeft;
      raw.primaryAxisAlignItems = node.primaryAxisAlignItems;
      raw.counterAxisAlignItems = node.counterAxisAlignItems;
    }

    if ("layoutSizingHorizontal" in node) {
      raw.layoutSizingHorizontal = node.layoutSizingHorizontal;
    }
    if ("layoutSizingVertical" in node) {
      raw.layoutSizingVertical = node.layoutSizingVertical;
    }

    if (node.type === "TEXT") {
      raw.characters = node.characters;
      const hasChars = node.characters.length > 0;
      const fontName =
        node.fontName !== figma.mixed
          ? node.fontName
          : hasChars
            ? node.getRangeFontName(0, 1)
            : figma.mixed;
      if (fontName !== figma.mixed) {
        raw.fontFamily = fontName.family;
        raw.fontStyle = fontName.style;
      }

      const fontWeight =
        typeof node.fontWeight === "number"
          ? node.fontWeight
          : hasChars
            ? node.getRangeFontWeight(0, 1)
            : figma.mixed;
      if (typeof fontWeight === "number") {
        raw.fontWeight = fontWeight;
      }

      const fontSize =
        typeof node.fontSize === "number"
          ? node.fontSize
          : hasChars
            ? node.getRangeFontSize(0, 1)
            : figma.mixed;
      if (typeof fontSize === "number") {
        raw.fontSize = fontSize;
      }

      const lineHeight =
        node.lineHeight !== figma.mixed
          ? node.lineHeight
          : hasChars
            ? node.getRangeLineHeight(0, 1)
            : figma.mixed;
      if (lineHeight !== figma.mixed) {
        if (lineHeight.unit === "PIXELS") {
          raw.lineHeightPx = lineHeight.value;
        } else if (lineHeight.unit === "PERCENT") {
          raw.lineHeightPercent = lineHeight.value;
        }
      }

      const letterSpacing =
        node.letterSpacing !== figma.mixed
          ? node.letterSpacing
          : hasChars
            ? node.getRangeLetterSpacing(0, 1)
            : figma.mixed;
      if (letterSpacing !== figma.mixed) {
        if (letterSpacing.unit === "PIXELS") {
          raw.letterSpacingPx = letterSpacing.value;
        } else if (letterSpacing.unit === "PERCENT") {
          raw.letterSpacingPercent = letterSpacing.value;
        }
      }

      raw.textAlignHorizontal = node.textAlignHorizontal;
      const textDecoration =
        node.textDecoration !== figma.mixed
          ? node.textDecoration
          : hasChars
            ? node.getRangeTextDecoration(0, 1)
            : figma.mixed;
      if (textDecoration !== figma.mixed) {
        raw.textDecoration = textDecoration;
      }

      const textCase =
        node.textCase !== figma.mixed
          ? node.textCase
          : hasChars
            ? node.getRangeTextCase(0, 1)
            : figma.mixed;
      if (textCase !== figma.mixed) {
        raw.textCase = textCase;
      }
      raw.textAutoResize = node.textAutoResize;

      if (!raw.fills && hasChars) {
        const rangeFills = node.getRangeFills(0, 1);
        raw.fills = mapPaints(rangeFills);
      }
    }

    const shouldExportAsSvg =
      VECTOR_LIKE_TYPES.has(node.type) || isPureGraphicGroup(node);
    let exportedSvg = false;

    if (shouldExportAsSvg) {
      const assetId = `vec-${node.id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
      try {
        const svgBytes = await node.exportAsync({ format: "SVG" });
        if (svgBytes.length > 0) {
          assetsMap.set(assetId, {
            id: assetId,
            kind: "svg",
            mimeType: "image/svg+xml",
            width: Math.round(node.width),
            height: Math.round(node.height),
            dataBase64: uint8ToBase64(svgBytes),
          });
          raw.type = "VECTOR";
          raw.vectorAssetId = assetId;
          exportedSvg = true;
        }
      } catch {
        // fallback to child traversal if SVG export fails
      }
    }

    if ("children" in node && !exportedSvg && node.visible) {
      const children: RawFigmaNode[] = [];
      for (const child of node.children) {
        children.push(await walk(child, absBox));
      }
      raw.children = children;
    }

    return raw;
  }

  const root = await walk(rootNode);
  return { root, assets: Array.from(assetsMap.values()) };
}
