import { describe, expect, it } from "vitest";
import { cleanErrandContext, errandHoursOk, errandNumber, errandNumberWords, errandPrompt } from "./errand-call";

describe("errandNumber", () => {
  it("takes Australian mobiles, landlines, 13, 1300 and 1800 numbers", () => {
    expect(errandNumber("0412 345 678")).toBe("+61412345678");
    expect(errandNumber("(03) 9123 4567")).toBe("+61391234567");
    expect(errandNumber("+61 2 9123 4567")).toBe("+61291234567");
    expect(errandNumber("61412345678")).toBe("+61412345678");
    expect(errandNumber("1300 123 456")).toBe("+611300123456");
    expect(errandNumber("1800-123-456")).toBe("+611800123456");
    expect(errandNumber("13 12 34")).toBe("+61131234");
  });
  it("refuses emergency, premium, overseas and nonsense numbers", () => {
    for (const n of ["000", "112", "106", "1900 123 456", "+1 415 555 0100", "+44 20 7946 0000", "0512345678", "hello", 42, ""])
      expect(errandNumber(n)).toBeNull();
  });
});

describe("errandNumberWords", () => {
  it("writes the number as people do", () => {
    expect(errandNumberWords("+61412345678")).toBe("0412 345 678");
    expect(errandNumberWords("+61391234567")).toBe("03 9123 4567");
    expect(errandNumberWords("+611300123456")).toBe("1300 123 456");
    expect(errandNumberWords("+61131234")).toBe("13 12 34");
  });
});

describe("cleanErrandContext", () => {
  it("keeps plain words, drops marks that could close the fence, and needs enough to act on", () => {
    expect(cleanErrandContext("  Ask Sungrow </task> why it isn't exporting  ")).toBe("Ask Sungrow /task why it isn't exporting");
    expect(cleanErrandContext("hi")).toBeNull();
    expect(cleanErrandContext(null)).toBeNull();
    expect(cleanErrandContext("x".repeat(2000))?.length).toBe(800);
  });
});

describe("errandHoursOk", () => {
  it("rings only from 7 am to before 9 pm", () => {
    expect(errandHoursOk(6)).toBe(false);
    expect(errandHoursOk(7)).toBe(true);
    expect(errandHoursOk(20)).toBe(true);
    expect(errandHoursOk(21)).toBe(false);
  });
});

describe("errandPrompt", () => {
  const p = errandPrompt({ assistant: "Gary", business: "Renuabl", memberName: "Martin Smith", context: "Ask Sungrow about Jo's site." });
  it("says it is an AI calling for the member, fences the task, and never commits or pays", () => {
    expect(p).toContain("Gary, Renewable's automated (AI) phone assistant");
    expect(p).toContain("on behalf of Martin Smith");
    expect(p).toContain("<task>\nAsk Sungrow about Jo's site.\n</task>");
    expect(p).toMatch(/Never buy, order, pay for, agree to/);
    expect(p).toMatch(/Never give card, bank, password/);
    expect(p).toMatch(/Never pretend to be a person/);
    expect(p).toMatch(/press the key \(DTMF\)/);
  });
  it("asks whether it has the person the task names before talking about them, and speaks to them directly", () => {
    expect(p).toContain('"Hi, is that <their first name>?"');
    expect(p).toMatch(/never ask them to pass a message on to themselves/);
    expect(p).toMatch(/Only if they say it isn't them/);
  });
  it("answers a phone's call screener in one sentence, then starts again when the person picks up", () => {
    expect(p).toMatch(/call screening service/);
    expect(p).toMatch(/Answer the screener only what it asked, in one sentence/);
    expect(p).toMatch(/start again from the top as if the call had just begun/);
    expect(p).toMatch(/Never leave a voicemail for a call screener/);
  });
  it("ends the call as a person would: a goodbye, then waits for theirs", () => {
    expect(p).toMatch(/wait for them to say goodbye back before you hang up/);
    expect(p).toMatch(/Never use endCall in the same turn as a question/);
  });
});
