import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// The factory. createMcpHandler calls it once for EVERY request, so each
// request gets its own fresh McpServer and nothing is shared between users.
export function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

  server.registerTool(
    "greet",
    {
      title: "Greet someone",
      // Descriptions are written for the model: say what the tool does and when to use it.
      description:
        "Say hello to a person by name. Use this when the user asks you to greet, welcome or say hi to someone.",
      inputSchema: z.object({
        name: z
          .string()
          .trim()
          .min(1)
          .max(100)
          .describe("The name of the person to greet, for example \"Mumtaz\"."),
      }),
      outputSchema: z.object({ greeting: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom's first MCP server.`;
      return {
        content: [{ type: "text", text: greeting }],
        structuredContent: { greeting },
      };
    },
  );

  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Get the current date and time, optionally in a given IANA time zone. Use this when the user asks what time or date it is, anywhere in the world.",
      inputSchema: z.object({
        timezone: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe(
            "An IANA time zone name such as \"Asia/Karachi\" or \"Europe/Copenhagen\". Leave it out for UTC.",
          ),
      }),
      outputSchema: z.object({
        timezone: z.string(),
        time: z.string(),
        iso: z.string(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      const zone = timezone ?? "UTC";
      const now = new Date();
      let time: string;
      try {
        time = new Intl.DateTimeFormat("en-GB", {
          timeZone: zone,
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);
      } catch {
        // A clear, recoverable error the model can act on, instead of a crash.
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Unknown time zone "${zone}". Use an IANA name such as "Asia/Karachi", or leave the time zone out for UTC.`,
            },
          ],
        };
      }
      return {
        content: [{ type: "text", text: `It is ${time} (${zone}).` }],
        structuredContent: { timezone: zone, time, iso: now.toISOString() },
      };
    },
  );

  return server;
}
