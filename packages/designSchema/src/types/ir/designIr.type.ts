export const PORTAL_IR_SCHEMA_VERSION = "1.0" as const;

export type DiagnosticSeverity = "info" | "warning" | "error";

export interface IrDiagnostic {
  nodeId: string;
  property: string;
  reason: string;
  fallback?: string;
  severity: DiagnosticSeverity;
}

export interface IrColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface IrGradientStop {
  position: number;
  color: IrColor;
}

export interface IrFill {
  type: "solid" | "image" | "gradient-linear";
  visible: boolean;
  opacity?: number;
  color?: IrColor;
  assetId?: string;
  imageScaleMode?: "FILL" | "FIT" | "CROP" | "TILE";
  gradientAngleDeg?: number;
  gradientStops?: IrGradientStop[];
}

export interface IrStroke {
  type: "solid";
  color: IrColor;
  weight: number;
  align?: "inside" | "center" | "outside";
  dashed?: boolean;
}

export interface IrEffect {
  type: "drop-shadow" | "inner-shadow" | "layer-blur" | "background-blur";
  visible: boolean;
  color?: IrColor;
  offsetX?: number;
  offsetY?: number;
  radius: number;
  spread?: number;
}

export interface IrRadii {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

export interface IrGeometry {
  x?: number;
  y?: number;
  width: number;
  height: number;
}

export interface IrLayout {
  mode: "none" | "horizontal" | "vertical";
  wrap?: boolean;
  gap?: number;
  padding?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  primaryAxisAlign?: "min" | "center" | "max" | "space-between";
  counterAxisAlign?: "min" | "center" | "max" | "stretch";
  sizingHorizontal?: "fixed" | "hug" | "fill";
  sizingVertical?: "fixed" | "hug" | "fill";
}

export interface IrTypography {
  characters: string;
  fontFamily: string;
  fontWeight: number;
  fontStyle?: "normal" | "italic";
  fontSize: number;
  lineHeightPx?: number;
  lineHeightPercent?: number;
  letterSpacingPx?: number;
  letterSpacingPercent?: number;
  textAlignHorizontal?: "left" | "center" | "right" | "justified";
  textDecoration?: "none" | "underline" | "line-through";
  textCase?: "original" | "upper" | "lower" | "title";
  textAutoResize?: "none" | "width-and-height" | "height" | "truncate";
}

export interface IrAssetRef {
  id: string;
  kind: "image" | "svg";
  mimeType: string;
  relativePath: string;
  width?: number;
  height?: number;
  contentHash?: string;
}

export interface IrBaseNode {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  geometry: IrGeometry;
  rotation?: number;
  positioning?: "auto" | "absolute";
  layoutGrow?: number;
  layoutAlign?: "inherit" | "stretch";
  sizingHorizontal?: "fixed" | "hug" | "fill";
  sizingVertical?: "fixed" | "hug" | "fill";
  fills?: IrFill[];
  strokes?: IrStroke[];
  effects?: IrEffect[];
  radii?: IrRadii;
  unsupported?: IrDiagnostic[];
}

export interface IrFrameNode extends IrBaseNode {
  type: "FRAME" | "SECTION" | "COMPONENT" | "INSTANCE" | "GROUP";
  layout: IrLayout;
  clipsContent?: boolean;
  children: IrNode[];
}

export interface IrRectangleNode extends IrBaseNode {
  type: "RECTANGLE" | "ELLIPSE";
}

export interface IrTextNode extends IrBaseNode {
  type: "TEXT";
  typography: IrTypography;
}

export interface IrVectorNode extends IrBaseNode {
  type: "VECTOR";
  assetId?: string;
}

export type IrNode = IrFrameNode | IrRectangleNode | IrTextNode | IrVectorNode;

export interface PortalIrSnapshot {
  schemaVersion: typeof PORTAL_IR_SCHEMA_VERSION;
  sessionId: string;
  revision: number;
  source: {
    type: "figma";
    fileKey?: string;
  };
  root: IrNode;
  assets: IrAssetRef[];
  diagnostics?: IrDiagnostic[];
}
