# Step 01 notes

**Live MCP URL:** https://learn-mcp-step-01.mcplearing.workers.dev/mcp

## What we built

A minimal remote MCP server on Cloudflare Workers, named `learn-mcp-step-01`, with two read-only tools:

- `greet` takes a required `name` (1 to 100 characters) and returns a greeting, as text and as structured content.
- `get_time` takes an optional IANA `timezone` (for example `Asia/Karachi`) and returns the current time. An unknown zone gives a clear error instead of a crash.

How it is put together:

- `src/index.ts` creates the `createMcpHandler` (from `agents/mcp/server`) **once**, and sends `/mcp` to it. Every other path gets a 404.
- `src/server.ts` is the factory. The handler calls it on **every** request, and it builds a fresh `McpServer` (MCP SDK v2, `@modelcontextprotocol/server`) with the two tools. Nothing about a request is kept in module scope.
- `test/stateless.test.ts` runs in the Workers runtime and sends 20 `greet` calls at the same time, checking that each reply has its own name.

Tested in the MCP Inspector (locally), Claude (`claude.png`) and ChatGPT (`chatgpt.png`).

## How to run, test and deploy

Run these inside `step-01-hello-world`:

```
npm install
npm run typecheck
npm test
npm run dev
npx @modelcontextprotocol/inspector
npx wrangler login
npm run deploy
```

`npm run dev` serves `http://localhost:8787/mcp`. In the Inspector, choose Streamable HTTP and enter that URL, or the live URL above.

## What I learned

- Under the 2026-07-28 spec there is no handshake and no session. Every request carries its protocol version, client capabilities and client info in `_meta` (the server rejected a test request without `clientCapabilities`).
- The handler is created once, while the server and its tools are created fresh for each request, so concurrent users never share state.
- A workers.dev subdomain belongs to the whole account (mine is `mcplearing`). It can only use lowercase letters, numbers and hyphens.
- The model chooses tools by their descriptions. In ChatGPT it used my `greet` tool, but answered the weather question with its own web search, because my server has no weather tool.

## Open questions

- 

## Practice

Practice: 1 ("server running publicly", no letter), 2 D, 3 A, 4 not sure, 5 A, 6 not sure, 7 B, 8 D, 9 B, 10 C. Score 7 of 10. To review: 1 (B), 4 (C), 6 (C), in 17.4 and Field guide F6.

## Reflection

- **What I learned:** I learned what MCP is and how it differs from traditional APIs. MCP is built for agents: you wrap a system with an MCP server, and inside it are tools the agent can call. With traditional APIs we call fixed endpoints, but with MCP the agent decides which tool to use, if it is exposed. I also learned about stateless servers, how to run the server, and how to test it with the Inspector before deploying.
- **What was hard and how I got past it:** I didn't understand why we need a server in our code when Cloudflare is handling it. I got past it by asking: my code is the business logic (how a request is handled, what we get, post or edit, and how we expose our system to the outside world), while Cloudflare runs those resources and handles security, scaling and access.
- **What I will learn next on my own:** Dig deeper into MCP, and learn how MCP servers can connect with each other.
