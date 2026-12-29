// ⚠️ A deliberately BAD tool, for comparison only. It is NOT registered on the
// server (nothing imports this file). See tool-design-comparison.md for why
// list_notes, get_note, create_note and delete_note in server.ts are better.
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadNotesTool(server: McpServer, kv: KVNamespace): void {
  server.registerTool(
    // A vague name: "data" could mean anything, and no user says "do data".
    "do_data",
    {
      // No title and no description, so the model has to guess what this does.
      // A loose schema: any action string, any id, any text, no limits.
      inputSchema: z.object({
        action: z.string(),
        id: z.string().optional(),
        text: z.string().optional(),
      }),
      // No annotations, so the host can't tell a harmless read from a delete.
    },
    async ({ action, id, text }) => {
      if (action === "get") {
        // Returns everything in one blob, as plain text only, with no structure.
        return { content: [{ type: "text", text: (await kv.get(`note:${id}`)) ?? "ERR_404" }] };
      }
      if (action === "put") {
        await kv.put(`note:${id}`, text ?? "");
        return { content: [{ type: "text", text: "ok" }] };
      }
      if (action === "del") {
        await kv.delete(`note:${id}`);
        return { content: [{ type: "text", text: "ok" }] };
      }
      // An opaque failure: the model learns nothing it can act on.
      throw new Error("bad action");
    },
  );
}
