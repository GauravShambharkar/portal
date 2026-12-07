import { describe, expect, it } from "vitest";
import { PORTAL_IR_SCHEMA_VERSION, type PortalIrSnapshot } from "@repo/design-schema";
import { renderIrSnapshot } from "./services/ir/irRenderer.service.js";

describe("renderIrSnapshot", () => {
  it("escapes text content and renders frame dimensions", () => {
    const snapshot: PortalIrSnapshot = {
      schemaVersion: PORTAL_IR_SCHEMA_VERSION,
      sessionId: "session-test1",
      revision: 1,
      source: { type: "figma" },
      assets: [],
      root: {
        id: "1:2",
        type: "FRAME",
        name: "Hero <Frame>",
        visible: true,
        opacity: 1,
        geometry: { width: 1440, height: 650 },
        layout: { mode: "vertical", gap: 16 },
        children: [
          {
            id: "1:3",
            type: "TEXT",
            name: "Heading",
            visible: true,
            opacity: 1,
            geometry: { width: 400, height: 48 },
            typography: {
              characters: "<script>alert(1)</script>",
              fontFamily: "Inter",
              fontWeight: 700,
              fontSize: 32,
            },
          },
        ],
      },
    };

    const result = renderIrSnapshot(snapshot);
    expect(result.output.html).toContain('data-width="1440"');
    expect(result.output.html).toContain('data-height="650"');
    expect(result.output.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(result.output.html).not.toContain("<script>alert(1)</script>");
    expect(result.output.html).toContain("<ui-popover>");
    expect(result.output.html).toContain("<ui-toggle-group");
  });

  it("renders freeform absolute children with coordinates, z-index, and rotation", () => {
    const snapshot: PortalIrSnapshot = {
      schemaVersion: PORTAL_IR_SCHEMA_VERSION,
      sessionId: "session-abs",
      revision: 1,
      source: { type: "figma" },
      assets: [],
      root: {
        id: "10:1",
        type: "FRAME",
        name: "Freeform Root",
        visible: true,
        opacity: 1,
        geometry: { width: 1280, height: 800 },
        layout: { mode: "none" },
        children: [
          {
            id: "10:2",
            type: "RECTANGLE",
            name: "Rotated Badge",
            visible: true,
            opacity: 1,
            rotation: 15,
            geometry: { x: 120, y: 240, width: 80, height: 40 },
          },
        ],
      },
    };

    const result = renderIrSnapshot(snapshot);
    expect(result.output.css).toContain("position: absolute;");
    expect(result.output.css).toContain("left: 120px;");
    expect(result.output.css).toContain("top: 240px;");
    expect(result.output.css).toContain("z-index: 0;");
    expect(result.output.css).toContain("transform: rotate(-15.00deg);");
  });

  it("preserves explicit height on hug containers whose children are all absolute", () => {
    const snapshot: PortalIrSnapshot = {
      schemaVersion: PORTAL_IR_SCHEMA_VERSION,
      sessionId: "session-hug-abs",
      revision: 1,
      source: { type: "figma" },
      assets: [],
      root: {
        id: "20:1",
        type: "FRAME",
        name: "Root",
        visible: true,
        opacity: 1,
        geometry: { width: 900, height: 400 },
        layout: { mode: "vertical" },
        children: [
          {
            id: "20:2",
            type: "FRAME",
            name: "Chart Wrapper",
            visible: true,
            opacity: 1,
            sizingHorizontal: "fill",
            sizingVertical: "hug",
            clipsContent: true,
            geometry: { width: 850, height: 320 },
            layout: { mode: "vertical" },
            children: [
              {
                id: "20:3",
                type: "VECTOR",
                name: "Line Chart",
                visible: true,
                opacity: 1,
                positioning: "absolute",
                geometry: { x: 40, y: 20, width: 740, height: 280 },
                assetId: "vec-20_3",
              },
            ],
          },
        ],
      },
    };

    const result = renderIrSnapshot(snapshot);
    expect(result.output.css).toContain("height: 320px;");
    expect(result.output.css).not.toContain("height: fit-content;");
  });
});
