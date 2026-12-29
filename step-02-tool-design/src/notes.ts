import { z } from "zod";

// Everything about a note lives here: one Zod 4 schema per shape gives us the
// TypeScript type, the run-time check and the JSON Schema the model sees.

/** The kinds of note a sales rep writes. An enum, so the model can only pick one of these. */
export const NOTE_KINDS = ["call", "meeting", "email", "follow_up", "other"] as const;
export const NoteKind = z.enum(NOTE_KINDS);

/**
 * A note ID: 11 characters that sort newest first, a dash, then 8 random hex
 * characters, for example "2gosa4x1b9q-3f9a1c2e". The pattern lets a made-up
 * ID fail early with a clear message instead of a slow KV lookup.
 */
export const NoteId = z
  .string()
  .regex(/^[0-9a-z]{11}-[0-9a-f]{8}$/, "Not a note ID. Note IDs look like \"2gosa4x1b9q-3f9a1c2e\".")
  .describe("The note's ID, exactly as list_notes or create_note returned it.");

/** The short form list_notes returns: enough to choose a note, without its body. */
export const NoteSummary = z.object({
  id: z.string(),
  title: z.string(),
  kind: NoteKind,
  customer: z.string().nullable(),
  createdAt: z.string().describe("When the note was created, as an ISO 8601 time in UTC."),
});
export type NoteSummary = z.infer<typeof NoteSummary>;

/** A whole note, as get_note and create_note return it. */
export const Note = NoteSummary.extend({ body: z.string() });
export type Note = z.infer<typeof Note>;

/** What create_note accepts. Tight limits keep one note from filling the model's context. */
export const NewNote = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .describe("A short title, for example \"Call with Ali at Karachi Foods\"."),
  body: z
    .string()
    .trim()
    .min(1)
    .max(4000)
    .describe("The note itself, in the rep's words: what happened and what to do next."),
  kind: NoteKind.default("other").describe(
    "What the note records: a call, meeting, email, follow_up (something to do later) or other.",
  ),
  customer: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional()
    .describe("The customer account the note is about, for example \"Karachi Foods\". Leave it out if none."),
});
export type NewNote = z.infer<typeof NewNote>;

// KV keys are "note:<id>". Because the ID starts with an inverted timestamp,
// KV's alphabetical listing returns the newest notes first.
const PREFIX = "note:";
const key = (id: string) => `${PREFIX}${id}`;

function newId(now: number): string {
  const inverted = (Number.MAX_SAFE_INTEGER - now).toString(36).padStart(11, "0");
  const random = crypto.randomUUID().replaceAll("-", "").slice(0, 8);
  return `${inverted}-${random}`;
}

/**
 * Notes in Workers KV. The summary is also kept as the key's metadata, so
 * list_notes reads one page of keys instead of every note.
 * Nothing is kept in this module's memory: every copy of the Worker reads KV.
 */
export class NotesStore {
  constructor(private readonly kv: KVNamespace) {}

  async create(input: NewNote): Promise<Note> {
    const now = Date.now();
    const note: Note = {
      id: newId(now),
      title: input.title,
      body: input.body,
      kind: input.kind,
      customer: input.customer ?? null,
      createdAt: new Date(now).toISOString(),
    };
    const { body: _body, ...summary } = note;
    await this.kv.put(key(note.id), JSON.stringify(note), { metadata: summary });
    return note;
  }

  async get(id: string): Promise<Note | null> {
    const raw = await this.kv.get(key(id));
    return raw === null ? null : Note.parse(JSON.parse(raw));
  }

  /** One page of summaries, newest first. `cursor` comes from the previous page. */
  async list(limit: number, cursor?: string): Promise<{ notes: NoteSummary[]; nextCursor: string | null }> {
    const page = await this.kv.list<NoteSummary>({ prefix: PREFIX, limit, cursor });
    const notes = page.keys.flatMap((k) => (k.metadata ? [NoteSummary.parse(k.metadata)] : []));
    return { notes, nextCursor: page.list_complete ? null : page.cursor };
  }

  /** Deletes a note. Returns false when there was no such note. */
  async delete(id: string): Promise<boolean> {
    const existing = await this.kv.get(key(id));
    if (existing === null) return false;
    await this.kv.delete(key(id));
    return true;
  }
}
