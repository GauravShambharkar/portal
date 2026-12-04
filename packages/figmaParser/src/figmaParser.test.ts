import { describe, expect, it } from "vitest";
import { portalIrSnapshotSchema } from "@repo/design-schema";
import { parseFigmaExtractionToIr } from "./services/parser/figmaParser.service.js";

describe("parseFigmaExtractionToIr", () => {
  it("normalizes a Figma frame with text, rectangle, and image fill into valid Portal IR", () => {
    const ir = parseFigmaExtractionToIr({
      sessionId: "session-abc",
      revision: 1,
      root: {
        id: "1:1",
        type: "FRAME",
        name: "Hero",
        width: 1440,
        height: 650,
        layoutMode: "VERTICAL",
        itemSpacing: 16,
        fills: [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }],
        children: [
          {
            id: "1:2",
            type: "TEXT",
            name: "Title",
            width: 400,
            height: 48,
            characters: "Welcome to Portal",
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: 36,
          },
          {
            id: "1:3",
            type: "RECTANGLE",
            name: "Hero Image",
            width: 600,
            height: 300,
            fills: [{ type: "IMAGE", imageHash: "abc123" }],
          },
        ],
      },
      assets: [
        {
          id: "img-abc123",
          kind: "image",
          mimeType: "image/png",
          width: 600,
          height: 300,
        },
      ],
    });

    const validated = portalIrSnapshotSchema.safeParse(ir);
    expect(validated.success).toBe(true);
    expect(ir.root.type).toBe("FRAME");
    expect(ir.assets).toHaveLength(1);
    expect(ir.assets[0].relativePath).toBe("assets/img-abc123.png");
  });
});
