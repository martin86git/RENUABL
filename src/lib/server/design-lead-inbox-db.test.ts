/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set (skipped otherwise; `npm run test:db` sets it): the lead
 * inbox (domain/design/lead-inbox.ts) with Gmail, Sol and the map stood in for. That only a connected mailbox can be
 * chosen, that a lead becomes a customer and a deal with the email as a note, that each email is dealt with once, that an
 * existing customer is never overwritten or given a second open deal, that an email Sol couldn't read waits, and that
 * one business never sees another's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUSINESS_TERMS_VERSION } from "@/lib/domain/design/account";
import type { LeadReading } from "@/lib/domain/design/lead-inbox";
import type { GmailMessage } from "./gmail";

const url = process.env.TEST_DATABASE_URL;
const A = "owner@alpha-leadinbox.test";
const B = "owner@beta-leadinbox.test";
const BOX = "leads@alpha-leadinbox.test";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
const mail = (id: string, from: string, subject: string, text: string, replyTo?: string): GmailMessage => ({
  id,
  threadId: id,
  box: BOX,
  internalDate: String(Date.now()),
  payload: {
    mimeType: "text/plain",
    headers: [
      { name: "From", value: from },
      { name: "Subject", value: subject },
      ...(replyTo ? [{ name: "Reply-To", value: replyTo }] : []),
    ],
    body: { data: b64(text) },
  },
});

const reading = (over: Partial<LeadReading>): LeadReading => ({
  isLead: true,
  why: "Asks for a quote",
  firstName: "",
  lastName: "",
  email: "",
  mobile: "",
  address: "",
  wants: "Solar and a battery",
  summary: "Wants a quote.",
  ...over,
});

describe.skipIf(!url)("the lead inbox (database)", () => {
  let db: typeof import("./db");
  let li: typeof import("./design-lead-inbox");
  let a: string;
  let b: string;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    db = await import("./db");
    await db.resetDbForTests();
    const repo = await import("./design-repo");
    li = await import("./design-lead-inbox");
    await db.query(`delete from businesses where created_by in ($1,$2)`, [A, B]);
    a = (await repo.createBusiness(A, "Alpha Solar", BUSINESS_TERMS_VERSION)).businessId;
    b = (await repo.createBusiness(B, "Beta Solar", BUSINESS_TERMS_VERSION)).businessId;
    await db.query(`insert into design_gmail (business_id, email, address, token, can_modify) values ($1,$2,$3,'x',true)`, [a, A, BOX]);
  });
  afterAll(async () => {
    await db.query(`delete from businesses where created_by in ($1,$2)`, [A, B]);
  });

  it("only lets a business choose a mailbox connected in it", async () => {
    expect((await li.saveLeadInbox(b, { on: true, owner: A, address: BOX, label: null, giveTo: null, known: "skip" }, B)).ok).toBe(false);
    expect((await li.saveLeadInbox(a, { on: true, owner: null, address: null, label: null, giveTo: null, known: "skip" }, A)).ok).toBe(
      false,
    );
    expect((await li.saveLeadInbox(a, { on: true, owner: A, address: BOX, label: null, giveTo: null, known: "skip" }, A)).ok).toBe(true);
    const s = (await li.leadInboxOf(a)).settings;
    expect(s.on).toBe(true);
    expect(s.onAt).toBeTruthy();
    expect(await li.leadInboxBusinesses()).toContain(a);
    expect(await li.leadInboxBusinesses()).not.toContain(b);
    expect((await li.businessMailboxes(b)).length).toBe(0);
  });

  it("makes leads, passes others over, deals with each email once, never overwrites a customer", async () => {
    // Someone already a customer with an open deal.
    const crm = await import("./design-crm-repo");
    const existing = await crm.createCustomer(
      a,
      {
        name: "Kim Known",
        firstName: "Kim",
        lastName: "Known",
        phone: "",
        email: "kim@example.com",
        address: "",
        lat: null,
        lng: null,
        source: "",
        notes: "",
      },
      { title: "Solar", address: "", lat: null, lng: null, stage: "lead", value: null, installDate: null, details: {} },
      A,
    );
    if (existing === "full") throw new Error("full");

    const inbox = [
      mail(
        "aaaa00000001",
        "Website <no-reply@alpha-leadinbox.test>",
        "New enquiry",
        "Name: Jo Citizen\nPhone: 0491 570 156",
        "Jo Citizen <jo@example.com>",
      ),
      mail("aaaa00000002", "Newsletter <news@vendor.example>", "Our November deals", "Buy now"),
      mail("aaaa00000003", "Kim Known <kim@example.com>", "Re: your proposal", "Thanks!"),
      mail("aaaa00000004", "Spammy <win@prize.example>", "You won", "Click here"),
      mail("aaaa00000005", "Lee Busy <lee@example.com>", "Quote please", "Solar for my home"),
    ];
    let asked = 0;
    const read = async (e: { id: string }) => {
      asked++;
      if (e.id === "aaaa00000001")
        return reading({
          firstName: "Jo",
          lastName: "Citizen",
          mobile: "0491 570 156",
          address: "8 Example Court, Glen Waverley VIC 3150",
        });
      if (e.id === "aaaa00000004") return reading({ isLead: false, why: "A prize email" });
      return null; // Sol couldn't read it: it waits.
    };
    const place = async () => ({ address: "8 Example Court, Glen Waverley VIC 3150", lat: -37.88, lng: 145.16 });
    const deps = { fetch: async () => inbox, read, place };

    const first = await li.syncLeadInbox(a, deps);
    expect(first).toMatchObject({ taken: 1, skipped: 3, waiting: 1, problem: null });
    expect(asked).toBe(3);

    const recent = await li.recentLeadEmails(a);
    const taken = recent.find((r) => r.outcome === "taken")!;
    expect(taken.customer).toBe("Jo Citizen");
    const reasons = Object.fromEntries(recent.map((r) => [r.id, r.reason]));
    expect(reasons.aaaa00000002).toBe("An automated email");
    expect(reasons.aaaa00000003).toBe("From someone who already has a deal");
    expect(reasons.aaaa00000004).toMatch(/^Not a lead/);
    expect(reasons.aaaa00000005).toBeUndefined();

    const job = await crm.jobById(a, taken.jobId!);
    expect(job?.job.stage).toBe("lead");
    expect(job?.job.lat).toBeCloseTo(-37.88);
    expect(job?.customer.email).toBe("jo@example.com");
    const notes = await db.query<{ text: string }>(
      `select text from design_activity where business_id = $1 and job_id = $2 and kind = 'note'`,
      [a, taken.jobId],
    );
    expect(notes[0].text).toContain("The original email:");
    expect(notes[0].text).toContain("Phone: 0491 570 156");

    // Again: only the one that waited is read; nothing is taken twice.
    asked = 0;
    const second = await li.syncLeadInbox(a, deps);
    expect(second).toMatchObject({ taken: 0, looked: 1, waiting: 1 });
    expect(asked).toBe(1);
    const kim = await db.query<{ name: string }>(
      `select name from design_customers where business_id = $1 and lower(email) = 'kim@example.com'`,
      [a],
    );
    expect(kim.map((k) => k.name)).toEqual(["Kim Known"]);

    // Another business sees none of it.
    expect(await li.recentLeadEmails(b)).toEqual([]);
  });

  it("finds an existing customer by mobile and adds a deal without changing them", async () => {
    const crm = await import("./design-crm-repo");
    const lost = await crm.createCustomer(
      a,
      {
        name: "Pat Past",
        firstName: "Pat",
        lastName: "Past",
        phone: "0412 345 678",
        email: "",
        address: "",
        lat: null,
        lng: null,
        source: "",
        notes: "",
      },
      { title: "Solar", address: "", lat: null, lng: null, stage: "lost", value: null, installDate: null, details: {} },
      A,
    );
    if (lost === "full") throw new Error("full");
    const run = await li.syncLeadInbox(a, {
      fetch: async () => [mail("aaaa00000006", "Patricia <pat.new@example.com>", "Battery?", "Call me on 0412345678")],
      read: async () => reading({ firstName: "Patricia", email: "pat.new@example.com", mobile: "0412345678" }),
      place: async () => null,
    });
    expect(run.taken).toBe(1);
    const jobs = await db.query<{ n: string }>(`select count(*) as n from design_jobs where business_id = $1 and customer_id = $2`, [
      a,
      lost.customer.id,
    ]);
    expect(Number(jobs[0].n)).toBe(2);
    const pat = await crm.customerById(a, lost.customer.id);
    expect(pat?.name).toBe("Pat Past");
    expect(pat?.email).toBe("");
  });

  it("gives a new deal to whoever was chosen, and puts a customer's email on their open deal", async () => {
    const base = { on: true, owner: A, address: BOX, label: null };
    // Only someone in the business can be given the deals.
    expect((await li.saveLeadInbox(a, { ...base, giveTo: B, known: "note" }, A)).ok).toBe(false);
    expect((await li.saveLeadInbox(a, { ...base, giveTo: A, known: "note" }, A)).ok).toBe(true);
    expect((await li.leadInboxOf(a)).settings).toMatchObject({ giveTo: A, known: "note" });
    expect((await li.leadInboxPeople(a)).map((p) => p.email)).toEqual([A]);

    const kim = await db.query<{ id: string }>(
      `select j.id from design_jobs j join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
        where j.business_id = $1 and lower(c.email) = 'kim@example.com'`,
      [a],
    );
    const notesBefore = await db.query(`select 1 from design_activity where business_id = $1 and job_id = $2`, [a, kim[0].id]);
    const run = await li.syncLeadInbox(a, {
      fetch: async () => [
        mail("own-1", "Kim Known <kim@example.com>", "Re: my quote", "Can you call me about the battery?"),
        mail("own-2", "Noel New <noel@example.com>", "Solar quote please", "Please quote me for solar."),
      ],
      read: async () => reading({ firstName: "Noel", lastName: "New" }),
      place: async () => null,
    });
    expect(run).toMatchObject({ taken: 1, skipped: 1 });

    const noel = await db.query<{ owner: string | null }>(
      `select j.owner_email as owner from design_jobs j join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
        where j.business_id = $1 and lower(c.email) = 'noel@example.com'`,
      [a],
    );
    expect(noel).toEqual([{ owner: A }]);

    // Kim's email is on her own deal as a note, and she still has the one deal.
    expect(kim).toHaveLength(1);
    const notes = await db.query<{ text: string }>(
      `select text from design_activity where business_id = $1 and job_id = $2 order by at desc`,
      [a, kim[0].id],
    );
    expect(notes.length).toBe(notesBefore.length + 1);
    expect(notes.some((n) => n.text.includes("Can you call me about the battery?"))).toBe(true);
    const recent = await li.recentLeadEmails(a);
    expect(recent.find((r) => r.id === "own-1")).toMatchObject({ outcome: "skipped", jobId: kim[0].id });
  });

  it("reads a lead provider's no-reply email as a lead with its source, and passes listed senders over unread", async () => {
    const base = { on: true, owner: A, address: BOX, label: null, giveTo: null, known: "skip" as const };
    expect(
      (
        await li.saveLeadInbox(
          a,
          {
            ...base,
            leadSenders: [{ match: "solarquotes.com.au", source: "SolarQuotes" }],
            ignoreSenders: ["rexel.com.au"],
            leadSubjects: [],
            onlyListed: false,
          },
          A,
        )
      ).ok,
    ).toBe(true);
    expect((await li.leadInboxOf(a)).settings).toMatchObject({
      leadSenders: [{ match: "solarquotes.com.au", source: "SolarQuotes" }],
      ignoreSenders: ["rexel.com.au"],
    });
    let read = 0;
    const run = await li.syncLeadInbox(a, {
      fetch: async () => [
        mail(
          "sq-1",
          "SolarQuotes <noreply@solarquotes.com.au>",
          "Liam Gibson in Pakenham wants a quote and wants to pay with cash",
          "The following lead was generated for Alpha Solar. Name: Liam Gibson. Email: liam@example.com. Phone: 0400 000 001.",
        ),
        mail("rx-1", "Rexel <accounts@rexel.com.au>", "Your invoice", "Invoice attached."),
      ],
      read: async () => {
        read++;
        return reading({ firstName: "Liam", lastName: "Gibson", email: "liam@example.com" });
      },
      place: async () => null,
    });
    expect(run).toMatchObject({ taken: 1, skipped: 1 });
    // Only the provider's email was read by Sol: the supplier's was passed over by rule.
    expect(read).toBe(1);
    const liam = await db.query<{ source: string }>(
      `select source from design_customers where business_id = $1 and lower(email) = 'liam@example.com'`,
      [a],
    );
    expect(liam).toEqual([{ source: "SolarQuotes" }]);

    // Reading only the lists: anything else is passed over unread.
    await li.saveLeadInbox(a, { ...base, leadSenders: [{ match: "solarquotes.com.au", source: "SolarQuotes" }], onlyListed: true }, A);
    read = 0;
    const only = await li.syncLeadInbox(a, {
      fetch: async () => [mail("ol-1", "Olive Other <olive@example.com>", "Hello", "Can you quote me for solar?")],
      read: async () => {
        read++;
        return reading({ firstName: "Olive" });
      },
      place: async () => null,
    });
    expect(only).toMatchObject({ taken: 0, skipped: 1 });
    expect(read).toBe(0);
  });

  it("is due a check twice a day, not on every run of the cron", async () => {
    // Checked just now: not due again until the next check time.
    await db.query(`update design_lead_inbox set is_on = true, last_run_at = now() where business_id = $1`, [a]);
    const now = new Date();
    const next = await li.leadInboxBusinesses(new Date(now.getTime() + 60_000));
    expect(next).not.toContain(a);
    expect(await li.leadInboxBusinesses(new Date(now.getTime() + 25 * 3_600_000))).toContain(a);
  });

  it("Sol's mailbox: answers what isn't a lead after a countdown, flags what needs a person", async () => {
    await li.saveLeadInbox(
      a,
      { on: true, owner: A, address: BOX, label: null, giveTo: null, known: "note", answers: true, answerWait: 5, answerSends: true },
      A,
    );
    expect((await li.leadInboxOf(a)).settings).toMatchObject({ answers: true, answerWait: 5, answerSends: true });
    const sm = await import("./design-sol-mailbox");
    const sent: string[] = [];
    const now = new Date("2026-12-07T00:00:00Z"); // Monday 11am in Melbourne: inside the hours.
    const run = await li.syncLeadInbox(a, {
      fetch: async () => [
        mail("bbbb00000001", "Kim Known <kim@example.com>", "Battery life?", "How long does a battery last?"),
        mail("bbbb00000002", "Ash Asker <ash@example.com>", "Price?", "What would 10 kW cost me?"),
        mail("bbbb00000003", "Out <ooo@example.com>", "Out of office", "Away until Monday"),
      ],
      read: async () => reading({ isLead: false, why: "Not a lead" }),
      place: async () => null,
      now,
      mail: {
        now,
        read: async (e) =>
          e.id === "bbbb00000001"
            ? { action: "reply", why: "General question", about: "Battery life", reply: "Hi Kim,\n\nAbout 10 to 15 years." }
            : e.id === "bbbb00000002"
              ? { action: "team", why: "A price", about: "Wants a price for 10 kW", reply: "" }
              : { action: "none", why: "Out of office", about: "", reply: "" },
      },
    });
    expect(run).toMatchObject({ answered: 3, waiting: 0 });
    const queue = await sm.mailQueue(a);
    const kim = queue.find((q) => q.to === "kim@example.com")!;
    expect(kim.state).toBe("counting");
    expect(kim.subject).toBe("Re: Battery life?");
    expect(Date.parse(kim.firesAt!)).toBe(now.getTime() + 5 * 60_000);
    expect(kim.customer).toBe("Kim Known");
    expect(queue.find((q) => q.to === "ash@example.com")?.state).toBe("team");
    expect(queue.some((q) => q.to === "ooo@example.com")).toBe(false);
    // Kim's email is on her deal once, by Sol's mailbox (not a second note from the lead inbox).
    const notes = await db.query<{ text: string }>(
      `select text from design_activity where business_id = $1 and kind = 'note' and text like '%Battery life?%'`,
      [a],
    );
    expect(notes.length).toBe(1);

    // Not yet due: nothing goes. Then due: it goes once, in its thread.
    const send = async (r: { to: string; threadId: string }) => void sent.push(`${r.to}|${r.threadId}`);
    const business = { id: a, name: "Alpha Solar" };
    expect(await sm.sendDueMail(business, now, { send })).toBe(0);
    const later = new Date(now.getTime() + 6 * 60_000);
    expect(await sm.sendDueMail(business, later, { send })).toBe(1);
    expect(await sm.sendDueMail(business, later, { send })).toBe(0);
    expect(sent).toEqual(["kim@example.com|bbbb00000001"]);

    // A flagged one is done by a person; another business can't touch them.
    const ash = queue.find((q) => q.to === "ash@example.com")!;
    expect(await sm.moveMailItem({ id: b, name: "Beta" }, ash.id, "done", B)).toBe("gone");
    expect(await sm.moveMailItem(business, ash.id, "done", A)).toBe("done");
    expect(await sm.mailQueue(b)).toEqual([]);
  });

  it("Sol's mailbox drafts a reply for a person to send unless he may send himself", async () => {
    await db.query(`delete from design_lead_inbox_emails where business_id = $1`, [a]);
    await li.saveLeadInbox(a, { on: true, owner: A, address: BOX, label: null, giveTo: null, known: "skip", answers: true }, A);
    expect((await li.leadInboxOf(a)).settings.answerSends).toBe(false);
    const sm = await import("./design-sol-mailbox");
    const now = new Date("2026-12-07T00:00:00Z");
    await li.syncLeadInbox(a, {
      fetch: async () => [mail("eeee00000001", "Dee Draft <dee@example.com>", "Panels clean?", "How do I clean my panels?")],
      read: async () => reading({ isLead: false, why: "Not a lead" }),
      place: async () => null,
      now,
      mail: {
        now,
        read: async () => ({ action: "reply", why: "General", about: "Cleaning panels", reply: "Hi Dee. Rain does most of it." }),
      },
    });
    const dee = (await sm.mailQueue(a)).find((q) => q.to === "dee@example.com")!;
    expect(dee.state).toBe("held");
    expect(dee.firesAt).toBeNull();
    // A draft never goes by itself.
    expect(
      await sm.sendDueMail({ id: a, name: "Alpha Solar" }, new Date(now.getTime() + 86_400_000), { send: async () => undefined }),
    ).toBe(0);
  });

  it("guards a day's reading: one sender passed over past 20, Sol stopped at the day's limit until the owner lifts it", async () => {
    await li.saveLeadInbox(a, { on: true, owner: A, address: BOX, label: null, giveTo: null, known: "skip", answers: false }, A);
    let asked = 0;
    const read = async () => {
      asked++;
      return reading({ isLead: false, why: "Not a lead" });
    };
    // 25 from one sender: Sol reads 20, the other 5 are passed over without a credit.
    const flood = Array.from({ length: 25 }, (_, i) =>
      mail(`cccc${String(i).padStart(8, "0")}`, "List <list@flood.example>", `Issue ${i}`, "Newsletter"),
    );
    const one = await li.syncLeadInbox(a, { fetch: async () => flood, read, place: async () => null });
    expect(asked).toBe(20);
    const floods = await db.query<{ n: string }>(
      `select count(*) as n from design_lead_inbox_emails where business_id = $1 and reason = 'Too many emails from this sender today'`,
      [a],
    );
    expect(Number(floods[0]?.n)).toBe(5);
    expect(one.problem).toBeNull();

    // Today already at the floor of 60 reads: Sol stops, the email waits, and the page says why.
    await db.query(
      `insert into design_lead_inbox_emails (business_id, message_id, address, from_email, subject, outcome, sol_read)
       select $1, 'past' || g, $2, 'p' || g || '@people.example', 'Hi', 'skipped', true from generate_series(1, 40) g`,
      [a, BOX],
    );
    asked = 0;
    const next = [mail("dddd00000001", "Pat <pat@people.example>", "Quote?", "Can I get a quote?")];
    const two = await li.syncLeadInbox(a, { fetch: async () => next, read, place: async () => null });
    expect(asked).toBe(0);
    expect(two.waiting).toBe(1);
    expect(two.problem).toContain("Sol stopped reading for today");
    expect((await li.leadInboxOf(a)).stopped?.note).toContain("3 times your usual day");
    // A later check today reads nothing at all.
    await li.syncLeadInbox(a, { fetch: async () => next, read, place: async () => null });
    expect(asked).toBe(0);

    // The owner keeps him reading: the email is read.
    await li.keepReadingToday(a);
    expect((await li.leadInboxOf(a)).stopped).toBeNull();
    await li.syncLeadInbox(a, { fetch: async () => next, read, place: async () => null });
    expect(asked).toBe(1);
    // Pass over a sender puts it on the never-a-lead list.
    expect(await li.passOverSender(a, "list@flood.example")).toContain("list@flood.example");
  });

  it("says when it is switched off", async () => {
    await li.saveLeadInbox(a, { on: false, owner: A, address: BOX, label: null, giveTo: null, known: "skip" }, A);
    expect((await li.syncLeadInbox(a, { fetch: async () => [] })).problem).toMatch(/switched off/);
  });
});
