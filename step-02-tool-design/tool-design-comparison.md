# Bad tool vs good tools

`src/bad-tool.ts` holds one deliberately bad tool, `do_data`. It is not registered on the server. This page compares it with the four notes tools in `src/server.ts`.

| What the model sees | Bad: `do_data` | Good: `list_notes`, `get_note`, `create_note`, `delete_note` |
| --- | --- | --- |
| **Name** | `do_data`: no user ever says "data", so a client that searches tool names for the user's words ("save a note") won't find it | Verbs and nouns users say: list, get, create, delete, note |
| **Description** | None. The model has to guess what the tool does and when to use it | Says what each tool does, when to use it, and which tool to call first ("If you don't have the ID, call list_notes first") |
| **Input schema** | `action` is any string, so "delete", "remove" and "del" all look valid; `id` and `text` have no limits | One job per tool; `kind` is an enum; IDs must match a pattern; titles and bodies have length limits, so a bad call fails before the handler runs |
| **Granularity** | Reading and deleting share one tool, one schema and one set of hints | A read and a delete are separate tools, so each gets its own schema and hints |
| **Annotations** | None, so the host can't tell a harmless read from a delete | `readOnlyHint: true` on the two read tools, `destructiveHint: true` on `delete_note`, so Claude and ChatGPT can ask before deleting |
| **Output** | Plain text only (`"ok"` or the raw stored value) | A short sentence for people plus `structuredContent` that matches an `outputSchema`, for code and later widgets |
| **Errors** | `"ERR_404"` looks like a normal answer, and an unknown action throws an opaque error | `isError: true` with a message that says what happened and what to do next |
| **Untrusted text** | Returns the note as if it were the server's own words | Labels note text as data written by a user, not instructions |
| **Size** | Would return everything in one blob | `list_notes` pages through short summaries; `get_note` fetches one note's full text |

**Why the good version gets called correctly more often.** The model never reads your code, only the name, description and schema. With `do_data` it must guess both the tool and the meaning of `action`, so it either never picks the tool or calls it with a value the handler doesn't know. The good tools answer those questions in the words the model reads, and their schemas turn a wrong guess into a clear, early error it can fix on the next try.
