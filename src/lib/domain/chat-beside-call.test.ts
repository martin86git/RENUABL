import { describe, expect, it } from "vitest";
import { CHAT_BESIDE_FROM, chatOpensBeside, chatTurnsToCall } from "./live-call";

describe("the agent's chat beside its call", () => {
  const starting = { practice: false, width: 1440, done: false, phase: "ringing" as const };

  it("opens as a call starts being watched, on a screen wide enough for both", () => {
    expect(chatOpensBeside(starting)).toBe(true);
    expect(chatOpensBeside({ ...starting, phase: "on-call" })).toBe(true);
    expect(chatOpensBeside({ ...starting, phase: "lined-up" })).toBe(true);
    // Not yet heard from the server: still a call being handed over.
    expect(chatOpensBeside({ ...starting, phase: null })).toBe(true);
    expect(chatOpensBeside({ ...starting, width: CHAT_BESIDE_FROM })).toBe(true);
    expect(chatOpensBeside({ ...starting, width: CHAT_BESIDE_FROM - 1 })).toBe(false);
  });

  it("opens once a call, so a chat closed by hand stays closed", () => {
    expect(chatOpensBeside({ ...starting, done: true })).toBe(false);
  });

  it("never opens for a practice call, or a call already over when it was opened", () => {
    expect(chatOpensBeside({ ...starting, practice: true })).toBe(false);
    expect(chatOpensBeside({ ...starting, phase: "ended" })).toBe(false);
  });

  const ended = { ended: true, transcriptId: "ev_1", done: false, chat: { role: "sales", aboutCall: false }, role: "sales" };

  it("turns to the call once it ends, while the chat is open on that agent", () => {
    expect(chatTurnsToCall(ended)).toBe(true);
  });

  it("leaves the chat alone otherwise", () => {
    expect(chatTurnsToCall({ ...ended, ended: false })).toBe(false);
    expect(chatTurnsToCall({ ...ended, transcriptId: null })).toBe(false);
    expect(chatTurnsToCall({ ...ended, done: true })).toBe(false);
    // Closed by hand during the call: not opened again.
    expect(chatTurnsToCall({ ...ended, chat: null })).toBe(false);
    // Open on another agent, or already about a call.
    expect(chatTurnsToCall({ ...ended, chat: { role: "admin", aboutCall: false } })).toBe(false);
    expect(chatTurnsToCall({ ...ended, chat: { role: "sales", aboutCall: true } })).toBe(false);
  });
});
