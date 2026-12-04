import { describe, expect, it } from "vitest";
import { asksToMove, cleanMoveAsk, moveMatches, moveRuleWords } from "./sol-moves";

const now = new Date("2026-12-04T00:00:00Z");
const deal = (stage: string, daysOld: number, id = "job_aaaa1111") => ({
  id,
  stage: stage as never,
  createdAt: new Date(now.getTime() - daysOld * 86_400_000).toISOString(),
  updatedAt: now.toISOString(),
});

describe("moving deals at Sol's hand", () => {
  it("reads Martin's ask: leads older than 200 days to Lost", () => {
    const got = cleanMoveAsk({ to_stage: "Lost", from_stages: ["lead"], older_than_days: 200 });
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.value).toMatchObject({ to: "lost", from: ["lead"], olderThanDays: 200, by: "created" });
    expect(moveMatches(deal("lead", 201), got.value, now)).toBe(true);
    expect(moveMatches(deal("lead", 199), got.value, now)).toBe(false);
    expect(moveMatches(deal("proposal", 900), got.value, now)).toBe(false);
    expect(moveMatches(deal("lost", 900), got.value, now)).toBe(false);
    expect(moveRuleWords(got.value)).toBe("At Lead, came in over 200 days ago");
  });

  it("never moves every deal for want of a rule, and needs a real stage", () => {
    expect(cleanMoveAsk({ to_stage: "lost" }).ok).toBe(false);
    expect(cleanMoveAsk({ to_stage: "gone", from_stages: ["lead"] }).ok).toBe(false);
  });

  it("only picked ids when Sol names them", () => {
    const got = cleanMoveAsk({ to_stage: "lost", deal_ids: ["job_aaaa1111", "nonsense"] });
    expect(got.ok && got.value.ids).toEqual(["job_aaaa1111"]);
    if (!got.ok) return;
    expect(moveMatches(deal("lead", 1), got.value, now)).toBe(true);
    expect(moveMatches(deal("lead", 1, "job_bbbb2222"), got.value, now)).toBe(false);
  });

  it("puts a card up only when the person asked to move deals", () => {
    expect(asksToMove("change the deal status to deal lost on deals older than 200 days")).toBe(true);
    expect(asksToMove("mark the old leads as lost")).toBe(true);
    expect(asksToMove("how many leads are there?")).toBe(false);
  });
});
