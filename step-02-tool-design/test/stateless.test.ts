import { describe, expect, it } from "vitest";
import { callTool, worker } from "./helpers";

describe("stateless server", () => {
  it("keeps 20 concurrent create_note calls apart (no shared state)", async () => {
    const titles = Array.from({ length: 20 }, (_, i) => `Call number ${i}`);
    const results = await Promise.all(
      titles.map((title, i) => callTool("create_note", { title, body: `Body ${i}`, kind: "call" }, i + 1)),
    );
    results.forEach((result, i) => {
      expect(result.structuredContent.title).toBe(titles[i]);
      expect(result.structuredContent.body).toBe(`Body ${i}`);
    });
    // Every note got its own ID.
    expect(new Set(results.map((r) => r.structuredContent.id)).size).toBe(20);
  });

  it("answers 404 outside /mcp", async () => {
    const res = await worker.fetch("http://localhost/");
    expect(res.status).toBe(404);
  });
});
