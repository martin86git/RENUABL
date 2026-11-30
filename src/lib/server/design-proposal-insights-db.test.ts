/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set (`npm run test:db`): visits to a customer's proposal.
 * That beats add up to a visit, that the business's own people aren't counted, that one business can't read another's
 * visits, and that RENUABL's view carries no link.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUSINESS_TERMS_VERSION } from "@/lib/domain/design/account";
import { cleanCustomerInput, cleanJobInput } from "@/lib/domain/design/crm";
import { buildProposal } from "@/lib/domain/design/proposal";
import { ADDRESS, PLACE, sampleInputs } from "@/lib/domain/design/proposal-fixture";
import { cleanBeat } from "@/lib/domain/design/proposal-insights";
import { packDesignSet } from "@/lib/domain/design/roof-design";

const url = process.env.TEST_DATABASE_URL;
const A = "owner@alpha-insights.test";
const B = "owner@beta-insights.test";

describe.skipIf(!url)("proposal insights (database)", () => {
  let db: typeof import("./db");
  let insights: typeof import("./design-proposal-insights");
  let a: string;
  let b: string;
  let jobId: string;
  let token: string;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    db = await import("./db");
    await db.resetDbForTests();
    const repo = await import("./design-repo");
    const crm = await import("./design-crm-repo");
    const proposals = await import("./design-proposal-repo");
    insights = await import("./design-proposal-insights");
    await db.query(`delete from businesses where created_by in ($1,$2)`, [A, B]);
    a = (await repo.createBusiness(A, "Alpha Solar", BUSINESS_TERMS_VERSION)).businessId;
    b = (await repo.createBusiness(B, "Beta Electrical", BUSINESS_TERMS_VERSION)).businessId;
    const sample = sampleInputs();
    await repo.saveList(a, sample.workspace.lists[0], A);
    const customer = cleanCustomerInput({ name: "Alex Example", address: ADDRESS, ...PLACE });
    const job = cleanJobInput({ address: ADDRESS, ...PLACE });
    if (!customer.ok || !job.ok) throw new Error("unexpected");
    const made = await crm.createCustomer(a, customer.value, job.value, A);
    if (made === "full" || !made.job) throw new Error("unexpected");
    jobId = made.job.id;
    const kept = await repo.createProject(
      a,
      { address: ADDRESS, ...PLACE },
      { design: packDesignSet(sample.project.set), extras: sample.project.extras },
      A,
    );
    if (kept === "full") throw new Error("unexpected");
    // The fixture's own inputs, priced in full (the proposal tests' saved workspace lacks some costs).
    const built = buildProposal(sampleInputs());
    if (!built.ok) throw new Error(built.problems.join(" "));
    const published = await proposals.publishProposal(a, jobId, built, A);
    if (!published || published === "raced") throw new Error("not published");
    token = published.token;
  });
  afterAll(async () => {
    await db.query(`delete from businesses where id in ($1,$2)`, [a, b]);
    await db.resetDbForTests();
  });

  it("adds beats up to one visit, never for the business's own people or a link we never made", async () => {
    const beat = (n: object) => cleanBeat({ visit: "visit0001", page: "proposal", device: "phone", ...n })!;
    expect(await insights.keepBeat(token, beat({ active: 10, blocks: { price: 10 }, scroll: 50 }))).toBe(true);
    expect(await insights.keepBeat(token, beat({ active: 5, blocks: { price: 5 }, scroll: 30, picks: { "pick:payback": 1 } }))).toBe(true);
    expect(await insights.keepBeat(token, beat({ active: 99 }), a)).toBe(false);
    expect(await insights.keepBeat("f".repeat(48), beat({ active: 5 }))).toBe(false);
    const visits = await insights.visitsForJob(a, jobId);
    expect(visits).toHaveLength(1);
    expect(visits[0]).toMatchObject({ active: 15, blocks: { price: 15 }, scroll: 50, picks: { "pick:payback": 1 } });
    expect(await insights.visitsForJob(b, jobId)).toEqual([]);
  });

  it("puts each visit on the deal's timeline once, kept up to date as it goes on", async () => {
    const lines = () =>
      db.query<{ text: string; by_email: string; kind: string }>(
        `select text, by_email, kind from design_activity where business_id = $1 and job_id = $2 and text like 'The customer viewed%'`,
        [a, jobId],
      );
    const first = await lines();
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ kind: "proposal", by_email: "Customer" });
    expect(first[0].text).toContain("on a phone for 15s");
    await insights.keepBeat(
      token,
      cleanBeat({ visit: "visit0001", page: "proposal", device: "phone", active: 60, blocks: { price: 60 } })!,
    );
    const after = await lines();
    expect(after).toHaveLength(1);
    expect(after[0].text).toContain("for 1m");
  });

  it("gives RENUABL every business's visits with no link", async () => {
    const all = await insights.platformVisits();
    const ours = all.filter((v) => v.visit === "visit0001");
    expect(ours).toHaveLength(1);
    expect(JSON.stringify(ours)).not.toContain(token);
  });
});
