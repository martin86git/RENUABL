import { describe, expect, it } from "vitest";
import { askHeadline, bookAskFor, cleanAsk, replyAskFor } from "./deal-team";
import { caption, needsYou, nextMove, type FeedDeal } from "./deal-feed";

const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

describe("Sol's reply and booking requests", () => {
  it("asks for a reply only while the customer's lines are the latest, quoting the ones not answered", () => {
    const chat = [
      { fromCustomer: true, text: "Hi there", at: ago(5) },
      { fromCustomer: false, text: "Hello Cathal", at: ago(4) },
      { fromCustomer: true, text: "Can it run  off-grid?", at: ago(2) },
      { fromCustomer: true, text: "And does it come in black?", at: ago(1) },
    ];
    const r = replyAskFor("Cathal", chat)!;
    expect(r.text).toBe("Cathal wrote in and is waiting on a reply.");
    expect(r.ask.why.map((q) => q.text)).toEqual(["Can it run off-grid?", "And does it come in black?"]);
    expect(askHeadline(r).headline).toBe("Reply needed");
    expect(replyAskFor("Cathal", [...chat, { fromCustomer: false, text: "Yes to both", at: ago(0.5) }])).toBeNull();
    expect(replyAskFor("Cathal", [])).toBeNull();
  });

  it("asks for an install day with the facts it rests on", () => {
    const r = bookAskFor("Jo", { wonAt: ago(3), preApproval: "Approved", solarVic: "Not applying" });
    expect(r.ask.type).toBe("book");
    expect(askHeadline(r)).toEqual({ headline: "Book installation", detail: "Jo's deal is signed and the approvals are through." });
    expect(r.ask.why[1].text).toBe("Network pre-approval: Approved. Solar Victoria: Not applying.");
    expect(cleanAsk(r.ask)?.type).toBe("book");
  });

  it("is read on Today as its own move, not a general hand", () => {
    const base = {
      customer: "Jo Smith",
      stage: "won",
      events: [],
      createdAt: ago(20),
      installDate: null,
      projectId: "prj_1",
    } as unknown as FeedDeal;
    const book = { ...base, team: { lines: [], openAsks: [{ id: "dl_1", type: "book" as const }] } };
    expect(nextMove(book)?.kind).toBe("book");
    expect(needsYou(book)).toBe("Installation to book");
    expect(caption(book)).toBe("Signed and approved. Sol has asked for an install day.");
    const reply = { ...base, stage: "proposal", team: { lines: [], openAsks: [{ id: "dl_2", type: "reply" as const }] } } as FeedDeal;
    expect(nextMove(reply)).toMatchObject({ kind: "reply", label: "Reply to Jo" });
    expect(needsYou(reply)).toBe("Reply needed");
  });
});
