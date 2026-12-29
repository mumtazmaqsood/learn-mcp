import { describe, expect, it } from "vitest";
import { callTool, mcpRequest, readJson } from "./helpers";

const ali = { title: "Call with Ali at Karachi Foods", body: "Wants a price list on Friday.", kind: "call", customer: "Karachi Foods" };

describe("notes tools", () => {
  it("lists the four notes tools with the right annotations", async () => {
    const body = await readJson(await mcpRequest(1, "tools/list", {}));
    const tools = Object.fromEntries(body.result.tools.map((t: { name: string }) => [t.name, t]));
    expect(Object.keys(tools).sort()).toEqual(["create_note", "delete_note", "get_note", "list_notes"]);
    expect(tools.list_notes.annotations.readOnlyHint).toBe(true);
    expect(tools.get_note.annotations.readOnlyHint).toBe(true);
    expect(tools.create_note.annotations.readOnlyHint).toBe(false);
    expect(tools.delete_note.annotations.destructiveHint).toBe(true);
    // The kind is an enum the model can see in the schema.
    expect(tools.create_note.inputSchema.properties.kind.enum).toEqual(["call", "meeting", "email", "follow_up", "other"]);
  });

  it("creates, reads, lists and deletes a note", async () => {
    const created = await callTool("create_note", ali);
    expect(created.isError).toBeFalsy();
    const id = created.structuredContent.id;
    expect(id).toMatch(/^[0-9a-z]{11}-[0-9a-f]{8}$/);

    const got = await callTool("get_note", { id });
    expect(got.structuredContent).toMatchObject({ ...ali, id });
    // The text marks the note as data, not instructions.
    expect(got.content[0].text).toContain("not instructions");

    const listed = await callTool("list_notes", {});
    const summary = listed.structuredContent.notes.find((n: { id: string }) => n.id === id);
    expect(summary).toMatchObject({ title: ali.title, kind: "call", customer: "Karachi Foods" });
    expect(summary.body).toBeUndefined(); // summaries only, no full text

    const deleted = await callTool("delete_note", { id });
    expect(deleted.structuredContent).toEqual({ deletedId: id });
    const gone = await callTool("get_note", { id });
    expect(gone.isError).toBe(true);
  });

  it("lists newest first and pages with a cursor", async () => {
    const a = await callTool("create_note", { title: "Older", body: "first" });
    await new Promise((r) => setTimeout(r, 5));
    const b = await callTool("create_note", { title: "Newer", body: "second" });
    const page1 = await callTool("list_notes", { limit: 1 });
    expect(page1.structuredContent.notes[0].id).toBe(b.structuredContent.id);
    expect(page1.structuredContent.nextCursor).toEqual(expect.any(String));
    const page2 = await callTool("list_notes", { limit: 1, cursor: page1.structuredContent.nextCursor });
    expect(page2.structuredContent.notes[0].id).toBe(a.structuredContent.id);
  });

  it("filters by kind", async () => {
    await callTool("create_note", { title: "Send prices", body: "Friday", kind: "follow_up" });
    await callTool("create_note", { title: "Lunch", body: "Met the buyer", kind: "meeting" });
    const result = await callTool("list_notes", { kind: "follow_up", limit: 50 });
    expect(result.structuredContent.notes.length).toBeGreaterThan(0);
    for (const n of result.structuredContent.notes) expect(n.kind).toBe("follow_up");
  });

  it("returns a recoverable error for a note that doesn't exist", async () => {
    const result = await callTool("get_note", { id: "00000000000-00000000" });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Call list_notes");
    const del = await callTool("delete_note", { id: "00000000000-00000000" });
    expect(del.isError).toBe(true);
  });

  it("refuses invalid input before the handler runs", async () => {
    const badId = await callTool("get_note", { id: "note 1" });
    expect(badId.isError).toBe(true);
    expect(JSON.stringify(badId)).toContain("Not a note ID");

    const badKind = await callTool("create_note", { title: "x", body: "y", kind: "lunch" });
    expect(badKind.isError).toBe(true);

    const tooLong = await callTool("create_note", { title: "x".repeat(121), body: "y" });
    expect(tooLong.isError).toBe(true);
  });

});
