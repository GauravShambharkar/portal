import { z } from "zod";
import {
  PORTAL_IR_SCHEMA_VERSION,
  type IrNode,
} from "../../types/ir/designIr.type.js";

export const MAX_TREE_DEPTH = 80;
export const MAX_NODE_COUNT = 25000;

export const irColorSchema = z.object({
  r: z.number().min(0).max(1),
  g: z.number().min(0).max(1),
  b: z.number().min(0).max(1),
  a: z.number().min(0).max(1),
});

export const irDiagnosticSchema = z.object({
  nodeId: z.string().min(1),
  property: z.string().min(1),
  reason: z.string().min(1),
  fallback: z.string().optional(),
  severity: z.enum(["info", "warning", "error"]),
});

export const irGradientStopSchema = z.object({
  position: z.number().min(0).max(1),
  color: irColorSchema,
});

export const irFillSchema = z.object({
  type: z.enum(["solid", "image", "gradient-linear"]),
  visible: z.boolean(),
  opacity: z.number().min(0).max(1).optional(),
  color: irColorSchema.optional(),
  assetId: z.string().min(1).optional(),
  imageScaleMode: z.enum(["FILL", "FIT", "CROP", "TILE"]).optional(),
  gradientAngleDeg: z.number().finite().optional(),
  gradientStops: z.array(irGradientStopSchema).optional(),
});

export const irStrokeSchema = z.object({
  type: z.literal("solid"),
  color: irColorSchema,
  weight: z.number().nonnegative().max(1000),
  align: z.enum(["inside", "center", "outside"]).optional(),
  dashed: z.boolean().optional(),
});

export const irEffectSchema = z.object({
  type: z.enum(["drop-shadow", "inner-shadow", "layer-blur", "background-blur"]),
  visible: z.boolean(),
  color: irColorSchema.optional(),
  offsetX: z.number().finite().optional(),
  offsetY: z.number().finite().optional(),
  radius: z.number().nonnegative().max(1000),
  spread: z.number().finite().optional(),
});

export const irRadiiSchema = z.object({
  topLeft: z.number().nonnegative(),
  topRight: z.number().nonnegative(),
  bottomRight: z.number().nonnegative(),
  bottomLeft: z.number().nonnegative(),
});

export const irGeometrySchema = z.object({
  x: z.number().finite().optional(),
  y: z.number().finite().optional(),
  width: z.number().nonnegative().max(50000),
  height: z.number().nonnegative().max(50000),
});

export const irLayoutSchema = z.object({
  mode: z.enum(["none", "horizontal", "vertical"]),
  wrap: z.boolean().optional(),
  gap: z.number().finite().min(-5000).max(5000).optional(),
  padding: z
    .object({
      top: z.number().nonnegative(),
      right: z.number().nonnegative(),
      bottom: z.number().nonnegative(),
      left: z.number().nonnegative(),
    })
    .optional(),
  primaryAxisAlign: z
    .enum(["min", "center", "max", "space-between"])
    .optional(),
  counterAxisAlign: z.enum(["min", "center", "max", "stretch"]).optional(),
  sizingHorizontal: z.enum(["fixed", "hug", "fill"]).optional(),
  sizingVertical: z.enum(["fixed", "hug", "fill"]).optional(),
});

export const irTypographySchema = z.object({
  characters: z.string().max(100_000),
  fontFamily: z.string().min(1).max(256),
  fontWeight: z.number().int().min(100).max(1000),
  fontStyle: z.enum(["normal", "italic"]).optional(),
  fontSize: z.number().positive().max(2000),
  lineHeightPx: z.number().nonnegative().max(5000).optional(),
  lineHeightPercent: z.number().nonnegative().max(5000).optional(),
  letterSpacingPx: z.number().finite().optional(),
  letterSpacingPercent: z.number().finite().optional(),
  textAlignHorizontal: z
    .enum(["left", "center", "right", "justified"])
    .optional(),
  textDecoration: z.enum(["none", "underline", "line-through"]).optional(),
  textCase: z.enum(["original", "upper", "lower", "title"]).optional(),
  textAutoResize: z
    .enum(["none", "width-and-height", "height", "truncate"])
    .optional(),
});

export const irAssetRefSchema = z.object({
  id: z.string().min(1).max(256).regex(/^[a-zA-Z0-9_-]+$/),
  kind: z.enum(["image", "svg"]),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]),
  relativePath: z.string().min(1).max(512),
  width: z.number().nonnegative().optional(),
  height: z.number().nonnegative().optional(),
  contentHash: z.string().max(128).optional(),
});

const irBaseNodeFields = {
  id: z.string().min(1).max(512),
  name: z.string().max(1024),
  visible: z.boolean(),
  opacity: z.number().min(0).max(1),
  geometry: irGeometrySchema,
  rotation: z.number().finite().optional(),
  positioning: z.enum(["auto", "absolute"]).optional(),
  layoutGrow: z.number().finite().optional(),
  layoutAlign: z.enum(["inherit", "stretch"]).optional(),
  sizingHorizontal: z.enum(["fixed", "hug", "fill"]).optional(),
  sizingVertical: z.enum(["fixed", "hug", "fill"]).optional(),
  fills: z.array(irFillSchema).optional(),
  strokes: z.array(irStrokeSchema).optional(),
  effects: z.array(irEffectSchema).optional(),
  radii: irRadiiSchema.optional(),
  unsupported: z.array(irDiagnosticSchema).optional(),
};

export const irNodeSchema: z.ZodType<IrNode> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({
      ...irBaseNodeFields,
      type: z.enum(["FRAME", "SECTION", "COMPONENT", "INSTANCE", "GROUP"]),
      layout: irLayoutSchema,
      clipsContent: z.boolean().optional(),
      children: z.array(irNodeSchema),
    }),
    z.object({
      ...irBaseNodeFields,
      type: z.enum(["RECTANGLE", "ELLIPSE"]),
    }),
    z.object({
      ...irBaseNodeFields,
      type: z.literal("TEXT"),
      typography: irTypographySchema,
    }),
    z.object({
      ...irBaseNodeFields,
      type: z.literal("VECTOR"),
      assetId: z.string().min(1).optional(),
    }),
  ]),
);

export const portalIrSnapshotSchema = z
  .object({
    schemaVersion: z.literal(PORTAL_IR_SCHEMA_VERSION),
    sessionId: z.string().min(3).max(128).regex(/^[a-zA-Z0-9_-]+$/),
    revision: z.number().int().nonnegative(),
    source: z.object({
      type: z.literal("figma"),
      fileKey: z.string().max(128).optional(),
    }),
    root: irNodeSchema,
    assets: z.array(irAssetRefSchema).max(2000),
    diagnostics: z.array(irDiagnosticSchema).optional(),
  })
  .superRefine((snapshot, ctx) => {
    let count = 0;
    const visit = (node: IrNode, depth: number): boolean => {
      count += 1;
      if (count > MAX_NODE_COUNT) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Node count exceeds maximum of ${MAX_NODE_COUNT}`,
        });
        return false;
      }
      if (depth > MAX_TREE_DEPTH) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Tree depth exceeds maximum of ${MAX_TREE_DEPTH}`,
        });
        return false;
      }
      if ("children" in node) {
        for (const child of node.children) {
          if (!visit(child, depth + 1)) return false;
        }
      }
      return true;
    };
    visit(snapshot.root, 1);
  });
