import { exports } from "cloudflare:workers";

// The Worker under test. The generated types mark it optional, so check once here.
function getWorker() {
  if (!exports.default) throw new Error("The Worker has no default export.");
  return exports.default;
}
export const worker = getWorker();

// Under the 2026-07-28 spec there is no initialize handshake: every request
// carries the protocol version, the client's capabilities and its info in _meta.
export function mcpRequest(id: number, method: string, params: Record<string, unknown>, name?: string) {
  return worker.fetch("http://localhost/mcp", {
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
          "io.modelcontextprotocol/clientInfo": { name: "step-02-test", version: "1.0.0" },
        },
      },
    }),
  });
}

// The reply may come back as plain JSON or as one Server-Sent Event; read either.
// `any` because the tests read raw JSON-RPC replies of several shapes; the
// assertions check the fields we rely on.
export async function readJson(res: Response): Promise<any> {
  const text = await res.text();
  if (res.headers.get("content-type")?.includes("text/event-stream")) {
    const data = text.split("\n").find((line) => line.startsWith("data:"));
    return JSON.parse(data!.slice(5));
  }
  return JSON.parse(text);
}

/** Calls one tool and returns its result (or the JSON-RPC error). */
export async function callTool(name: string, args: Record<string, unknown>, id = 1): Promise<any> {
  const body = await readJson(await mcpRequest(id, "tools/call", { name, arguments: args }, name));
  return body.result ?? body.error;
}
