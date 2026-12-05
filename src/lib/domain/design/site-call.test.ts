import { describe, expect, it } from "vitest";
import {
  cleanSiteBooking,
  isSiteCallRef,
  siteBookingEmail,
  siteCallFacts,
  siteCallMobile,
  siteCallOpening,
  siteCallPrompt,
  refusalWords,
  SITE_CALL_SECONDS,
  SITE_CALLS_PER_NUMBER,
  uncappedMobile,
} from "./site-call";
import { SALES_HERO, VOICE_INTRO } from "./sales-page";
import { withPronunciations } from "./pronounce";

describe("website call", () => {
  it("takes only Australian mobiles", () => {
    expect(siteCallMobile("0412 345 678")).toBe("+61412345678");
    expect(siteCallMobile("+61 412 345 678")).toBe("+61412345678");
    expect(siteCallMobile("03 9555 1234")).toBeNull();
    expect(siteCallMobile("+1 415 555 0100")).toBeNull();
    expect(siteCallMobile(412345678)).toBeNull();
  });

  it("knows its own references", () => {
    expect(isSiteCallRef("sc_0123456789abcdef01234567")).toBe(true);
    expect(isSiteCallRef("pc_0123456789abcdef")).toBe(false);
    expect(isSiteCallRef("sc_<script>")).toBe(false);
  });

  it("opens by saying it's an AI and offering a rundown, never 'How can I help?'", () => {
    const open = siteCallOpening("Charlie");
    expect(open).toContain("AI voice agent");
    expect(open).not.toMatch(/How can I help/);
    expect(open).toMatch(/quick rundown/);
    const prompt = siteCallPrompt(siteCallFacts("Charlie"));
    expect(prompt).toContain(open);
    expect(prompt).toMatch(/Never ask "How can I help you\?"/);
    expect(prompt).toContain("book_demo");
    expect(prompt).toContain("$49 a user a month");
    expect(prompt).not.toMatch(/\$\{/);
    expect(prompt).not.toMatch(/guarantee|best in|first in Australia/i);
  });

  it("keeps a booking's words plain and needs a name", () => {
    expect(cleanSiteBooking({ business: "Sunny" })).toBeNull();
    expect(cleanSiteBooking({ name: " Jo <b> ", business: "Sunny Solar", when: "Tuesday\narvo" })).toEqual({
      name: "Jo  b".replace("  ", " "),
      business: "Sunny Solar",
      when: "Tuesday arvo",
    });
    const mail = siteBookingEmail({ name: "Jo", business: null, when: null }, "+61412345678");
    expect(mail.text).toContain("+61412345678");
    expect(mail.text).toContain("No time given");
  });

  it("is short, twice a number at most, about RENUABL only, in the home page's words", () => {
    expect(SITE_CALL_SECONDS).toBe(120);
    expect(SITE_CALLS_PER_NUMBER).toBe(2);
    expect(refusalWords("used")).toMatch(/both its calls/);
    const p = siteCallPrompt(siteCallFacts("Charlie"));
    expect(p).toContain(SALES_HERO.sub);
    expect(p).toContain(VOICE_INTRO.sub);
    expect(p).toMatch(/only about what Renewable is/);
    expect(p).toMatch(/two minutes/);
    expect(p).not.toMatch(/five minutes/);
  });
});

describe("a website call follows the agent's own script (5 Dec 2026)", () => {
  const script = {
    brief: {
      goal: "Educate them on what Renuabl is.",
      intro: "Hi, my name's Gary and I'm an AI assistant with Renuabl.",
      dos: ["Keep answers short"],
      donts: ["name someone New Lead"],
      close: "ask them if they'd like to book in a demo",
    },
    locked: ["On website calls, don't ask how you can help; ask whether there's something specific they'd like to know."],
    coaching: ["Sound relaxed."],
  };

  it("opens with the script's intro, and carries its fields and locked rules", () => {
    const open = siteCallOpening("Gary", script);
    expect(open).toBe("Hi, my name's Gary and I'm an AI assistant with Renewable.");
    const p = siteCallPrompt(siteCallFacts("Gary"), script);
    expect(p).toContain(`"${open}"`);
    expect(p).toContain("Keep answers short");
    expect(p).toContain("name someone New Lead");
    expect(p).toContain("book in a demo");
    expect(p).toMatch(/locked in/);
    expect(p).toContain("don't ask how you can help");
    expect(p).toContain("Sound relaxed.");
  });

  it("writes the name as it's said everywhere but the spelling, which has every letter", () => {
    const p = siteCallPrompt(siteCallFacts("Gary"), script);
    expect(p.replace(/spelled "Renuabl"|R, E, N, U, A, B, L\./g, "")).not.toMatch(/renuabl/i);
    expect(p).toContain('spelled "Renuabl"');
    expect(p).toContain("R, E, N, U, A, B, L.");
  });

  it("the voice swaps the written name for the spoken one on every call", () => {
    const v = withPronunciations({ provider: "11labs", voiceId: "x" }, []) as unknown as {
      chunkPlan: { formatPlan: { replacements: { key: string; value: string }[] } };
    };
    const keys = v.chunkPlan.formatPlan.replacements.map((r) => `${r.key}=${r.value}`);
    expect(keys).toContain("RENUABL=Renewable");
    expect(keys).toContain("Renuabl=Renewable");
  });
});

it("Martin's own number is never limited", () => {
  expect(uncappedMobile(siteCallMobile("0401 498 392")!)).toBe(true);
  expect(uncappedMobile(siteCallMobile("0412 345 678")!)).toBe(false);
  expect(uncappedMobile(siteCallMobile("0412 345 678")!, "0412345678")).toBe(true);
});
