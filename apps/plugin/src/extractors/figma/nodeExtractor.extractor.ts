import type {
  RawFigmaAssetMeta,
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
      };
    }
    return {
      type: paint.type,
      visible: paint.visible,
      opacity: paint.opacity,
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
    assetsMap.set(assetId, {
      id: assetId,
      kind: "image",
      mimeType: "image/png",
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

export async function extractFigmaNodeTree(rootNode: SceneNode): Promise<{
  root: RawFigmaNode;
  assets: ExtractedAssetPayload[];
}> {
  const assetsMap = new Map<string, ExtractedAssetPayload>();

  async function walk(node: SceneNode): Promise<RawFigmaNode> {
    const fills = "fills" in node ? mapPaints(node.fills) : undefined;
    await collectImageAssets(fills, assetsMap);

    const strokes = "strokes" in node ? mapPaints(node.strokes) : undefined;

    const raw: RawFigmaNode = {
      id: node.id,
      type: node.type,
      name: node.name,
      visible: node.visible,
      opacity: "opacity" in node ? node.opacity : 1,
      x: "x" in node ? node.x : 0,
      y: "y" in node ? node.y : 0,
      width: node.width,
      height: node.height,
      fills,
      strokes,
      strokeWeight:
        "strokeWeight" in node && typeof node.strokeWeight === "number"
          ? node.strokeWeight
          : undefined,
      strokeAlign: "strokeAlign" in node ? node.strokeAlign : undefined,
      effects:
        "effects" in node && Array.isArray(node.effects)
          ? node.effects.map((e) => ({ type: e.type, visible: e.visible }))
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
      raw.layoutSizingHorizontal = node.layoutSizingHorizontal;
      raw.layoutSizingVertical = node.layoutSizingVertical;
    }

    if (node.type === "TEXT") {
      raw.characters = node.characters;
      if (node.fontName !== figma.mixed) {
        raw.fontFamily = node.fontName.family;
      }
      if (typeof node.fontWeight === "number") {
        raw.fontWeight = node.fontWeight;
      }
      if (typeof node.fontSize === "number") {
        raw.fontSize = node.fontSize;
      }
      if (
        node.lineHeight !== figma.mixed &&
        node.lineHeight.unit === "PIXELS"
      ) {
        raw.lineHeightPx = node.lineHeight.value;
      }
      if (
        node.letterSpacing !== figma.mixed &&
        node.letterSpacing.unit === "PIXELS"
      ) {
        raw.letterSpacingPx = node.letterSpacing.value;
      }
      raw.textAlignHorizontal = node.textAlignHorizontal;
    }

    if (VECTOR_LIKE_TYPES.has(node.type)) {
      const assetId = `vec-${node.id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
      try {
        const svgBytes = await node.exportAsync({ format: "SVG" });
        assetsMap.set(assetId, {
          id: assetId,
          kind: "svg",
          mimeType: "image/svg+xml",
          width: Math.round(node.width),
          height: Math.round(node.height),
          dataBase64: uint8ToBase64(svgBytes),
        });
        raw.vectorAssetId = assetId;
      } catch {
        // fallback without SVG asset if export fails
      }
    }

    if ("children" in node && !VECTOR_LIKE_TYPES.has(node.type) && node.visible) {
      const children: RawFigmaNode[] = [];
      for (const child of node.children) {
        children.push(await walk(child));
      }
      raw.children = children;
    }

    return raw;
  }

  const root = await walk(rootNode);
  return { root, assets: Array.from(assetsMap.values()) };
}
