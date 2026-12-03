import { describe, expect, it } from "vitest";
import type { CoachNote } from "./coaching";
import {
  CALL_KINDS,
  chooseScript,
  cleanDescription,
  cleanScriptPick,
  cleanScripts,
  cleanUses,
  describeScript,
  kindOfCall,
  scriptForCall,
  scriptLines,
  settleUses,
  startScript,
  usesWords,
  type LiveScript,
  type SavedScript,
} from "./call-scripts";

const note = (id: string, text: string): CoachNote => ({
  id: `cn_${id}00000`,
  text,
  at: "2026-12-01T00:00:00.000Z",
  by: "sam@x.example",
  from: "chat",
});
const live: LiveScript = {
  name: "Solar sales",
  notes: [note("n1", "Ask about their bill.")],
  setup: { saidAs: "Gah-ree", audience: "enquired", reason: "" },
};
const o = { fileId: "sc_aaaaaaaa", at: "2026-12-01T01:00:00.000Z" };

/** A second role made, as the route makes it. */
function withWeb(uses: unknown = ["lead", "inbound"]) {
  const made = startScript(live, [], { name: "Website enquiries", copy: false, description: "Tells solar businesses about us", uses, ...o });
  if (!made.ok) throw new Error(made.message);
  return made;
}

describe("a voice agent's roles", () => {
  it("uses an agent's one script for every kind of call, as before", () => {
    const book = settleUses(live, []);
    expect(book.live.uses).toEqual([...CALL_KINDS]);
    for (const kind of CALL_KINDS) expect(scriptForCall(live, [], { kind }).name).toBe("Solar sales");
    expect(scriptLines(live, [])[0]).toMatchObject({ uses: [...CALL_KINDS], description: "" });
  });

  it("keeps several roles live at once, each kind of call going to one", () => {
    const { live: web, saved } = withWeb();
    expect(web).toMatchObject({ name: "Website enquiries", description: "Tells solar businesses about us", uses: ["lead", "inbound"] });
    // The role that was open keeps what the new one didn't take.
    expect(settleUses(web, saved).saved[0]).toMatchObject({ name: "Solar sales", uses: ["asked", "handed"] });
    expect(scriptForCall(web, saved, { kind: "lead" }).name).toBe("Website enquiries");
    expect(scriptForCall(web, saved, { kind: "inbound" }).notes).toEqual([]);
    const handed = scriptForCall(web, saved, { kind: "handed" });
    expect(handed.name).toBe("Solar sales");
    expect(handed.notes.map((n) => n.text)).toEqual(["Ask about their bill."]);
    // How the agent's name is said is the agent's, whichever role the call takes.
    expect(handed.setup.saidAs).toBe("Gah-ree");
  });

  it("gives a call the same role whichever one is open beside the chat", () => {
    const { live: web, saved } = withWeb();
    const back = chooseScript(web, saved, saved[0].id, { fileId: "sc_bbbbbbbb", at: o.at });
    if (!back.ok) throw new Error(back.message);
    expect(back.live.name).toBe("Solar sales");
    expect(scriptForCall(back.live, back.saved, { kind: "lead" }).name).toBe("Website enquiries");
    expect(scriptForCall(back.live, back.saved, { kind: "asked" }).name).toBe("Solar sales");
    // With nothing picked (a test call), it is the one open.
    expect(scriptForCall(back.live, back.saved).name).toBe("Solar sales");
  });

  it("lets a person pick the role for a call they hand over", () => {
    const cold = startScript(live, [], { name: "Cold calls", copy: false, audience: "cold", ...o });
    if (!cold.ok) throw new Error(cold.message);
    // Made with no kinds of call: only used when picked.
    const book = chooseScript(cold.live, cold.saved, cold.saved[0].id, { fileId: "sc_cccccccc", at: o.at });
    if (!book.ok) throw new Error(book.message);
    const coldId = book.saved[0].id;
    expect(usesWords(scriptLines(book.live, book.saved)[1].uses)).toBe("Only when you pick it");
    expect(scriptForCall(book.live, book.saved, { kind: "handed" }).setup.audience).toBe("enquired");
    const picked = scriptForCall(book.live, book.saved, { kind: "handed", id: coldId });
    expect(picked).toMatchObject({ name: "Cold calls", setup: { audience: "cold" } });
    expect(scriptForCall(book.live, book.saved, { kind: "lead", id: "open" }).name).toBe("Solar sales");
    // A role that has since gone falls back to the kind's own.
    expect(scriptForCall(book.live, book.saved, { kind: "handed", id: "sc_dddddddd" }).name).toBe("Solar sales");
  });

  it("moves a kind of call by giving it to another role, never leaving one with no role", () => {
    const { live: web, saved } = withWeb(["lead"]);
    const moved = describeScript(web, saved, saved[0].id, { uses: ["lead"], description: "  Homeowners   who enquired " });
    if (!moved.ok) throw new Error(moved.message);
    expect(moved.saved[0]).toMatchObject({ description: "Homeowners who enquired" });
    expect(moved.saved[0].uses).toContain("lead");
    expect(moved.live.uses ?? []).not.toContain("lead");
    const all = [...(moved.live.uses ?? []), ...moved.saved.flatMap((s) => s.uses ?? [])].sort();
    expect(all).toEqual([...CALL_KINDS].sort());
    // A description alone leaves the kinds where they were.
    const said = describeScript(moved.live, moved.saved, null, { description: "For solar businesses" });
    if (!said.ok) throw new Error(said.message);
    expect(said.live.description).toBe("For solar businesses");
    expect(said.saved[0].uses).toEqual(moved.saved[0].uses);
    expect(describeScript(web, saved, "sc_ffffffff", { uses: ["lead"] }).ok).toBe(false);
  });

  it("settles a kind two roles claim on the first, and reads back only what it knows", () => {
    const two: SavedScript[] = cleanScripts([
      { id: "sc_11111111", name: "A", notes: [], uses: ["lead", "nonsense", "lead"], description: "<b>One</b>\nline" },
      { id: "sc_22222222", name: "B", notes: [], uses: ["lead", "asked"] },
    ]);
    expect(two[0]).toMatchObject({ uses: ["lead"], description: "b One /b line" });
    const book = settleUses({ ...live, uses: ["handed"] }, two);
    expect(book.saved.map((s) => s.uses)).toEqual([["lead"], ["asked"]]);
    expect(book.live.uses).toEqual(["inbound", "handed"]);
    expect(cleanUses("lead")).toEqual([]);
    expect(cleanDescription(7)).toBe("");
  });

  it("reads which kind of call it is, and a role picked from a browser", () => {
    expect(kindOfCall({})).toBe("lead");
    expect(kindOfCall({ handed: true })).toBe("handed");
    expect(kindOfCall({ asked: true, handed: true })).toBe("asked");
    expect(kindOfCall({ inbound: true, asked: true })).toBe("inbound");
    expect(cleanScriptPick("open")).toBe("open");
    expect(cleanScriptPick("sc_0123abcd")).toBe("sc_0123abcd");
    expect(cleanScriptPick("drop table")).toBeNull();
    expect(usesWords([...CALL_KINDS])).toBe("Every call");
    expect(usesWords(["lead", "inbound"])).toBe("New leads · Calls coming in");
  });
});
