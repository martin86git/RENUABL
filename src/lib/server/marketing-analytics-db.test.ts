/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set (skipped otherwise; `npm run test:db` sets it): Marketing's
 * reports. Each link click is kept with its link, a click within seconds of sending is counted as a link scanner's, a
 * spam complaint is kept apart from an unsubscribe, and one business never reads another's figures.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ContactInput } from "@/lib/domain/marketing/contacts";
import { ratesOf } from "@/lib/domain/marketing/analytics";
import { newBlock, type EdmContent } from "@/lib/domain/marketing/edm";

const url = process.env.TEST_DATABASE_URL;
const blank = {
  firstName: null,
  lastName: null,
  company: null,
  mobile: null,
  phone: null,
  website: null,
  state: null,
  postcode: null,
  role: null,
};
const person = (email: string): ContactInput => ({ ...blank, email });
const content: EdmContent = {
  subject: "Hello",
  preview: "",
  blocks: [
    newBlock("heading"),
    { ...newBlock("button"), text: "Offer", url: "https://example.com/offer" },
    { ...newBlock("button"), text: "Pricing", url: "https://example.com/pricing" },
  ],
};
const A = "biz_mka_a";
const B = "biz_mka_b";
const MONDAY = new Date("2026-11-16T00:00:00Z");

describe.skipIf(!url)("marketing reports (database)", () => {
  let db: typeof import("./db");
  let contacts: typeof import("./marketing-repo");
  let repo: typeof import("./marketing-campaigns-repo");
  let send: typeof import("./marketing-send");
  let reports: typeof import("./marketing-analytics");
  let campaign: string;
  const by = "owner@mka-a.test";
  const meta = { fileName: "a.csv", source: "Test", consentNote: "Published", by, skipped: 0 };
  const tokenOf = async (email: string) =>
    (
      await db.query<{ token: string }>(
        `select s.token from design_marketing_sends s join design_marketing_contacts c on c.id = s.contact_id where c.email = $1 and s.business_id = $2`,
        [email, A],
      )
    )[0].token;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    delete process.env.SENDGRID_API_KEY;
    delete process.env.RESEND_API_KEY;
    db = await import("./db");
    await db.resetDbForTests();
    contacts = await import("./marketing-repo");
    repo = await import("./marketing-campaigns-repo");
    send = await import("./marketing-send");
    reports = await import("./marketing-analytics");
    await db.query(`delete from businesses where id in ($1, $2)`, [A, B]);
    for (const id of [A, B])
      await db.query(`insert into businesses (id, name, created_by) values ($1, $2, $3)`, [id, `Business ${id}`, by]);
    const listId = await contacts.listNamed(A, "Installers", by);
    const emails = ["one@mka.test", "two@mka.test", "three@mka.test", "four@mka.test", "five@mka.test"];
    await contacts.importContacts(A, emails.map(person), { ...meta, consent: "inferred", listId });
    campaign = await repo.createCampaign(A, "Launch", content, by);
    await repo.saveCampaign(A, campaign, { name: "Launch", content, listId });
    await repo.scheduleCampaign(A, campaign, MONDAY, by);
    await send.queueDueCampaigns(A, MONDAY);
    // Four went an hour ago; the fifth only just now (so a click on it is a scanner's).
    await db.query(`update design_marketing_sends set status = 'sent', sent_at = now() - interval '1 hour' where business_id = $1`, [A]);
    await db.query(
      `update design_marketing_sends set sent_at = now() where business_id = $1 and contact_id = (select id from design_marketing_contacts where email = 'five@mka.test' and business_id = $1)`,
      [A],
    );
  });

  afterAll(async () => {
    await db.query(`delete from businesses where id in ($1, $2)`, [A, B]);
    await db.resetDbForTests();
  });

  it("keeps each click with its link, and a scanner's apart", async () => {
    await send.recordOpen(await tokenOf("one@mka.test"));
    await send.recordOpen(await tokenOf("one@mka.test"));
    await send.recordClick(await tokenOf("one@mka.test"), 0);
    await send.recordClick(await tokenOf("one@mka.test"), 0);
    await send.recordClick(await tokenOf("two@mka.test"), 1);
    await send.recordClick(await tokenOf("five@mka.test"), 0);
    const r = await reports.campaignAnalytics(A, campaign);
    expect(r).not.toBeNull();
    expect(r!.counts).toMatchObject({ sent: 5, opened: 3, opens: 2, clicked: 3, clicks: 4, machineClicked: 1 });
    expect(ratesOf(r!.counts).humanClicked).toBe(2);
    expect(r!.links[0]).toMatchObject({ url: "https://example.com/offer", people: 1, clicks: 2 });
    expect(r!.links.map((l) => l.url)).toContain("https://example.com/pricing");
    expect(r!.recipients[0].email).toBe("one@mka.test");
    expect(r!.timeline.length).toBeGreaterThan(0);
  });

  it("keeps a spam complaint apart from an unsubscribe, and counts a bounce", async () => {
    await send.recordDeliveryProblem("complaint", { token: await tokenOf("three@mka.test") }, "Marked as spam");
    await send.recordDeliveryProblem("bounce", { token: await tokenOf("four@mka.test") }, "No such mailbox");
    const r = await reports.campaignAnalytics(A, campaign);
    expect(r!.counts).toMatchObject({ complained: 1, unsubscribed: 1, bounced: 1 });
    expect(ratesOf(r!.counts).delivered).toBe(4);
  });

  it("adds it up for the business, and never shows it to another", async () => {
    const o = await reports.marketingOverview(A, 30);
    expect(o.totals.sent).toBe(5);
    expect(o.campaigns.map((c) => c.id)).toEqual([campaign]);
    expect(o.daily.reduce((t, d) => t + d.sent, 0)).toBe(5);
    expect(await reports.campaignAnalytics(B, campaign)).toBeNull();
    const other = await reports.marketingOverview(B, 30);
    expect(other.totals.sent).toBe(0);
    expect(other.campaigns).toEqual([]);
  });
});
