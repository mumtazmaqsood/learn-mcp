# Step 00: Readiness check, my notes
DONE

## Tool versions (Windows, Command Prompt)

| Tool | Version | OK? |
| --- | --- | --- |
| node | v26.14.0 (updated from v24.20.0, which was older than 24.22.1) | Yes |
| npm | 11.19.0 | Yes |
| git | 2.52.0.windows.1 | Yes |
| wrangler (via npx) | 4.171.1 | Yes |

My fork `mumtazmaqsood/learn-mcp` is cloned with GitHub Desktop at `G:\2026\Panaversity\BootCamp\learn-mcp` and added to my Claude project.

## The seven checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Pending: finishes when I commit, tag `step-00-done` and push in GitHub Desktop | |
| 2. The terminal | Yes | |
| 3. Reading TypeScript | Yes, on the second try | 14.4 Data models and schemas, 14.5 What a schema holds |
| 4. HTTP, JSON and APIs | Yes, on the second try (4 of 5; the JSON type comes from the `Content-Type` header) | 14.7 JSON and REST APIs (status codes, "Where does the key go?") |
| 5. SQL basics | Yes | |
| 6. Keeping secrets safe | Yes, with two corrections (below) | Field guide F6, "Secrets" (optional) |
| 7. Working with Claude in a Claude project | Pending | |

## What I learned

- **Environment variables:** `set NAME=value` only lasts in that one terminal window. A new window doesn't have it, so secrets go in a file (`.dev.vars`) or in Cloudflare (`wrangler secret put`).
- **Reading code:** follow a function line by line and stop at the first `return` it reaches. A function only ever returns what one of its `return` lines says.
- **Zod schemas:** `safeParse` checks the input that comes *into* a tool (in MCP, usually sent by the AI model) before anything else runs. `as SomeType` checks nothing at runtime.
- **MCP in one line:** the MCP server sits between the agent and my APIs or database, gives the agent safe, well-described tools, and checks everything the agent sends.
- **Status codes:** 2xx worked; 4xx means my request was wrong (401 not signed in, 404 not found); 5xx means the server broke.
- **`Authorization: Bearer <token>`** proves who is calling; a missing or wrong token gets 401.
- **SQL:** `WHERE` filters rows *before* `GROUP BY`; `orders.customer_id` is a foreign key to `customers.id`.
- **Secrets:** a Worker reads local secrets from `.dev.vars` (not `.env`) and deployed ones set with `npx wrangler secret put NAME`. `.gitignore` ignores every `.dev.vars` file except `.dev.vars.example` (the `!` line). If I leak a key, I revoke and replace it first, then clean up GitHub.

## Open questions

- 

## Reflection (in my own words)

- What I learned: learned how to read typescript, API basics, .gitignore rules (how to keep screts), also how to read data from table by using SQL
- What was hard, and how I got past it: typescript is difficult 
- What I will learn next on my own: i ll learn typescript 
