export interface RawFigmaColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface RawFigmaGradientStop {
  position: number;
  color: RawFigmaColor;
}

export interface RawFigmaPaint {
  type: string;
  visible?: boolean;
  opacity?: number;
  color?: RawFigmaColor;
  imageHash?: string | null;
  scaleMode?: "FILL" | "FIT" | "CROP" | "TILE";
  gradientStops?: RawFigmaGradientStop[];
  gradientHandlePositions?: Array<{ x: number; y: number }>;
}

export interface RawFigmaEffect {
  type: string;
  visible?: boolean;
  color?: RawFigmaColor;
  offset?: { x: number; y: number };
  radius?: number;
  spread?: number;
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
  rotation?: number;
  layoutPositioning?: string;
  layoutGrow?: number;
  layoutAlign?: string;
  fills?: RawFigmaPaint[];
  strokes?: RawFigmaPaint[];
  strokeWeight?: number;
  strokeAlign?: string;
  dashPattern?: number[];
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
  fontStyle?: string;
  fontWeight?: number;
  fontSize?: number;
  lineHeightPx?: number;
  lineHeightPercent?: number;
  letterSpacingPx?: number;
  letterSpacingPercent?: number;
  textAlignHorizontal?: string;
  textDecoration?: string;
  textCase?: string;
  textAutoResize?: string;
  effects?: RawFigmaEffect[];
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
