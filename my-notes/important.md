# My most important notes

CCDV-F Bootcamp Part I. Only the things I decided are worth remembering.

---

## 1. HTTP status codes (API codes)

The **first digit** tells you whose fault it is.

| Code | Meaning | Whose fault |
| --- | --- | --- |
| **2xx** (200 OK) | It worked | Nobody's |
| **400** Bad Request | My input was wrong | Caller (me) |
| **401** Unauthorized | Not signed in: token missing or wrong | Caller (me) |
| **403** Forbidden | Signed in, but not allowed to do this | Caller (me) |
| **404** Not Found | The thing I asked for doesn't exist | Caller (me) |
| **5xx** (500) | The server broke while handling a valid request | The server |

### What I practised

```
curl.exe -i https://api.github.com/repos/panaversity/learn-mcp
```

- First line: `HTTP/1.1 200 OK` means it worked.
- Header `Content-Type: application/json; charset=utf-8` means the body is JSON. The **header** tells you the type, not the body itself.
- In the JSON body: `"default_branch": "main"`.
- A repo that doesn't exist gives **404**, not 500.

### Related facts

- `Authorization: Bearer <token>` sends a token that proves who I am, like a ticket at a door. No token or a wrong one gets **401**.
- In code, `res.ok` is `true` only for status 200 to 299.
- `fetch(url)` uses **GET** by default (to read). To send data: `fetch(url, { method: "POST", body: ... })`.

> On Windows, type `curl.exe`, because in PowerShell `curl` runs a different command.

---

## 2. What is `.gitignore`?

`.gitignore` is a plain text file in the root of the repo. It lists files and folders that **git must never track**, so they never get committed or pushed to GitHub. We use it for secrets (`.dev.vars`), downloaded packages (`node_modules/`) and build output (`.wrangler/`).

The lines in this repo that protect secrets:

```gitignore
.dev.vars             # ignore my local secrets file
.dev.vars.*           # ignore any variant, like .dev.vars.production
!.dev.vars.example    # "!" = exception: DO track this one (placeholders only)
```

### The whole `.gitignore` file in this repo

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

### The three questions (check 6)

**Q1. Which lines keep `.dev.vars` out of git, and what does the `!` line do?**

> Lines 11 to 13: `.dev.vars` and `.dev.vars.*` ignore every secrets file. `!.dev.vars.example` means "don't ignore this one", so the example file with placeholder values is committed. It shows other people which secrets they need, without the real values.

**Q2. A Worker needs `NEON_URL`. Where does it read it on my computer, and where once deployed?**

> On my computer: from **`.dev.vars`** (not `.env`). Once deployed: from a Cloudflare secret I set with **`npx wrangler secret put NEON_URL`**. It asks me to paste the value and stores it encrypted. The value never goes in code or git.

**Q3. I pushed a real key to my public fork an hour ago. What do I do first?**

> **Rotate it first:** revoke the old key and make a new one. Then clean it out of GitHub. Deleting the commit alone isn't enough, because the fork is public and someone may already have copied the key.
