import { describe, expect, it } from "vitest";
import { COACH_WINDOW, NO_SIZES, cleanCoachSizes, coachLayout, coachPlace, dragCoach } from "./coach-window";

const wide = { width: 1600, height: 1000 };

describe("the phone assistant's window, sized", () => {
  it("starts tall with the chat roomy and the panels slim, closed panels taking nothing", () => {
    const l = coachLayout(NO_SIZES, ["deals"], wide);
    expect(l).toEqual({ chat: 460, roles: 0, calls: 0, deals: 340, settings: 0, height: 860 });
    expect(l.deals).toBeLessThan(l.chat);
    expect(coachLayout(NO_SIZES, [], wide)).toMatchObject({ deals: 0, settings: 0 });
  });

  it("opens both panels side by side, deals then settings", () => {
    const l = coachLayout(NO_SIZES, ["settings", "deals"], wide);
    expect(l.deals).toBe(340);
    expect(l.settings).toBe(340);
  });

  it("opens the calls beside the chat, never in its place, before the deals", () => {
    const l = coachLayout(NO_SIZES, ["deals", "calls"], wide);
    expect(l).toMatchObject({ chat: 460, calls: 400, deals: 340, settings: 0 });
    const from = coachLayout(NO_SIZES, ["calls", "deals"], wide);
    // The deals' divider moves room between the deals and the calls to their left.
    expect(dragCoach(NO_SIZES, ["calls", "deals"], from, "deals", 40, 0)).toMatchObject({ calls: 440, deals: 300 });
  });

  it("opens the roles first beside the chat", () => {
    const l = coachLayout(NO_SIZES, ["settings", "roles"], wide);
    expect(l).toMatchObject({ chat: 460, roles: 340, calls: 0, deals: 0, settings: 340 });
    const from = coachLayout(NO_SIZES, ["roles", "settings"], wide);
    // The settings' divider moves room between the settings and the roles to their left.
    expect(dragCoach(NO_SIZES, ["roles", "settings"], from, "settings", -40, 0)).toMatchObject({ roles: 300, settings: 380 });
  });

  it("stays inside a small screen, the furthest panel giving way first", () => {
    const view = { width: 1100, height: 700 };
    const l = coachLayout({ ...NO_SIZES, chat: 500 }, ["deals", "settings"], view);
    expect(l.chat + l.deals + l.settings).toBeLessThanOrEqual(1100 - COACH_WINDOW.gutterX);
    expect(l.chat).toBe(500);
    expect(l.settings).toBe(COACH_WINDOW.pane.min);
    expect(l.deals).toBe(308);
    expect(l.height).toBe(700 - COACH_WINDOW.gutterY);
  });

  it("never runs off the left of the screen with its panels open, beside the floating bar", () => {
    // Martin's screen: the chat, the calls and the settings open on a laptop.
    for (const width of [1100, 1280, 1366, 1440]) {
      const view = { width, height: 800 };
      for (const o of [
        { besideCall: false, dockedCall: false },
        { besideCall: true, dockedCall: false },
        { besideCall: false, dockedCall: true },
      ]) {
        const place = coachPlace(view, o);
        const l = coachLayout(NO_SIZES, ["roles", "calls", "deals", "settings"], view, place.taken);
        const docked = o.dockedCall ? COACH_WINDOW.dockedCall : 0;
        // Its left edge: the screen, less where its right edge stands, less everything in it.
        const left = width - place.right - docked - (l.chat + l.roles + l.calls + l.deals + l.settings);
        expect(left).toBeGreaterThanOrEqual(14);
      }
    }
    const place = coachPlace({ width: 1366 }, { besideCall: false, dockedCall: false });
    expect(place).toEqual({ right: 80, taken: 64 });
    const l = coachLayout(NO_SIZES, ["calls", "settings"], { width: 1366, height: 800 }, place.taken);
    // Room for all three at their usual sizes: nothing gives way.
    expect(l).toMatchObject({ chat: 460, calls: 400, settings: 340 });
    const tight = coachLayout(NO_SIZES, ["calls", "settings"], { width: 1280, height: 800 }, place.taken);
    expect(tight).toMatchObject({ chat: 460, calls: 400, settings: 324 });
    expect(coachPlace({ width: 900 }, { besideCall: true, dockedCall: false }).right).toBe(16);
  });

  it("reads back only sensible sizes", () => {
    expect(cleanCoachSizes({ deals: 5, chat: "400", height: 99999, settings: 400.4 })).toEqual({
      roles: null,
      calls: null,
      deals: COACH_WINDOW.pane.min,
      settings: 400,
      chat: null,
      height: COACH_WINDOW.height.max,
    });
    expect(cleanCoachSizes(null)).toEqual(NO_SIZES);
  });
});

describe("dragging", () => {
  const both = ["deals", "settings"] as const;
  const from = coachLayout(NO_SIZES, both, wide);

  it("moves room between the chat and the first panel at its divider, the window keeping its width", () => {
    const s = dragCoach(NO_SIZES, both, from, "deals", 60, 0);
    expect(s.chat).toBe(520);
    expect(s.deals).toBe(280);
    expect((s.chat ?? 0) + (s.deals ?? 0)).toBe(from.chat + from.deals);
  });

  it("moves room between the two panels at the second divider", () => {
    const s = dragCoach(NO_SIZES, both, from, "settings", -40, 0);
    expect(s.deals).toBe(300);
    expect(s.settings).toBe(380);
  });

  it("never squeezes a panel under its least", () => {
    const s = dragCoach(NO_SIZES, both, from, "deals", 5000, 0);
    expect(s.deals).toBe(COACH_WINDOW.pane.min);
  });

  it("widens the chat from the window's left edge", () => {
    expect(dragCoach(NO_SIZES, both, from, "left", -120, 0).chat).toBe(580);
  });

  it("makes it taller from the top edge", () => {
    expect(dragCoach(NO_SIZES, both, from, "top", 0, -100).height).toBe(960);
    expect(dragCoach(NO_SIZES, both, from, "top", 0, 5000).height).toBe(COACH_WINDOW.height.min);
  });
});
