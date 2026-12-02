import { describe, expect, it } from "vitest";
import {
  cleanHubSpotKey,
  cleanHubSpotMap,
  dealFromHubSpot,
  engagementLine,
  fieldTargets,
  guessFields,
  guessStage,
  guessStageKey,
  hsDay,
  hubspotProgress,
  isOldOpen,
  oldDealsWords,
  oldMonthsWords,
  nextAfter,
  plainFromHtml,
  readAssociations,
  readPipelines,
  readProperties,
  readRecords,
  valueForField,
  type HsProperty,
} from "./hubspot-import";

const pipelinesRaw = {
  results: [
    {
      id: "default",
      label: "Sales Pipeline",
      displayOrder: 0,
      stages: [
        {
          id: "appointmentscheduled",
          label: "Appointment scheduled",
          displayOrder: 0,
          metadata: { isClosed: "false", probability: "0.2" },
        },
        { id: "123", label: "Quote sent", displayOrder: 1, metadata: { isClosed: "false", probability: "0.6" } },
        { id: "closedwon", label: "Closed won", displayOrder: 2, metadata: { isClosed: "true", probability: "1.0" } },
        { id: "closedlost", label: "Closed lost", displayOrder: 3, metadata: { isClosed: "true", probability: "0.0" } },
      ],
    },
    { id: "999", label: "Old", archived: true, stages: [] },
  ],
};

const propsRaw = {
  results: [
    { name: "dealname", label: "Deal name", type: "string", hubspotDefined: true },
    { name: "description", label: "Deal description", type: "string", hubspotDefined: true },
    { name: "system_size", label: "System Size (kW)", type: "number" },
    { name: "battery_model", label: "Battery model", type: "string" },
    { name: "nmi", label: "NMI", type: "string" },
    {
      name: "roof",
      label: "Roof type",
      type: "enumeration",
      options: [
        { value: "tin", label: "Tin" },
        { value: "tile", label: "Tile" },
      ],
    },
    { name: "export_limited", label: "Export limited", type: "bool" },
    { name: "secret", label: "Hidden", type: "string", hidden: true },
  ],
};

describe("the token", () => {
  it("takes a private app token and forgives paste slips", () => {
    expect(cleanHubSpotKey(" Bearer pat-test-not-a-real-token-for-tests ")).toBe("pat-test-not-a-real-token-for-tests");
    expect(cleanHubSpotKey('"pat-test-another-made-up-one-here"')).toBe("pat-test-another-made-up-one-here");
  });
  it("refuses anything else", () => {
    expect(cleanHubSpotKey("hapikey-123")).toBeNull();
    expect(cleanHubSpotKey("a made up key with spaces in it")).toBeNull();
    expect(cleanHubSpotKey("na1-ab12cd34-5678-90ef-test-service-key")).toBe("na1-ab12cd34-5678-90ef-test-service-key");
    expect(cleanHubSpotKey("pat-ap1-short")).toBeNull();
    expect(cleanHubSpotKey(42)).toBeNull();
  });
});

describe("reading HubSpot", () => {
  it("reads pipelines with their stages, leaving archived ones out", () => {
    const p = readPipelines(pipelinesRaw);
    expect(p).toHaveLength(1);
    expect(p[0].stages.map((s) => s.id)).toEqual(["appointmentscheduled", "123", "closedwon", "closedlost"]);
    expect(p[0].stages[2]).toMatchObject({ closed: true, probability: 1 });
  });
  it("offers the business's own properties first and only a few of HubSpot's", () => {
    const props = readProperties(propsRaw);
    expect(props.map((p) => p.name)).not.toContain("dealname");
    expect(props.map((p) => p.name)).not.toContain("secret");
    expect(props.at(-1)?.name).toBe("description");
    expect(props.find((p) => p.name === "roof")?.options).toHaveLength(2);
  });
  it("reads records, associations and the next page", () => {
    expect(readRecords({ results: [{ id: "5", properties: { a: "x", b: null, c: "" } }, { id: "bad" }] })).toEqual([
      { id: "5", properties: { a: "x" } },
    ]);
    const joined = readAssociations({ results: [{ from: { id: "5" }, to: [{ toObjectId: 7 }, { toObjectId: "8" }] }] });
    expect(joined.get("5")).toEqual(["7", "8"]);
    expect(nextAfter({ paging: { next: { after: "100" } } })).toBe("100");
    expect(nextAfter({ paging: { next: { after: "https://evil" } } })).toBeNull();
  });
});

describe("matching", () => {
  it("guesses each stage from whether it is closed and its name", () => {
    const [p] = readPipelines(pipelinesRaw);
    expect(p.stages.map(guessStage)).toEqual(["lead", "proposal", "won", "lost"]);
    expect(guessStage({ id: "x", label: "Install complete", closed: true, probability: 1 })).toBe("installed");
    expect(guessStage({ id: "x", label: "Installation scheduled", closed: false, probability: 0.9 })).toBe("scheduled");
    expect(guessStage({ id: "x", label: "Grid connection", closed: false, probability: 0.9 })).toBe("grid");
  });
  it("guesses fields by name, each property once", () => {
    const targets = fieldTargets(null);
    const guess = guessFields(targets, readProperties(propsRaw));
    expect(guess.systemSize).toBe("system_size");
    expect(guess.battery).toBe("battery_model");
    expect(guess.nmi).toBe("nmi");
    expect(guess.roofType).toBe("roof");
    expect(new Set(Object.values(guess)).size).toBe(Object.values(guess).length);
  });
  it("keeps only our stages and fields from the browser", () => {
    const targets = fieldTargets(null);
    const map = cleanHubSpotMap(
      {
        stages: { closedwon: "won", "123": "nonsense", "bad id!": "won", closedlost: "skip" },
        fields: { nmi: "nmi", made_up: "x", panel: "BAD-NAME" },
      },
      targets,
    );
    expect(map).toEqual({ stages: { closedwon: "won", closedlost: "skip" }, fields: { nmi: "nmi" }, oldMonths: 0 });
    expect(cleanHubSpotMap({ oldMonths: 12 }, targets).oldMonths).toBe(12);
    expect(cleanHubSpotMap({ oldMonths: 7 }, targets).oldMonths).toBe(0);
  });
  it("keeps a choice only when it is one of ours, and dates as days", () => {
    expect(valueForField({ key: "exportLimiting", label: "", kind: "select", options: ["No", "Yes"] }, "yes")).toBe("Yes");
    expect(valueForField({ key: "exportLimiting", label: "", kind: "select", options: ["No", "Yes"] }, "Maybe")).toBe("");
    expect(valueForField({ key: "solarVicRebate", label: "", kind: "money" }, "$1,400")).toBe("1400");
    expect(hsDay("2026-03-04T14:00:00.000Z")).toBe("2026-03-05");
    expect(hsDay("1772632800000")).toBe("2026-03-05");
  });
});

describe("one deal", () => {
  const props = readProperties(propsRaw);
  const pipelines = readPipelines(pipelinesRaw);
  const targets = fieldTargets(null);
  const map = {
    stages: { closedwon: "won", "123": "proposal", closedlost: "skip" } as const,
    fields: { systemSize: "system_size", roofType: "roof", nmi: "nmi", exportLimiting: "export_limited" },
  };
  const owners = [{ id: "77", email: "sam@sunrise.example", name: "Sam Seller" }];
  const deal = {
    id: "1001",
    properties: {
      dealname: "Jo Citizen - 6.6kW + battery",
      dealstage: "closedwon",
      pipeline: "default",
      amount: "15990.5",
      closedate: "2026-02-10T01:00:00Z",
      createdate: "2026-01-02T01:00:00Z",
      hubspot_owner_id: "77",
      system_size: "6.6",
      roof: "tile",
      nmi: "6305123456",
      export_limited: "true",
      battery_model: "Sigenergy 16",
      description: "<p>Wants it before winter</p>",
    },
  };
  const contact = {
    id: "5",
    properties: {
      firstname: "Jo",
      lastname: "Citizen",
      email: "JO@example.com",
      mobilephone: "0400 000 000",
      address: "1 Sample Street",
      city: "Glen Waverley",
      state: "VIC",
      zip: "3150",
    },
  };

  it("becomes a customer and a deal at the stage matched, with its fields", () => {
    const d = dealFromHubSpot(deal, contact, { map, targets, props, pipelines, owners })!;
    expect(d.customer).toMatchObject({ firstName: "Jo", lastName: "Citizen", email: "jo@example.com", phone: "0400 000 000" });
    expect(d.customer.address).toBe("1 Sample Street, Glen Waverley VIC 3150");
    expect(d.job).toMatchObject({ stage: "won", value: 15990.5, title: "Jo Citizen - 6.6kW + battery" });
    expect(d.job.details).toMatchObject({ systemSize: "6.6", roofType: "Tile", nmi: "6305123456", exportLimiting: "Yes" });
    expect(d.wonOn).toBe("2026-02-10");
    expect(d.owner).toBe("sam@sunrise.example");
    expect(d.note).toContain("Sales Pipeline → Closed won (now Won)");
    // Unmatched properties aren't lost: they are written in the note.
    expect(d.note).toContain("Battery model: Sigenergy 16");
    expect(d.note).toContain("Wants it before winter");
  });
  it("is left out at a stage left in HubSpot", () => {
    expect(
      dealFromHubSpot({ ...deal, properties: { ...deal.properties, dealstage: "closedlost" } }, contact, {
        map,
        targets,
        props,
        pipelines,
        owners,
      }),
    ).toBeNull();
  });
  it("brings an old deal still open in HubSpot in as Lost, and leaves recent and sold ones alone", () => {
    const today = new Date("2026-12-02T00:00:00Z");
    const open = { stages: { ...map.stages, open1: "proposal" as const }, fields: map.fields, oldMonths: 12 };
    const at = (dealstage: string, createdate: string, m = open) =>
      dealFromHubSpot({ ...deal, properties: { ...deal.properties, dealstage, createdate } }, contact, {
        map: m,
        targets,
        props,
        pipelines,
        owners,
        today,
      })!;
    const old = at("open1", "2021-03-01T00:00:00Z");
    expect(old.job.stage).toBe("lost");
    expect(old.note).toContain("made over 1 year ago, so it came in as Lost");
    expect(old.wonOn).toBeNull();
    // Made eleven months ago: still being sold.
    expect(at("open1", "2026-01-10T00:00:00Z").job.stage).toBe("proposal");
    // A sold deal is never touched, however old.
    expect(at("closedwon", "2020-01-01T00:00:00Z").job.stage).toBe("won");
    // Switched off, an old open deal keeps its stage.
    expect(at("open1", "2021-03-01T00:00:00Z", { ...open, oldMonths: 0 }).job.stage).toBe("proposal");
    expect(isOldOpen("lead", null, 12, today)).toBe(false);
    expect(oldMonthsWords(24)).toBe("2 years");
    expect(oldDealsWords(1, 12)).toMatch(/^1 open deal from HubSpot was made over 1 year ago/);
  });
  it("still comes across with no contact, named from the deal", () => {
    const d = dealFromHubSpot({ ...deal, properties: { ...deal.properties, dealstage: "123" } }, null, {
      map,
      targets,
      props,
      pipelines,
      owners,
    })!;
    expect(d.customer.firstName).toBe("Jo Citizen - 6.6kW + battery");
    expect(d.wonOn).toBeNull();
  });
  it("comes across at a stage the business added, inside the stage it sits in", () => {
    const own = [{ id: "st_0123456789abcdef", name: "New deal signed", base: "won" as const }];
    const mine = cleanHubSpotMap({ stages: { closedwon: own[0]!.id, x: "st_ffffffffffffffff" } }, targets, own);
    // Only the business's own stages are taken: an id it doesn't have is dropped.
    expect(mine.stages).toEqual({ closedwon: own[0]!.id });
    const d = dealFromHubSpot(deal, contact, { map: mine, targets, props, pipelines, owners, own })!;
    expect(d.job).toMatchObject({ stage: "won", subStage: own[0]!.id });
    expect(d.wonOn).toBe("2026-02-10");
    expect(d.note).toContain("(now New deal signed)");
  });
  it("guesses a HubSpot stage of the same name as one the business added or renamed", () => {
    const own = [{ id: "st_0123456789abcdef", name: "Rebirth", base: "lead" as const }];
    expect(guessStageKey({ id: "a", label: "rebirth", closed: false, probability: 0.1 }, own)).toBe(own[0]!.id);
    expect(guessStageKey({ id: "b", label: "Site visit", closed: false, probability: 0.2 }, own, { designed: "Site visit" })).toBe(
      "designed",
    );
    expect(guessStageKey({ id: "c", label: "Closed won", closed: true, probability: 1 }, own)).toBe("won");
  });
});

describe("engagements", () => {
  const owners = [{ id: "77", email: "sam@sunrise.example", name: "Sam" }];
  it("turns a note's HTML into words, dated and by its owner", () => {
    const line = engagementLine(
      "notes",
      {
        id: "1",
        properties: {
          hs_note_body: "<p>Rang &amp; left a message</p><ul><li>Bill $400</li></ul>",
          hs_timestamp: "2026-01-05T00:00:00Z",
          hubspot_owner_id: "77",
        },
      },
      owners,
    );
    expect(line).toEqual({
      kind: "note",
      text: "Rang & left a message\n• Bill $400",
      at: "2026-01-05T00:00:00.000Z",
      by: "sam@sunrise.example",
    });
  });
  it("writes an email as the deal's email lines read", () => {
    const line = engagementLine(
      "emails",
      {
        id: "2",
        properties: {
          hs_email_subject: "Your quote",
          hs_email_text: "Hi Jo",
          hs_email_direction: "EMAIL",
          hs_email_to_email: "jo@example.com",
          hs_timestamp: "2026-01-06T00:00:00Z",
        },
      },
      owners,
    );
    expect(line?.kind).toBe("email");
    expect(line?.text).toBe("Email to jo@example.com: Your quote\n\nHi Jo");
    expect(line?.by).toBe("hubspot");
  });
  it("gives a call its length and a meeting its title", () => {
    expect(
      engagementLine(
        "calls",
        { id: "3", properties: { hs_call_title: "Follow up", hs_call_duration: "185000", hs_timestamp: "2026-01-07T00:00:00Z" } },
        owners,
      )?.text,
    ).toBe("Follow up · 3 min");
    expect(
      engagementLine(
        "meetings",
        { id: "4", properties: { hs_meeting_title: "Site visit", hs_meeting_start_time: "2026-01-08T00:00:00Z" } },
        owners,
      ),
    ).toMatchObject({ kind: "note", text: "Meeting: Site visit" });
  });
  it("leaves out an empty or undated one", () => {
    expect(
      engagementLine("notes", { id: "1", properties: { hs_note_body: "<p></p>", hs_timestamp: "2026-01-05T00:00:00Z" } }, owners),
    ).toBeNull();
    expect(engagementLine("calls", { id: "1", properties: { hs_call_title: "x" } }, owners)).toBeNull();
  });
  it("reads plain words out of HTML", () => {
    expect(plainFromHtml("<div>a<br>b</div><script>x</script>&#8217;")).toBe("a\nb\n’");
  });
});

it("says how the run is going", () => {
  expect(hubspotProgress({ done: 5, total: 10, already: 1, failed: 1, skipped: 2 })).toBe(
    "5 of 10 deals in · 1 already here · 2 left in HubSpot · 1 couldn't come across",
  );
});

// A property not in the list keeps its raw value in a field.
it("keeps an unknown property's value as it is", () => {
  const unknown: HsProperty | undefined = undefined;
  expect(valueForField({ key: "nmi", label: "NMI", kind: "text" }, unknown ?? "6305")).toBe("6305");
});

import { fillEmpty, mergeTarget } from "./hubspot-import";

describe("one job, not two", () => {
  const pylon = { id: "j1", stage: "won" as const, wonOn: "2026-11-16", madeOn: "2026-11-20" };
  it("joins the customer's deal won near the HubSpot deal", () => {
    expect(mergeTarget([pylon], { wonOn: "2026-11-10", createdAt: "2026-10-01T00:00:00Z" })?.id).toBe("j1");
  });
  it("leaves a job years apart as a deal of its own", () => {
    expect(mergeTarget([pylon], { wonOn: "2024-03-01", createdAt: "2024-01-01T00:00:00Z" })).toBeNull();
  });
  it("never joins a lost deal, and picks the nearest", () => {
    const lost = { id: "j0", stage: "lost" as const, wonOn: null, madeOn: "2026-11-10" };
    const later = { id: "j2", stage: "lead" as const, wonOn: null, madeOn: "2027-01-20" };
    expect(mergeTarget([lost, pylon, later], { wonOn: null, createdAt: "2026-11-01T00:00:00Z" })?.id).toBe("j1");
    expect(mergeTarget([lost], { wonOn: null, createdAt: "2026-11-10T00:00:00Z" })).toBeNull();
  });
  it("fills only what is empty", () => {
    expect(fillEmpty({ battery: "Sigenergy", nmi: "" }, { battery: "Tesla", nmi: "6305", meter: "" })).toEqual({
      details: { battery: "Sigenergy", nmi: "6305" },
      filled: 1,
    });
  });
});

import { checkDeal, checkLines, checkWhy, siblingJoins, tallyChecks, type HsCheck } from "./hubspot-import";

describe("check first", () => {
  const about = { id: "1", customer: "Kim Example", contact: "501" };
  const pylon = { id: "j1", title: "Solar and battery", stage: "won" as const, wonOn: "2026-11-16", madeOn: "2026-11-20" };
  it("says a deal near the customer's own would join it, as the import does", () => {
    const c = checkDeal(about, { wonOn: "2026-11-10", createdAt: null }, [pylon], 0);
    expect(c).toMatchObject({ result: "join", into: { title: "Solar and battery", gapDays: 6 } });
  });
  it("flags a second deal with how far the nearest is", () => {
    const c = checkDeal(about, { wonOn: "2025-01-10", createdAt: null }, [pylon], 0);
    expect(c.result).toBe("second");
    expect(checkWhy(c)).toBe("Nearest here: Solar and battery, 675 days apart.");
    const lost = checkDeal(about, { wonOn: "2026-11-10", createdAt: null }, [{ ...pylon, stage: "lost" }], 0);
    expect(checkWhy(lost)).toBe("Every deal of theirs here is lost.");
  });
  it("flags a new customer who shares a name with one here", () => {
    const c = checkDeal(about, { wonOn: null, createdAt: "2026-10-01T00:00:00Z" }, null, 1);
    expect(c).toMatchObject({ result: "new", namesakes: 1, day: "2026-10-01" });
    expect(checkWhy(c)).toBe("A customer here has the same name.");
  });
  it("counts HubSpot deals of one contact that would become one deal", () => {
    const fresh = (id: string, contact: string | null, day: string | null): HsCheck => ({
      id,
      result: "new",
      customer: "x",
      contact,
      day,
      namesakes: 0,
    });
    const list = [
      fresh("1", "a", "2026-01-01"),
      fresh("2", "a", "2026-02-01"),
      fresh("3", "a", "2027-06-01"),
      fresh("4", "b", "2026-01-01"),
      fresh("5", null, "2026-01-01"),
    ];
    expect(siblingJoins(list)).toBe(1);
  });
  it("sums it up, marking what to look at", () => {
    const t = tallyChecks([
      checkDeal(about, { wonOn: "2026-11-10", createdAt: null }, [pylon], 0),
      checkDeal({ ...about, id: "2" }, { wonOn: "2024-01-10", createdAt: null }, [pylon], 0),
      checkDeal({ ...about, id: "3", contact: "9" }, { wonOn: null, createdAt: null }, null, 2),
      { id: "4", result: "skipped" },
    ]);
    expect(t).toMatchObject({ join: 1, second: 1, fresh: 1, namesakes: 1, skipped: 1 });
    const lines = checkLines(t);
    expect(lines[0]).toEqual({ words: "1 deal would join a deal already here (no second deal is made).", look: false });
    expect(lines.filter((l) => l.look)).toHaveLength(2);
    expect(checkLines(tallyChecks([]))[0].words).toBe("Nothing to bring in.");
  });
});
