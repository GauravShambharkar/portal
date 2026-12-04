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

export interface IrFill {
  type: "solid" | "image";
  visible: boolean;
  opacity?: number;
  color?: IrColor;
  assetId?: string;
}

export interface IrStroke {
  type: "solid";
  color: IrColor;
  weight: number;
  align?: "inside" | "center" | "outside";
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
  fontSize: number;
  lineHeightPx?: number;
  letterSpacingPx?: number;
  textAlignHorizontal?: "left" | "center" | "right" | "justified";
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
  fills?: IrFill[];
  strokes?: IrStroke[];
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
