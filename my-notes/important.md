# My most important notes

CCDV-F Bootcamp Part I. Only the things I decided are worth remembering.

---

## Step 00: Readiness check

### HTTP status codes (API codes)

The **first digit** tells you whose fault it is.

| Code | Meaning | Whose fault |
| --- | --- | --- |
| **2xx** (200 OK) | It worked | Nobody's |
| **400** Bad Request | My input was wrong | Caller (me) |
| **401** Unauthorized | Not signed in: token missing or wrong | Caller (me) |
| **403** Forbidden | Signed in, but not allowed to do this | Caller (me) |
| **404** Not Found | The thing I asked for doesn't exist | Caller (me) |
| **5xx** (500) | The server broke while handling a valid request | The server |

#### What I practised

```
curl.exe -i https://api.github.com/repos/panaversity/learn-mcp
```

- First line: `HTTP/1.1 200 OK` means it worked.
- Header `Content-Type: application/json; charset=utf-8` means the body is JSON. The **header** tells you the type, not the body itself.
- In the JSON body: `"default_branch": "main"`.
- A repo that doesn't exist gives **404**, not 500.

#### Related facts

- `Authorization: Bearer <token>` sends a token that proves who I am, like a ticket at a door. No token or a wrong one gets **401**.
- In code, `res.ok` is `true` only for status 200 to 299.
- `fetch(url)` uses **GET** by default (to read). To send data: `fetch(url, { method: "POST", body: ... })`.

> On Windows, type `curl.exe`, because in PowerShell `curl` runs a different command.

---

### What is `.gitignore`?

`.gitignore` is a plain text file in the root of the repo. It lists files and folders that **git must never track**, so they never get committed or pushed to GitHub. We use it for secrets (`.dev.vars`), downloaded packages (`node_modules/`) and build output (`.wrangler/`).

The lines in this repo that protect secrets:

```gitignore
.dev.vars             # ignore my local secrets file
.dev.vars.*           # ignore any variant, like .dev.vars.production
!.dev.vars.example    # "!" = exception: DO track this one (placeholders only)
```

#### The whole `.gitignore` file in this repo

```gitignore
# Dependencies and build output
node_modules/
dist/
coverage/
*.log

# Cloudflare Wrangler local state
.wrangler/

# Secrets: never commit these (your fork is public)
.dev.vars
.dev.vars.*
!.dev.vars.example
.env
.env.*
!.env.example

# OS and editor clutter
.DS_Store
```

How to read it:

- Lines starting with `#` are comments.
- A name ending in `/` is a folder.
- `*` means "anything", so `*.log` is every log file.
- `!` makes an exception to a rule above it.
- Lines 14 to 16 do for `.env` files what lines 11 to 13 do for `.dev.vars`.

#### The three questions (check 6)

**Q1. Which lines keep `.dev.vars` out of git, and what does the `!` line do?**

> Lines 11 to 13: `.dev.vars` and `.dev.vars.*` ignore every secrets file. `!.dev.vars.example` means "don't ignore this one", so the example file with placeholder values is committed. It shows other people which secrets they need, without the real values.

**Q2. A Worker needs `NEON_URL`. Where does it read it on my computer, and where once deployed?**

> On my computer: from **`.dev.vars`** (not `.env`). Once deployed: from a Cloudflare secret I set with **`npx wrangler secret put NEON_URL`**. It asks me to paste the value and stores it encrypted. The value never goes in code or git.

**Q3. I pushed a real key to my public fork an hour ago. What do I do first?**

> **Rotate it first:** revoke the old key and make a new one. Then clean it out of GitHub. Deleting the commit alone isn't enough, because the fork is public and someone may already have copied the key.

---

## Step 01: Hello World MCP server

### Why MCP? (made for AI agents)

**Q:** What is MCP, if developers already write APIs?

**A:** MCP (Model Context Protocol) doesn't replace APIs; it's a standard adapter made for AI agents.
- **Traditional API:** written for a *programmer*, who reads the docs and hard-codes each call. Every API has its own URLs, auth and JSON shapes, so every AI app would need custom code for every service (N apps × M services).
- **MCP:** wrap your system once in an MCP server. It lists its abilities as **tools** (name + description + input schema) in one common format. Any MCP-aware AI app (Claude, ChatGPT…) can connect, ask "what tools do you have?", read the descriptions, and let the model decide by itself when to call a tool. N + M instead of N × M, like USB-C for AI.
- **What we can't get from a plain API:** self-describing tools the model can discover and choose at runtime, one standard every AI app understands, and one door (`/mcp`) instead of many endpoints.
- MCP is an *extra* door for AI: existing APIs and websites keep working, and behind the scenes tools often still call regular APIs or databases.

### Who does what: my code vs Cloudflare

**Q:** As a developer, my code handles the logic: how to take the user's request, what data it needs, what to store in the database. Cloudflare hosts it, sends users to the nearest server, scales up and down, and handles security. Right?

**A:** Yes.
- **My code (the logic):** what the request means, what data it needs, what to read or save in the database, what to send back.
- **Cloudflare (the infrastructure):** routes each request to the nearest location automatically (not a redirect, the user never notices), scales up and down with traffic, handles HTTPS and security.

### In MCP, I decide what the agent can do

**Q:** In MCP, I write the logic for how to handle an AI agent, and it's my decision what to expose and what not?

**A:** Yes. I decide which tools exist, what input each one accepts, and what it returns. The agent can only do what my tools allow, nothing more. Later steps add sign-in, so I can also decide *who* may use which tool.

### Stateless and Streamable HTTP

**Stateless:** the server remembers nothing between requests. Each request carries everything it needs, gets answered, and is forgotten. The agent keeps the conversation memory, and lasting data goes in a database. Because of this, any machine can answer any request, so Cloudflare scales it easily. (Older versions of MCP gave the client an `Mcp-Session-Id` to send with every request. The 2026-07-28 spec removed sessions completely.)

**Streamable HTTP:** the standard way an MCP agent and server talk over the internet. It uses ordinary HTTP POST to one door, `/mcp`. The server answers with plain JSON, or with a short stream (Server-Sent Events) of several messages over time, such as progress updates and then the final result. "Stream" means updates as they happen, not splitting big data into pieces. It replaced the older HTTP + SSE transport, which needed two doors and a connection kept open the whole time.

### Step 01 commands, in order

Run inside the `step-01-hello-world` folder:

1. `npm install`: downloads the libraries listed in `package.json` (the MCP SDK, Wrangler, Vitest) into `node_modules`.
2. `npm run typecheck`: checks the TypeScript for type errors without running anything.
3. `npm test`: runs the automated tests (Vitest), including the 20-calls-at-once stateless test.
4. `npm run dev`: runs `wrangler dev`, which starts the server locally at `http://localhost:8787/mcp`.
5. `npx @modelcontextprotocol/inspector`: opens the MCP Inspector in the browser to connect to `/mcp` and try the tools by hand.
6. `npx wrangler login`: opens the browser so Wrangler gets permission to use my Cloudflare account.
7. `npm run deploy`: runs `wrangler deploy`, which uploads the code to Cloudflare and makes it live at `https://learn-mcp-step-01.mcplearing.workers.dev/mcp`.

---

## Step 02: Tool design, the Inspector and Cloudflare

*Summary of 28 December 2026. I came back after a break, refreshed Steps 01 and 02, and tested my live server by hand.*

### The big picture

An MCP server lets an AI app use my code. The functions it can use are called **tools**.

When I tell Claude "Save a note that Ali wants a price list on Friday":

1. Claude has already asked my server which tools it has.
2. It picks `create_note` and fills in the title, body and kind.
3. My code runs on Cloudflare and saves the note.
4. The result goes back to Claude, which answers me.

**Claude → Cloudflare Workers (my code) → KV (my notes) → back to Claude**

Claude never sees my code. It sees only each tool's name, description and input rules, and then the result. It's like a restaurant: I see the menu and get my food, but never the recipe.

### My two MCP servers

| | Step 01 | Step 02 |
| --- | --- | --- |
| **Purpose** | First hello-world server | A notebook for sales reps |
| **Tools** | `greet`, `get_time` | `create_note`, `list_notes`, `get_note`, `delete_note` |
| **Saves data?** | No | Yes, in Cloudflare KV |

### What makes a good tool

- **Name and description:** the AI compares the meaning of my words with these and picks the best fit. `create_note` is clear; `do_data` is not.
- **Input schema:** the rules for what the AI may send. `kind` must be call, meeting, email, follow_up or other, so `lunch` is refused before my code runs.
- **Annotations:** safety hints. `delete_note` has `destructiveHint: true`, so the app can ask me before deleting.
- **One job per tool:** `get_note` is marked read-only and `delete_note` destructive. One combined tool couldn't have separate labels.
- **Structured output:** a short sentence to read, plus the same result as JSON for programs.
- **Helpful errors:** "No note has the ID... Call list_notes" tells the AI what to try next.

### The MCP Inspector

A testing page for developers. **There is no AI in it, so I play the AI's part:** I choose the tool, fill in the form and click **Execute Tool**. I test here first, then add the same server to Claude or ChatGPT.

1. Run `npx @modelcontextprotocol/inspector` in a terminal.
2. Click **Add Servers**, choose **Streamable HTTP** and enter the server's URL.
3. Turn on its switch and wait for **Connected**. The **Tools** tab appears only after that.
4. Open **Tools**, pick one, fill in the form and click **Execute Tool**.

What I saw:

- **List** shows short summaries, and **Read** shows the full text.
- **Result** is the readable text, and **Structured Output** is the same information as JSON.
- Yellow triangles ("schema portability") are warnings, not errors: some AI apps may not support every rule in my input schema.

### Local copy and live copy

| | Local copy | Live copy |
| --- | --- | --- |
| **Address** | `http://localhost:5173/mcp` | `https://learn-mcp-step-02.mcplearing.workers.dev/mcp` |
| **Runs on** | My PC, only during `npm run dev` | Cloudflare, always |
| **Who can reach it** | Only me | Claude, ChatGPT, anyone with the URL |

- My PC can be off, and the live server still works.
- If I change the code on my PC, the live copy stays the same until I deploy again.
- **"Method not allowed" in the browser is normal.** A browser sends a **GET** ("show me a page"), but my server expects a **POST** with an MCP message.

### PC, GitHub and Cloudflare: who does what

| Place | Its job | How my code gets there |
| --- | --- | --- |
| **My PC** | Write and test the code | It's written here |
| **GitHub** | Store the code and its history | Commit and push in GitHub Desktop |
| **Cloudflare** | Run the live server | `npm run deploy` |

For this server, GitHub and Cloudflare are **not linked**: pushing doesn't change the live server, and deploying doesn't update GitHub.

A project can also be linked. Then a push or merge to the main branch makes Cloudflare build and deploy it automatically. This is called **CI/CD**.

### What Cloudflare offers

| Service | What it does | Do I use it here? |
| --- | --- | --- |
| **Workers** | Runs my code | Yes |
| **Workers KV** | Simple storage: save and fetch by key | Yes, for the notes |
| **D1** | SQL database with tables | Not yet |
| **R2** | Storage for files, such as images and PDFs | No |
| **Security, speed, scaling** | HTTPS, protection from traffic attacks, handles more users | Yes, automatic |

- **Code and data are separate.** A Worker remembers nothing between requests (stateless), so the notes live in KV. They stay after a new deploy, until someone deletes them.
- **Cloudflare doesn't decide who may use my tools.** That's my code's job. This server has **no sign-in yet**, so anyone with the URL can read or delete the notes. I use only made-up customer details.
- MCP doesn't depend on Cloudflare. The same kind of server could run on Azure, AWS or a company's own servers.

### Which database?

Hosting and database are separate choices: code can run on Cloudflare while the data lives somewhere else.

- **KV:** simple items I look up by key, like these notes.
- **D1:** related data in tables with SQL, inside Cloudflare.
- **Supabase:** Postgres tables with SQL, plus user sign-in and file storage, outside Cloudflare.

> Cloudflare does **not** only support KV. It has D1 for relational data too.

### Where to look in the Cloudflare dashboard

At https://dash.cloudflare.com (menu names may differ a little):

- **My notes:** Storage & databases → Workers KV → `learn-mcp-step-02-notes` → **KV Pairs**.
- **My code:** Workers & Pages → `learn-mcp-step-02`. The `NOTES` binding connects the code to KV.

Look, but don't change anything there. An edit makes the live code different from my PC, and deleting a KV row deletes that note for good.

### Where I stopped

- [x] Connect the Inspector to the Step 02 server
- [x] Save, list and read a note in the Inspector
- [ ] Add the live URL in Claude (Settings → Connectors), ask "What notes do I have?" and save `claude.png`
- [ ] Do the same in ChatGPT and save `chatgpt.png`
- [ ] Fill in `NOTES.md`: what I learned and the reflection lines
- [ ] Go through the submission checklist and quiz, then commit and tag `step-02-done`
