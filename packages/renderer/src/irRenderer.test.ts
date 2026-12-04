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
  });
});
