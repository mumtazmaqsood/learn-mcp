import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Under the 2026-07-28 spec there is no initialize handshake: every request
// carries the protocol version, the client's capabilities and its info in _meta.
function mcpRequest(id: number, method: string, params: Record<string, unknown>, name?: string) {
  return exports.default.fetch("http://localhost/mcp", {
    method: "POST",
    headers: {
      host: "localhost",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": method,
      ...(name ? { "mcp-name": name } : {}),
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method,
      params: {
        ...params,
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "step-01-test", version: "1.0.0" },
        },
      },
    }),
  });
}

// The reply may come back as plain JSON or as one Server-Sent Event; read either.
// `any` because this test reads raw JSON-RPC replies of several shapes; the
// assertions below check the fields we rely on.
async function readJson(res: Response): Promise<any> {
  const text = await res.text();
  if (res.headers.get("content-type")?.includes("text/event-stream")) {
    const data = text.split("\n").find((line) => line.startsWith("data:"));
    return JSON.parse(data!.slice(5));
  }
  return JSON.parse(text);
}

describe("step 01 server", () => {
  it("lists the greet and get_time tools", async () => {
    const body = await readJson(await mcpRequest(1, "tools/list", {}));
    const names = body.result.tools.map((t: { name: string }) => t.name).sort();
    expect(names).toEqual(["get_time", "greet"]);
  });

  it("keeps 20 concurrent greet calls apart (no shared state)", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `User${i}`);
    const replies = await Promise.all(
      names.map((name, i) =>
        mcpRequest(i + 1, "tools/call", { name: "greet", arguments: { name } }, "greet").then(readJson),
      ),
    );
    replies.forEach((reply, i) => {
      expect(reply.id).toBe(i + 1);
      expect(reply.result.structuredContent.greeting).toContain(names[i]);
      // No other user's name may leak into this reply.
      for (const other of names) {
        if (other !== names[i]) expect(reply.result.content[0].text).not.toContain(`${other}!`);
      }
    });
  });

  it("returns a clear error for an unknown time zone", async () => {
    const body = await readJson(
      await mcpRequest(1, "tools/call", { name: "get_time", arguments: { timezone: "Mars/Olympus" } }, "get_time"),
    );
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0].text).toContain("Unknown time zone");
  });

  it("answers 404 outside /mcp", async () => {
    const res = await exports.default.fetch("http://localhost/");
    expect(res.status).toBe(404);
  });
});
