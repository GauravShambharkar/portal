export interface RawFigmaColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface RawFigmaPaint {
  type: string;
  visible?: boolean;
  opacity?: number;
  color?: RawFigmaColor;
  imageHash?: string | null;
}

export interface RawFigmaNode {
  id: string;
  type: string;
  name: string;
  visible?: boolean;
  opacity?: number;
  x?: number;
  y?: number;
  width: number;
  height: number;
  fills?: RawFigmaPaint[];
  strokes?: RawFigmaPaint[];
  strokeWeight?: number;
  strokeAlign?: string;
  topLeftRadius?: number;
  topRightRadius?: number;
  bottomRightRadius?: number;
  bottomLeftRadius?: number;
  cornerRadius?: number;
  clipsContent?: boolean;
  layoutMode?: string;
  layoutWrap?: string;
  itemSpacing?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  primaryAxisAlignItems?: string;
  counterAxisAlignItems?: string;
  layoutSizingHorizontal?: string;
  layoutSizingVertical?: string;
  characters?: string;
  fontFamily?: string;
  fontWeight?: number;
  fontSize?: number;
  lineHeightPx?: number;
  letterSpacingPx?: number;
  textAlignHorizontal?: string;
  effects?: Array<{ type: string; visible?: boolean }>;
  vectorAssetId?: string;
  children?: RawFigmaNode[];
}

export interface RawFigmaAssetMeta {
  id: string;
  kind: "image" | "svg";
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/svg+xml";
  width?: number;
  height?: number;
  contentHash?: string;
}

export interface RawFigmaExtraction {
  sessionId: string;
  revision: number;
  fileKey?: string;
  root: RawFigmaNode;
  assets: RawFigmaAssetMeta[];
}
