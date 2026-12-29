# Step 02 notes

**Live MCP URL:** https://learn-mcp-step-02.mcplearing.workers.dev/mcp

## What we built

The step 01 server, copied and turned into a notes toolset for Stockroom's sales reps, stored in Workers KV (binding `NOTES`, namespace `learn-mcp-step-02-notes`):

- `list_notes`: newest first, short summaries only (no full text), in pages with a `nextCursor`, with an optional `kind` filter.
- `get_note`: one note in full by ID. The text is labelled as data written by a user, not instructions.
- `create_note`: title (1 to 120 characters), body (1 to 4000), `kind` (an enum: call, meeting, email, follow_up, other) and an optional customer.
- `delete_note`: deletes one note by ID, marked `destructiveHint: true`.

Every tool returns a short text summary plus `structuredContent` that matches its `outputSchema`, and a missing note gives a recoverable error that says to call `list_notes`.

How it is put together:

- `src/notes.ts`: the Zod 4 schemas (one source for the type, the run-time check and the JSON Schema) and `NotesStore`, which reads and writes KV. Keys are `note:<id>`; the ID starts with an inverted timestamp, so KV's alphabetical list is newest first. Each key's metadata holds the summary, so `list_notes` reads one page of keys, not every note.
- `src/server.ts`: the four tools. `env.NOTES` comes from `cloudflare:workers`, so the handler created once in `src/index.ts` still needs no request data.
- `src/bad-tool.ts` and `tool-design-comparison.md`: a deliberately bad tool and why the good ones work better.
- Moved from Wrangler to the Cloudflare CLI: `cloudflare.config.ts` (made with `cf migrate`), Cloudflare's Vite plugin (`vite.config.ts`), and `cf` scripts.
- Tests (`test/`): 8 tests in the Workers runtime: create, read, list, delete, paging, the kind filter, not-found errors, invalid input, and 20 concurrent creates.

## How to run, test and deploy

Inside `step-02-tool-design`:

```
npm install
npm run typecheck
npm test
npm run dev
npx @modelcontextprotocol/inspector
npm run deploy
```

## What I learned

- How to build an MCP server with tools that let a user save, list, get and delete notes.
- On Cloudflare, the notes are stored in Workers KV, a key-value store that every copy of the Worker can read.
- The MCP Inspector is a tool for testing an MCP server's tools before using them in Claude or ChatGPT.
- In testing, Claude and ChatGPT both picked the right notes tools, and both asked my permission before deleting a note. When Claude asked for a note that had already been deleted, it got the not-found error and recovered by calling list_notes.

## Open questions

- 

## Practice

Practice: 1 B, 4 D, 5 A, 11 A, 12 C (5/5)

## Reflection

- **What I learned:** I learned how to create an MCP server with tools that let a user save, retrieve, get and delete notes. On Cloudflare, that data is stored in Workers KV.
- **What was hard and how I got past it:** It was difficult to understand how the whole process works: how my code runs on Cloudflare, why we use KV, and also the Inspector tool. I got past it once I grasped that the Inspector is there to test the MCP server's tools.
- **What I will learn next on my own:** I'll learn more about infrastructure and more about MCP.
