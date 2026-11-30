import { describe, expect, it } from "vitest";
import {
  cleanSiteBooking,
  inSiteCallHours,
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

describe("website call", () => {
  it("takes only Australian mobiles", () => {
    expect(siteCallMobile("0412 345 678")).toBe("+61412345678");
    expect(siteCallMobile("+61 412 345 678")).toBe("+61412345678");
    expect(siteCallMobile("03 9555 1234")).toBeNull();
    expect(siteCallMobile("+1 415 555 0100")).toBeNull();
    expect(siteCallMobile(412345678)).toBeNull();
  });

  it("rings only in Melbourne's daytime", () => {
    expect(inSiteCallHours(new Date("2026-11-30T00:00:00Z"))).toBe(true); // 11am AEDT
    expect(inSiteCallHours(new Date("2026-11-30T12:00:00Z"))).toBe(false); // 11pm AEDT
    expect(inSiteCallHours(new Date("2026-11-29T20:30:00Z"))).toBe(false); // 7:30am AEDT
  });

  it("knows its own references", () => {
    expect(isSiteCallRef("sc_0123456789abcdef01234567")).toBe(true);
    expect(isSiteCallRef("pc_0123456789abcdef")).toBe(false);
    expect(isSiteCallRef("sc_<script>")).toBe(false);
  });

  it("opens by saying it's an AI and asking how it can help", () => {
    const open = siteCallOpening("Charlie");
    expect(open).toContain("AI voice agent");
    expect(open).toMatch(/How can I help/);
    const prompt = siteCallPrompt(siteCallFacts("Charlie"));
    expect(prompt).toContain(open);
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
    expect(refusalWords("used", "Charlie")).toMatch(/both its calls/);
    const p = siteCallPrompt(siteCallFacts("Charlie"));
    expect(p).toContain(SALES_HERO.sub);
    expect(p).toContain(VOICE_INTRO.sub);
    expect(p).toMatch(/only about what RENUABL is/);
    expect(p).toMatch(/two minutes/);
    expect(p).not.toMatch(/five minutes/);
  });
});

it("Martin's own number is never limited", () => {
  expect(uncappedMobile(siteCallMobile("0401 498 392")!)).toBe(true);
  expect(uncappedMobile(siteCallMobile("0412 345 678")!)).toBe(false);
  expect(uncappedMobile(siteCallMobile("0412 345 678")!, "0412345678")).toBe(true);
});
