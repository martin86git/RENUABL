/**
 * The quote that follows a roof design: what the system on the drawing costs
 * the business and what it would sell for, from that business's own price
 * lists, parts, installation rates and margin (`pricing.ts`).
 * Cost = hardware + installation + commission; price = cost + margin + GST,
 * less STCs. Pure, tested.
 *
 * Nothing is guessed. A product with no cost on file becomes a line marked
 * `missing` at $0, so the quote still adds up and says exactly what to fill in
 * rather than failing or inventing a figure. No inverter or battery is added
 * unless the design names one.
 */
import { cleanExisting, type ExistingSystem } from "./existing-system";
import { deemingYears, batteryFactor, taperedKwh, type RebateRates } from "../rebates";
import { cleanDesignShade, type DesignShade } from "./design-shade";
import { zoneRating } from "../zone-ratings";
import { controllerFor, makerName, makerOf, needsController } from "./makers";
import {
  GST,
  chargerCost,
  commissionLabel,
  commissionOf,
  commissionSet,
  componentCost,
  listed,
  marginBeforeSplit,
  marginFor,
  workspaceCatalogue,
  type CommissionRule,
  type ComponentKey,
  type Workspace,
} from "./pricing";
import { MAX_DESIGNS } from "./roof-design";

export const COST_GROUPS = [
  "Panels",
  "Inverters",
  "Battery",
  "EV charger",
  "Racking",
  "Electrical",
  "Switchboard",
  "Installation",
  "Commission",
  "Card fees",
] as const;
export type CostGroup = (typeof COST_GROUPS)[number];

export interface CostLine {
  group: CostGroup;
  label: string;
  /** Ex GST. */
  amount: number;
  /** How many, when the line is a count of one product. */
  qty?: number;
  /** The product's code, where the line is one product. */
  sku?: string;
  /** No cost is on file for it: the line is $0 until one is set. */
  missing?: boolean;
  /** Watts the line is priced by (the solar installation, at so many cents a watt): its rate can be typed over (`LineEdit.rate`). */
  watts?: number;
  /**
   * A cost that sometimes applies (as Primero's): decided on each job, outside the price until included (`LineEdit.on`),
   * and nothing is published until it is included or left out (`undecidedLines`).
   */
  confirm?: true;
}

/** What the quote needs to know about the home that the drawing doesn't show. */
export interface QuoteForm {
  phase: "single" | "three";
  roof: "tile" | "tin" | "flat";
  storeys: "single" | "double";
  postcode: string;
  /** The Solar Victoria rebate is put on this quote (and so on its proposal): always subject to eligibility and approval. */
  solarVicRebate?: boolean;
  /** The Solar Victoria interest-free loan too. It goes with the rebate, never without it. */
  solarVicLoan?: boolean;
  /** The roof's pitch in degrees, one figure for the home (1 Nov 2026, Martin, as Primero's): new panels and traced faces start at it. */
  pitch?: number;
  /** A person has set the pitch for this home: until then the designer asks for it. */
  pitchSet?: boolean;
  /**
   * The pitches of the home's other roofs (3 Nov 2026, Martin: a house and its garage at different angles), after the
   * main one (`pitch`): each a roof new panels can be laid at, chosen on the designer's pitch mark. Up to `MAX_ROOFS` - 1.
   */
  pitches?: number[];
  /** The system the home already has (`existing-system.ts`): the home's, the same on every design of the roof. */
  existing?: ExistingSystem;
}

/** The most roofs a home's pitch mark holds, the main one included. */
export const MAX_ROOFS = 4;

/** The system on the drawing. */
export interface SystemSpec {
  panels: number;
  panel: { sku: string; name: string; watts: number; short: number };
  inverters: { sku: string; name: string }[];
  /** `backup`: wired for blackouts, which adds the backup wiring to the installation. */
  battery: { sku: string; name: string; kwh: number; qty: number; backup?: boolean } | null;
  /** The EV charger the design names (5 Nov 2026), priced from the lists with its installation. Left out with none. */
  charger?: { sku: string; name: string; kw: number } | null;
  /** Separate arrays on the roof, counted from the drawing. */
  arrays: number;
  /** Panels drawn at a tilt, and the steepest of them: on a flat roof they are taken to be on tilt frames. */
  tiltedPanels: number;
  tiltDegrees: number;
}

export interface Costing {
  panels: number;
  pvKw: number;
  batteryKwh: number;
  lines: CostLine[];
  hardware: number;
  install: number;
  commission: number;
  /**
   * How the commission was worked out, with the sizes it went by, so a quote's totals can work it out again from a
   * margin typed over (`quoteTotals`). Absent when no commission is set.
   */
  commissionRule?: { rule: CommissionRule; pvKw: number; batteryKwh: number };
  /** Ex GST. */
  cost: number;
  /** The business's own margin: for a commission that is a share of the margin, what is left after the split. */
  margin: number;
  priceExGst: number;
  priceIncGst: number;
  /** How many lines have no cost on file. */
  missing: number;
}

/** Rail comes in these lengths, with this much spare allowed for. */
const RAIL = { lengthM: 4.8, perPanelExtraM: 0.1, spare: 1.05 } as const;

/** One line of the racking a design takes, by rule: its part's key, the quote's words, how many, and plain words. */
export interface RackingLine {
  key: "rail" | "splice" | "tinKit" | "tileKit" | "kliplok" | "tiltLow" | "tiltHigh";
  label: string;
  qty: number;
  /** The part in plain words, for the job card. */
  name: string;
}

/**
 * The racking a design takes (24 Nov 2026, Martin: the job card's racking section): two rails under each portrait
 * panel, its width and a little more, with some spare, in 4.8 m lengths; a roof kit a 2 kW; on a flat roof Kliplok
 * interfaces and tilt kits for tilted panels. The quote prices the same lines.
 */
export function rackingOf(spec: SystemSpec, form: QuoteForm): RackingLine[] {
  const panels = Math.max(0, Math.round(spec.panels));
  if (!panels) return [];
  const pvKw = Math.round(panels * spec.panel.watts) / 1000;
  const arrays = Math.max(1, Math.round(spec.arrays));
  const kits = Math.ceil(pvKw / 2);
  const railLengths = Math.ceil((panels * (spec.panel.short + RAIL.perPanelExtraM) * 2 * RAIL.spare) / RAIL.lengthM);
  const out: RackingLine[] = [
    {
      key: "rail",
      label: `Rails (${railLengths} lengths for ${panels} panels)`,
      qty: railLengths,
      name: `Rail (${RAIL.lengthM} m lengths)`,
    },
    { key: "splice", label: `Rail splices (${railLengths})`, qty: railLengths, name: "Rail splices" },
  ];
  if (form.roof === "flat") {
    out.push({ key: "tinKit", label: `Roof kits (tin, ${kits})`, qty: kits, name: "Tin roof kits" });
    const klip = panels * 2 + arrays * 2;
    out.push({ key: "kliplok", label: `Kliplok interfaces (${klip})`, qty: klip, name: "Kliplok interfaces" });
  } else {
    const tin = form.roof === "tin";
    out.push({
      key: tin ? "tinKit" : "tileKit",
      label: `Roof kits (${form.roof}, ${kits})`,
      qty: kits,
      name: tin ? "Tin roof kits" : "Tile roof kits",
    });
  }
  const tilted = form.roof === "flat" ? Math.min(panels, Math.max(0, Math.round(spec.tiltedPanels))) : 0;
  if (tilted) {
    const low = spec.tiltDegrees <= 15;
    const tiltKits = Math.ceil((tilted * spec.panel.watts) / 2000);
    const range = low ? "10 to 15" : "15 to 30";
    out.push({
      key: low ? "tiltLow" : "tiltHigh",
      label: `Tilt kits, ${range} degrees (${tiltKits} for ${tilted} tilted panels)`,
      qty: tiltKits,
      name: `Tilt kits, ${range}°`,
    });
  }
  return out;
}

export function costSystem(spec: SystemSpec, form: QuoteForm, workspace: Workspace): Costing {
  const panels = Math.max(0, Math.round(spec.panels));
  const pvKw = Math.round(panels * spec.panel.watts) / 1000;
  const three = form.phase === "three";
  const batteryQty = spec.battery ? Math.max(1, Math.round(spec.battery.qty)) : 0;
  const batteryKwh = spec.battery ? Math.round(spec.battery.kwh * batteryQty * 10) / 10 : 0;
  const arrays = Math.max(1, Math.round(spec.arrays));
  const lines: CostLine[] = [];

  /** A line for so many of one product from the price lists. */
  const product = (group: CostGroup, sku: string, name: string, qty: number) => {
    const each = listed(workspace, sku)?.cost ?? null;
    lines.push({
      group,
      label: qty > 1 || group === "Panels" ? `${qty} × ${name}` : name,
      qty,
      sku,
      amount: qty * (each ?? 0),
      ...(each === null ? { missing: true } : {}),
    });
  };
  /** A line for so many of one of the parts set in the settings. */
  const part = (group: CostGroup, key: ComponentKey, label: string, qty: number) => {
    const each = componentCost(workspace, key);
    lines.push({
      group,
      label,
      qty,
      sku: workspace.components[key].sku || undefined,
      amount: qty * (each ?? 0),
      ...(each === null ? { missing: true } : {}),
    });
  };

  if (panels) product("Panels", spec.panel.sku, spec.panel.name, panels);
  for (const inverter of spec.inverters) product("Inverters", inverter.sku, inverter.name, 1);
  if (spec.battery) product("Battery", spec.battery.sku, spec.battery.name, batteryQty);
  // A battery needs its maker's controller unless the design has one (10 Nov 2026, Martin: a Sigenergy battery sold
  // alone was quoted without its controller): the smallest of its maker's on the lists for the home's phase, else a
  // line marked missing, so nothing goes out priced without it.
  if (spec.battery && needsController(spec.battery, spec.inverters)) {
    const controller = controllerFor(spec.battery, workspaceCatalogue(workspace).inverters ?? [], form.phase);
    if (controller) product("Inverters", controller.sku, `${controller.name} (for the battery)`, 1);
    else
      lines.push({
        group: "Inverters",
        label: `${makerName(makerOf(spec.battery.name))} controller for the battery: add one to your price lists`,
        amount: 0,
        missing: true,
      });
  }
  // The EV charger the design names: its cost from the lists (`chargerCost`), and its installation at the business's rate.
  if (spec.charger) {
    const each = chargerCost(workspace, spec.charger.sku);
    lines.push({
      group: "EV charger",
      label: spec.charger.name,
      qty: 1,
      sku: spec.charger.sku,
      amount: each ?? 0,
      ...(each === null ? { missing: true } : {}),
    });
  }

  if (panels) {
    // Racking: two rails under each portrait panel, its width and a little more, with some spare; kits per 2 kW.
    for (const r of rackingOf(spec, form)) part("Racking", r.key, r.label, r.qty);
    part("Electrical", three ? "meter3ph" : "meter1ph", "Smart meter", 1);
    part("Electrical", "mc4", "MC4 connectors", 1);
    part("Electrical", three ? "isolator3ph" : "isolator1ph", "AC isolator", 1);
    lines.push({ group: "Electrical", label: "Cable, conduit, labels and sundries (allowance)", amount: workspace.settings.sundries });

    const r = workspace.install;
    const install = (label: string, amount: number, qty?: number) =>
      lines.push({ group: "Installation", label, amount, ...(qty ? { qty } : {}) });
    lines.push({
      group: "Installation",
      label: `Solar installation: ${pvKw} kW at ${centsWords(r.pvPerWatt)}c a watt`,
      amount: pvKw * 1000 * r.pvPerWatt,
      watts: Math.round(pvKw * 1000),
    });
    if (form.storeys === "double") install("Double storey", r.doubleStorey);
    install(
      arrays > 2 ? `Split arrays: ${arrays} on the roof, ${arrays - 2} more than the 2 allowed for` : `Arrays: ${arrays} on the roof`,
      Math.max(0, arrays - 2) * r.extraArray,
    );
    const tilted = form.roof === "flat" ? Math.min(panels, Math.max(0, Math.round(spec.tiltedPanels))) : 0;
    if (tilted) install(`Tilt frames: ${tilted} panels`, tilted * r.tiltPerPanel, tilted);
    if (three) install("Three-phase installation", r.threePhase);
    if (spec.inverters.length > 1)
      install(`Additional inverter installation (${spec.inverters.length - 1})`, (spec.inverters.length - 1) * r.extraInverter);
    if (spec.battery) install("Battery installation", r.battery);
    if (spec.battery?.backup) install("Backup circuits for blackouts", r.backup);
    if (r.inspection) install("Electrical inspection", r.inspection);
    if (r.smartMeter) install("Smart meter installation", r.smartMeter);
    if (r.fallProtection) install("Fall protection", r.fallProtection);
    // Costs that sometimes apply, decided on each job (as Primero's): the switchboard on every quote, the rest with a battery.
    const decide = (group: CostGroup, label: string, amount: number, qty?: number) =>
      lines.push({ group, label, amount, confirm: true, ...(qty ? { qty } : {}) });
    decide("Switchboard", "Switchboard upgrade", r.switchboardUpgrade ?? 1000);
    // RCBOs are counted (19 Nov 2026, Martin: Sol should ask how many): one to start, priced each.
    decide("Switchboard", "RCBO", r.rcbo ?? 100, 1);
    if (spec.battery) {
      decide("Battery", "Protective bollard", r.bollard ?? 220);
      decide("Battery", "Fireproofing (sheeting)", r.fireSheeting ?? 200);
      decide("Battery", "Shade awning", r.sunshade ?? 220);
    }
  }

  // The charger's fitting is installation (so it is the installer's on their invoice), with or without panels.
  if (spec.charger) lines.push({ group: "Installation", label: "EV charger installation", amount: workspace.install.evCharger ?? 1000 });

  // The margin by the business's rules: for a commission that is a share of the margin, the margin before the split.
  const ruleMargin = panels ? marginFor(pvKw, batteryKwh, workspace.settings.margin) : 0;
  const rule = workspace.settings.commission;
  const paysCommission = panels > 0 && commissionSet(rule);
  const commission = paysCommission ? commissionOf(rule, pvKw, batteryKwh, ruleMargin) : 0;
  if (paysCommission) lines.push({ group: "Commission", label: commissionLabel(rule), amount: commission });

  const rounded = lines.map((l) => ({ ...l, amount: Math.round(l.amount * 100) / 100 }));
  // A cost decided on each job stays outside the totals until it is included (`editedLines` puts it in).
  const sum = (groups: readonly CostGroup[]) =>
    Math.round(rounded.filter((l) => groups.includes(l.group) && !l.confirm).reduce((s, l) => s + l.amount, 0));
  const hardware = sum(["Panels", "Inverters", "Battery", "EV charger", "Racking", "Electrical"]);
  const install = sum(["Switchboard", "Installation"]);
  // A share of the margin comes out of it, so the price is as it would be without commission; any other is added.
  const margin = rule.mode === "margin" ? ruleMargin - commission : ruleMargin;
  // Card payment fees recovered through the price (as Pylon's Administration line): the share of the fee on the price
  // the line itself makes, so it holds on what the customer pays: x = r × (cost + margin + x).
  const recover = panels ? cardRecoverShare(workspace.settings.cardRecover) : 0;
  const cardFees = recover ? Math.round(((hardware + install + commission + margin) * recover) / (1 - recover)) : 0;
  if (cardFees) rounded.push({ group: "Card fees", label: `Card payment fees (${percentWords(recover)} recovered)`, amount: cardFees });
  const cost = hardware + install + commission + cardFees;
  const priceExGst = cost + margin;
  return {
    panels,
    pvKw,
    batteryKwh,
    lines: rounded,
    hardware,
    install,
    commission,
    ...(paysCommission ? { commissionRule: { rule, pvKw, batteryKwh } } : {}),
    cost,
    margin,
    priceExGst,
    priceIncGst: Math.round(priceExGst * (1 + GST)),
    missing: rounded.filter((l) => l.missing).length,
  };
}

/** The card fee share recovered, held to what RENUABL charges. */
export const cardRecoverShare = (r: number | undefined) =>
  typeof r === "number" && Number.isFinite(r) ? Math.min(0.025, Math.max(0, r)) : 0;
const percentWords = (r: number) => `${Math.round(r * 10000) / 100}%`;

/** A quote line changed by hand: a quantity or a cost typed over the worked-out one, or the line taken out. */
export interface LineEdit {
  amount?: number;
  /** How many, typed over the worked-out count: the line is priced again at its cost each, unless a cost is typed too. */
  qty?: number;
  /**
   * The cost of one, typed over a counted line (21 Nov 2026, Martin: "the current price field should be for the single
   * unit qty. then the total should be the qty x by the unit price"): the line is that times how many, so it follows
   * the count as the design changes. An `amount` typed before this (a whole line's cost) still wins.
   */
  each?: number;
  removed?: boolean;
  /** A cost decided on each job (`CostLine.confirm`), included. Left out is `removed`. */
  on?: boolean;
  /**
   * Decided for this design alone (19 Nov 2026, Martin: two versions, "one version thats bare, and one version that has
   * all the extras"): the decision isn't shared with the roof's other designs (`withHomeOf`).
   */
  own?: boolean;
  /**
   * A rate typed over a line priced by the watt (`CostLine.watts`), in dollars a watt (18 Nov 2026, Martin: the solar
   * installation's 30c a watt must be clearly editable): the line is priced again at it, unless a cost is typed too.
   */
  rate?: number;
  /**
   * The `amount` is the whole line's cost on a line with no count (22 Nov 2026), so it is the same on every design and is
   * shared with the roof's other designs (`withHomeOf`). An `amount` without it is a whole line's cost typed on a counted
   * line before costs were typed each, which belongs to that design's count alone.
   */
  whole?: boolean;
  /** A line of the business's own, added by hand (kept under an `addedKey`): its name and group. Its `amount` is the cost each. */
  label?: string;
  group?: CostGroup;
}

/**
 * Where the margin typed over the worked-out one is kept in a quote's edits (15 Nov 2026, Martin: "I need the ability to
 * edit the margin"): `{ amount }`, in dollars ex GST. Line keys always hold a "|", so it can't be taken for a line.
 */
export const MARGIN_KEY = "margin";

/** Lines of the business's own (15 Nov 2026, Martin: "the ability to add additional line items"), kept in a quote's edits. */
export const ADDED_PREFIX = "added|";
export const MAX_ADDED_LINES = 20;
export const MAX_ADDED_LABEL = 80;
export const isAddedKey = (key: string) => key.startsWith(ADDED_PREFIX);
export function addedKey(): string {
  return `${ADDED_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** The lines added by hand, as quote lines: the cost each times how many. */
export function addedLines(edits: Record<string, LineEdit>): (CostLine & { key: string })[] {
  return Object.entries(edits)
    .filter(([key, e]) => isAddedKey(key) && e.label !== undefined)
    .map(([key, e]) => {
      const qty = e.qty ?? 1;
      return {
        key,
        group: e.group ?? "Installation",
        label: e.label || "New line",
        qty,
        amount: Math.round((e.amount ?? 0) * qty * 100) / 100,
      };
    });
}

/** The margin as it stands: typed over by hand, else the worked-out one. */
export function marginOf(costing: Pick<Costing, "margin">, edits: Record<string, LineEdit>): number {
  const typed = edits[MARGIN_KEY]?.amount;
  return typed === undefined ? costing.margin : typed;
}

/** A quote's totals with every hand change: the lines changed, those added, and the margin typed over. */
export function quoteTotals(costing: Costing, edits: Record<string, LineEdit>) {
  let lines = editedLines(costing.lines, edits);
  let margin = marginOf(costing, edits);
  // The commission worked out again from the margin as it stands (a hurdle met or missed, a share of more or less),
  // unless its cost was typed over. A margin typed over is the business's own, after any split.
  const worked = costing.commissionRule;
  const own = costing.lines.find((l) => l.group === "Commission");
  if (worked && own) {
    const { rule, pvKw, batteryKwh } = worked;
    const split = rule.mode === "margin";
    const typed = edits[MARGIN_KEY]?.amount;
    const gross = typed === undefined ? costing.margin + (split ? costing.commission : 0) : marginBeforeSplit(rule, typed);
    const edit = editOf(edits, own);
    const at = lines.findIndex((l) => l.group === "Commission" && l.label === own.label);
    if (at >= 0 && edit?.amount === undefined && edit?.each === undefined) {
      lines = lines.map((l, i) => (i === at ? { ...l, amount: commissionOf(rule, pvKw, batteryKwh, gross) } : l));
    }
    if (split && typed === undefined) margin = gross - (at >= 0 ? lines[at].amount : 0);
  }
  const touched = Object.keys(edits).length > 0;
  const totals = touched ? repriced({ margin }, lines) : costing;
  return { lines, margin, cost: totals.cost, priceExGst: totals.priceExGst, priceIncGst: totals.priceIncGst };
}

/** The most a quantity typed over a line may be. */
export const MAX_LINE_QTY = 999;

/** One design's quote: what was asked about the home, and the lines changed by hand (by `lineKey`). */
export interface QuoteFields {
  form: QuoteForm;
  edits: Record<string, LineEdit>;
  /** The design's shade from its last reading in the designer (`design-shade.ts`), carried to its proposal. */
  shade?: DesignShade;
  /** This design takes the home's existing system off (it replaces it): then nothing of it is counted. Kept otherwise. */
  existingOut?: boolean;
}

/**
 * A line's name with its figures taken out, so an edit made to "Rails (23 lengths for 42 panels)" still belongs
 * to that line once the design has grown and it reads "(25 lengths for 46 panels)".
 */
/** The most a rate typed over a line priced by the watt may be, dollars a watt. */
export const MAX_RATE_PER_WATT = 5;

/** Dollars a watt as cents, as a label says them: 0.3 → "30", 0.325 → "32.5". */
export function centsWords(perWatt: number): string {
  return String(Math.round(perWatt * 1000) / 10);
}

export function lineKey(line: Pick<CostLine, "group" | "label">): string {
  // An inverter's name keeps its figures: they are its model ("15kW … 3MPPT"), not a count, and two inverters of one
  // family on a design are two lines (21 Nov 2026: taking one out of the quote took both). Only a count in front goes.
  if (line.group === "Inverters") return `${line.group}|${line.label.replace(/^\d+ × /, "# × ")}`.slice(0, 160);
  return legacyLineKey(line);
}

/** A line's key as it was before inverters kept their figures: edits kept under it are still read (`editOf`). */
export function legacyLineKey(line: Pick<CostLine, "group" | "label">): string {
  return `${line.group}|${line.label.replace(/[\d.,]+/g, "#")}`.slice(0, 160);
}

/** The hand change kept for a line: under its key, else under the key it had before. */
export function editOf(edits: Record<string, LineEdit>, line: Pick<CostLine, "group" | "label">): LineEdit | undefined {
  return edits[lineKey(line)] ?? edits[legacyLineKey(line)];
}

/**
 * Edits with one kept under a line's older key moved to the line's own key, and to each other line that shared it, so
 * the next change to this line is its own. The edits as given when there is nothing to move.
 */
export function withOwnKey(
  edits: Record<string, LineEdit>,
  line: Pick<CostLine, "group" | "label">,
  lines: readonly Pick<CostLine, "group" | "label">[],
): Record<string, LineEdit> {
  const old = legacyLineKey(line);
  if (old === lineKey(line) || !edits[old]) return edits;
  const next = { ...edits };
  for (const l of [line, ...lines]) if (legacyLineKey(l) === old && !next[lineKey(l)]) next[lineKey(l)] = next[old]!;
  delete next[old];
  return next;
}

/** The lines as they stand: the worked-out ones with any hand changes laid over them, and those taken out left out. */
export function editedLines(lines: readonly CostLine[], edits: Record<string, LineEdit>): CostLine[] {
  const worked = lines
    .filter((l) => !editOf(edits, l)?.removed && (!l.confirm || editOf(edits, l)?.on))
    .map((l) => {
      const edit = editOf(edits, l);
      let line = l;
      // A quantity typed over a counted line prices it again at its cost each (a line with no cost on file stays at $0).
      if (edit?.qty !== undefined && l.qty !== undefined) {
        const each = l.qty > 0 ? l.amount / l.qty : 0;
        line = { ...line, qty: edit.qty, amount: Math.round(each * edit.qty * 100) / 100 };
      }
      // A rate typed over a line priced by the watt prices it again, and says the new rate.
      if (edit?.rate !== undefined && l.watts) {
        line = {
          ...line,
          amount: Math.round(l.watts * edit.rate * 100) / 100,
          label: l.label.replace(/at [\d.]+c a watt/, `at ${centsWords(edit.rate)}c a watt`),
        };
      }
      // A cost each typed over a counted line: that times how many there are now.
      if (edit?.each !== undefined && line.qty !== undefined)
        line = { ...line, amount: Math.round(edit.each * line.qty * 100) / 100, missing: undefined };
      // A cost typed over a line settles it, and wins over the quantity's.
      return edit?.amount === undefined ? line : { ...line, amount: edit.amount, missing: undefined };
    });
  return [...worked, ...addedLines(edits).map((l) => ({ group: l.group, label: l.label, qty: l.qty, amount: l.amount }))];
}

/** The costs decided on each job (`costSystem`'s `decide`), as group and label. They are about the home, not one design. */
export const DECIDED_LINES: readonly (readonly [CostGroup, string])[] = [
  ["Switchboard", "Switchboard upgrade"],
  ["Switchboard", "RCBO"],
  ["Battery", "Protective bollard"],
  ["Battery", "Fireproofing (sheeting)"],
  ["Battery", "Shade awning"],
];
const DECIDED_KEYS = DECIDED_LINES.map(([group, label]) => lineKey({ group, label }));

/**
 * The cost typed on a line that holds for the same product on every design (22 Nov 2026, Martin: "when I have applied
 * prices to one design it should apply those same prices to the same product line items to each other design"): the cost
 * each, a rate a watt, a whole line's cost on a line with no count, or a line left at $0. Null when there is none to share.
 */
export function sharedCost(edit: LineEdit | undefined): Pick<LineEdit, "amount" | "each" | "rate" | "whole"> | null {
  if (!edit || edit.removed || edit.own) return null;
  const cost: Pick<LineEdit, "amount" | "each" | "rate" | "whole"> = {};
  if (edit.each !== undefined) cost.each = edit.each;
  if (edit.rate !== undefined) cost.rate = edit.rate;
  if (edit.amount !== undefined && (edit.whole || edit.amount === 0)) {
    cost.amount = edit.amount;
    if (edit.whole) cost.whole = true;
  }
  return Object.keys(cost).length ? cost : null;
}

/**
 * One quote given the home of another (8 Nov 2026, Martin: phase, storeys and the roof, and the costs decided on each job,
 * are the home's, set once for every design on the roof; deciding them on one left the others' proposals blocked): the
 * form, and the decision on each cost decided on each job, taken from `from`; its own hand changes to other lines kept.
 */
export function withHomeOf(from: QuoteFields, to: QuoteFields): QuoteFields {
  const edits = { ...to.edits };
  for (const key of DECIDED_KEYS) {
    // A decision made for one design alone stays with it, and isn't handed to the others.
    if (edits[key]?.own || from.edits[key]?.own) continue;
    if (from.edits[key]) edits[key] = from.edits[key];
    else delete edits[key];
  }
  // Prices typed on one design hold for the same lines on the others (22 Nov 2026): the cost replaces theirs, while their
  // own count, a line taken out, or a cost set for that design alone stays.
  for (const [key, edit] of Object.entries(from.edits)) {
    if (key === MARGIN_KEY || isAddedKey(key) || DECIDED_KEYS.includes(key)) continue;
    const cost = sharedCost(edit);
    const mine = edits[key];
    if (!cost || mine?.removed || mine?.own) continue;
    const rest: LineEdit = { ...mine };
    delete rest.amount;
    delete rest.each;
    delete rest.rate;
    delete rest.whole;
    edits[key] = { ...rest, ...cost };
  }
  // A design's shade is its own panels', never the home's.
  // Whether a design keeps the home's existing system or takes it off is that design's own.
  return { form: { ...from.form }, edits, ...(to.shade ? { shade: to.shade } : {}), ...(to.existingOut ? { existingOut: true } : {}) };
}

/** Every design's quote given the home of the one at `from` (the one being worked on). */
export function sharedHome(quotes: readonly QuoteFields[], from: number): QuoteFields[] {
  const source = quotes[from] ?? quotes[0];
  return source ? quotes.map((q, i) => (i === from ? q : withHomeOf(source, q))) : [...quotes];
}

/** The costs decided on each job that haven't been included or left out yet: nothing is published while there are any. */
export function undecidedLines(lines: readonly CostLine[], edits: Record<string, LineEdit>): CostLine[] {
  return lines.filter((l) => l.confirm && !editOf(edits, l)?.on && !editOf(edits, l)?.removed);
}

/**
 * The costs a quote carries that sometimes apply, and the words a proposal names them by when they are left out
 * (as Primero's): "Not included in this price, but they may apply" (`VARIATIONS_NOTE`).
 */
export const VARIATIONS: [line: RegExp, words: string][] = [
  [/^Switchboard upgrade/i, "Switchboard upgrade"],
  [/^RCBO/i, "RCBO switches"],
  [/^Shade awning/i, "Shade awning"],
  [/^Protective bollard/i, "Protective bollards"],
  [/^Fireproofing/i, "Fire sheeting"],
];

/** The costs decided on each job that were left out, in the customer's words: what a proposal says may apply. */
export function variationsOf(lines: readonly CostLine[], edits: Record<string, LineEdit>): string[] {
  const out = lines.filter((l) => l.confirm && editOf(edits, l)?.removed);
  return VARIATIONS.filter(([line]) => out.some((l) => line.test(l.label))).map(([, words]) => words);
}

/**
 * The costs decided on each job that were included, in the customer's words (19 Nov 2026, Martin: "add ons should
 * contain… battery bollard, battery fire sheeting, switchboard upgrades, RCBO's… if these are selected in the designer
 * builder they should appear… these aren't components a customer would self select"): shown in the configurator's
 * Add-ons as included, never switched by the customer. RCBOs say how many.
 */
export function includedExtrasOf(lines: readonly CostLine[], edits: Record<string, LineEdit>): string[] {
  const kept = lines.filter((l) => l.confirm && editOf(edits, l)?.on && !editOf(edits, l)?.removed);
  return VARIATIONS.flatMap(([line, words]) => {
    const l = kept.find((x) => line.test(x.label));
    if (!l) return [];
    const qty = editOf(edits, l)?.qty ?? l.qty;
    return [/^RCBO/i.test(l.label) && qty && qty > 1 ? `${words} (${qty})` : words];
  });
}

export const VARIATIONS_NOTE =
  "Not included in this price, but they may apply. Whether they do is found at the site inspection, and any that do would be a variation to this proposal, agreed with you first.";

/**
 * A costing's totals for lines changed by hand: the cost is what the lines now come to, the margin is as it was
 * (it goes by the system's size, not by what things cost), and the price follows.
 */
export function repriced(costing: Pick<Costing, "margin">, lines: readonly CostLine[]) {
  const cost = Math.round(lines.reduce((sum, l) => sum + l.amount, 0));
  const priceExGst = cost + costing.margin;
  return { cost, priceExGst, priceIncGst: Math.round(priceExGst * (1 + GST)) };
}

/** Melbourne's zone, used when a postcode isn't known. */
const DEFAULT_ZONE_RATING = 1.185;

/** The STCs a system creates, in dollars at the business's own price per certificate. */
export function stcValue(
  system: { pvKw: number; batteryKwh: number },
  postcode: string | null,
  date: string,
  rates: RebateRates,
  stcPrice: number,
): number {
  return stcSplit(system, postcode, date, rates, stcPrice).total;
}

/** The STCs split into the panels' (STC) and the battery's (BSTC), each its certificates and dollars; the two add up to `total`. */
export interface StcSplit {
  solar: { certificates: number; value: number };
  battery: { certificates: number; value: number };
  total: number;
}

export function stcSplit(
  system: { pvKw: number; batteryKwh: number },
  postcode: string | null,
  date: string,
  rates: RebateRates,
  stcPrice: number,
): StcSplit {
  const rating = (postcode && zoneRating(postcode)?.rating) || DEFAULT_ZONE_RATING;
  const solar = Math.floor(system.pvKw * rating * deemingYears(date, rates));
  const battery = Math.floor(taperedKwh(system.batteryKwh, rates) * batteryFactor(date, rates));
  const total = Math.round((solar + battery) * stcPrice);
  const solarValue = Math.round(solar * stcPrice);
  return {
    solar: { certificates: solar, value: solarValue },
    battery: { certificates: battery, value: total - solarValue },
    total,
  };
}

// ---------------------------------------------------------------------------
// Solar Victoria: the rebate and the interest-free loan, when the business puts them on a quote
// ---------------------------------------------------------------------------

export interface SolarVic {
  /** Taken off the price, if Solar Victoria approves it. */
  rebate: number;
  /** Paid back over `loanMonths` with no interest, if approved. It lowers what is paid up front, not the price. 0 without the loan. */
  loan: number;
  loanMonths: number;
  /** A month, while the loan is paid back. 0 without the loan. */
  monthly: number;
  /** The price after STCs and the rebate. */
  afterRebate: number;
  /** What is paid up front: after the rebate, less the loan. */
  upfront: number;
}

/** Victorian postcodes: 3000 to 3999, and the 8000s. */
const inVictoria = (postcode: string) => /^[38]\d{3}$/.test(postcode);

/**
 * The Solar Victoria rebate (and loan) on a quote, when the business has
 * switched it on: for a Victorian home getting solar panels, the rebate is
 * the lesser of the most Solar Victoria gives and its share of the price
 * after STCs, and the loan is up to the same again. Null when it is switched
 * off, the home isn't in Victoria, there are no panels, or Solar Victoria
 * isn't offering one. Only ever an "if approved" figure: see `solarVicNote`.
 */
export function solarVicFor(form: QuoteForm, panels: number, priceIncGst: number, stc: number, rates: RebateRates): SolarVic | null {
  const sv = rates.solarVictoria;
  if (!form.solarVicRebate || !inVictoria(form.postcode) || panels <= 0 || sv.pvRebateMax <= 0) return null;
  const afterStc = priceIncGst - stc;
  const rebate = Math.round(Math.min(sv.pvRebateMax, Math.max(0, afterStc * sv.pvRebateShare)));
  if (rebate <= 0) return null;
  const loan = form.solarVicLoan ? Math.min(sv.pvLoanMax, rebate) : 0;
  const afterRebate = afterStc - rebate;
  return {
    rebate,
    loan,
    loanMonths: sv.loanMonths,
    monthly: loan ? Math.round((loan / sv.loanMonths) * 100) / 100 : 0,
    afterRebate,
    upfront: afterRebate - loan,
  };
}

/** Whether the Solar Victoria toggles can do anything for this quote, and if not, why, in words for the screen. */
export function solarVicBar(form: QuoteForm, panels: number, rates: RebateRates): string | null {
  if (!inVictoria(form.postcode)) return "Solar Victoria is for homes in Victoria: this address isn't one.";
  if (rates.solarVictoria.pvRebateMax <= 0) return "Solar Victoria isn't offering a solar panel rebate at the moment.";
  if (panels <= 0) return "The rebate is for solar panels: put panels on the roof first.";
  return null;
}

/**
 * What must always be said beside a Solar Victoria figure, on the quote and
 * on the proposal: it depends on eligibility and approval, and what the
 * price is without it.
 */
export function solarVicNote(sv: Pick<SolarVic, "loan" | "rebate" | "afterRebate">): string {
  const both = sv.loan > 0;
  const without = "$" + Math.round(sv.afterRebate + sv.rebate).toLocaleString("en-AU");
  return `The Solar Victoria rebate${both ? " and interest-free loan are" : " is"} subject to eligibility and to Solar Victoria's approval. If you are not eligible, or are not approved, ${
    both ? "they do" : "it does"
  } not apply, and the price is ${without}${both ? " with nothing to pay back by the month" : ""}.`;
}

// ---------------------------------------------------------------------------
// The customer's electricity bill, and what the design does to it
// ---------------------------------------------------------------------------

/** How often the bill comes, as the days it covers. */
export const BILL_INTERVALS = { annual: 365, quarterly: 365 / 4, bimonthly: 365 / 6, monthly: 365 / 12 } as const;
export type BillInterval = keyof typeof BILL_INTERVALS;

/** The bill as it is typed, kept as typed so a half-entered figure isn't lost. */
export interface BillFields {
  interval: BillInterval;
  amount: string;
  supplyPerDay: string;
  rate: string;
  feedIn: string;
  /** The bill's usage in kWh, when it was typed that way: the amount is then worked out from it (`billWith`). */
  usage?: string;
}

export interface DesignFinance {
  /** What the home uses a day, worked back from the bill. */
  dailyKwh: number;
  /** A year's bill as it is now. */
  billNow: number;
  /** A year's bill with the system: may be a credit (below zero). */
  billAfter: number;
  saving: number;
  productionKwh: number;
  /** Of that, what the home uses itself, as it is made or from the battery. */
  usedKwh: number;
  exportedKwh: number;
  /** The share of what is made that the home uses itself, 0 to 1. */
  selfConsumption: number;
  /** The share of what the home uses that the system supplies, 0 to 1. */
  selfReliance: number;
  /** Of what is made in a year, what the home's existing panels make (they stay): only with an existing system. */
  existingKwh?: number;
}

/** The share of a day's use taken to fall after dark, and what a battery gives back of what is put in. */
export const DAY = { eveningShare: 0.6, batteryRoundTrip: 0.9 } as const;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/**
 * From a bill (how often it comes, what it comes to, the daily supply charge, the price a kWh and the feed-in
 * tariff) back to what the home uses a day; then the year a month at a time with what the design makes in that
 * month: solar used as it is made, a battery carrying some into the evening, the rest sold, and what is still
 * bought. Left out on purpose: the home's use is taken as the same every day, one price at all times of day, no
 * price rises, no shade. Always an estimate. Null when there isn't a bill to work from.
 */
export function designFinance(
  bill: { interval: BillInterval; amount: number; supplyPerDay: number; rate: number; feedIn: number },
  /** What the design makes in each month, kWh. */
  monthlyKwh: readonly number[],
  batteryKwh: number,
  selfUseShare: number,
  /**
   * The system the home already has, when it stays (`existingForFinance`): what its panels make in each month and what
   * its battery holds. The bill then shows only what was bought with it there, so the home's real use is worked back
   * from it, and the saving is what the design changes on top: less bought, and less (or more) sold.
   */
  existing?: { monthlyKwh: readonly number[]; batteryKwh: number } | null,
): DesignFinance | null {
  const days = BILL_INTERVALS[bill.interval];
  if (!(bill.amount > 0) || !(bill.rate > 0) || !(bill.supplyPerDay >= 0) || !(bill.feedIn >= 0) || monthlyKwh.length !== 12) return null;
  const boughtDaily = (bill.amount / days - bill.supplyPerDay) / bill.rate;
  if (!(boughtDaily > 0)) return null;
  const there = existing && existing.monthlyKwh.length === 12 ? existing : null;
  const thereKwh = (m: number) => (there ? Math.max(0, there.monthlyKwh[m]) : 0);
  /** A year at a daily use of `use`, with what is made each month and a battery. */
  const yearAt = (use: number, made: (m: number) => number, battery: number) => {
    let production = 0;
    let used = 0;
    let exported = 0;
    let bought = 0;
    MONTH_DAYS.forEach((n, m) => {
      const kwh = made(m);
      const day = kwh / n;
      const asMade = Math.min(day * selfUseShare, use * (1 - DAY.eveningShare), use);
      const shifted = battery > 0 ? Math.min(battery * DAY.batteryRoundTrip, day - asMade, use * DAY.eveningShare) : 0;
      const own = asMade + shifted;
      production += kwh;
      used += Math.min(own, day) * n;
      exported += Math.max(0, day - own) * n;
      bought += Math.max(0, use - own) * n;
    });
    return { production, used, exported, bought };
  };
  // The home's real use: what it bought, plus what the system already there gave it. Found by halving, since what is
  // bought only rises with use.
  let dailyKwh = boughtDaily;
  if (there) {
    let low = boughtDaily;
    let high = boughtDaily + Math.max(...MONTH_DAYS.map((n, m) => thereKwh(m) / n));
    for (let i = 0; i < 40; i++) {
      const mid = (low + high) / 2;
      if (yearAt(mid, thereKwh, there.batteryKwh).bought / 365 < boughtDaily) low = mid;
      else high = mid;
    }
    dailyKwh = (low + high) / 2;
  }
  const now = there ? yearAt(dailyKwh, thereKwh, there.batteryKwh) : null;
  const after = yearAt(dailyKwh, (m) => monthlyKwh[m] + thereKwh(m), batteryKwh + (there?.batteryKwh ?? 0));
  // The bill as typed is taken as what was bought, before any credit for what the existing panels sold: the design
  // changes what is bought and what is sold from there.
  const billNow = Math.round((boughtDaily * bill.rate + bill.supplyPerDay) * 365);
  const billAfter = Math.round(after.bought * bill.rate + bill.supplyPerDay * 365 - (after.exported - (now?.exported ?? 0)) * bill.feedIn);
  return {
    dailyKwh: Math.round(dailyKwh * 10) / 10,
    billNow,
    billAfter,
    saving: billNow - billAfter,
    productionKwh: Math.round(after.production),
    usedKwh: Math.round(after.used),
    exportedKwh: Math.round(after.exported),
    selfConsumption: after.production > 0 ? after.used / after.production : 0,
    selfReliance: Math.min(1, after.used / (dailyKwh * 365)),
    ...(now ? { existingKwh: Math.round(now.production) } : {}),
  };
}

// ---------------------------------------------------------------------------
// What is kept with a roof's designs besides the drawings
// ---------------------------------------------------------------------------

export interface DesignExtras {
  bill: BillFields;
  /** One for each of the roof's designs, in their order. */
  quotes: QuoteFields[];
}

/** The postcode in an address, wherever it sits: the last four-digit number that could be an Australian postcode. */
export function postcodeIn(...texts: (string | null | undefined)[]): string {
  for (const text of texts) {
    const found = [...(text ?? "").matchAll(/(?<![\d/-])(\d{4})(?![\d/-])/g)].map((m) => m[1]).filter((p) => Number(p) >= 200);
    if (found.length) return found[found.length - 1];
  }
  return "";
}

export function defaultBill(bill: { rate: number; feedIn: number; supplyPerDay: number }): BillFields {
  return {
    interval: "quarterly",
    amount: "",
    supplyPerDay: bill.supplyPerDay.toFixed(2),
    rate: bill.rate.toFixed(2),
    feedIn: bill.feedIn.toFixed(2),
  };
}

export function defaultQuote(postcode: string): QuoteFields {
  return { form: { phase: "single", roof: "tile", storeys: "single", postcode: /^\d{4}$/.test(postcode) ? postcode : "" }, edits: {} };
}

const figure = (v: unknown, fallback: string) => (typeof v === "string" && /^\d{0,7}(\.\d{0,4})?$/.test(v) ? v : fallback);
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback);

/** Extras from outside (this device's storage, or a server), checked and trimmed, with one quote for each design. */
export function cleanExtras(raw: unknown, designs: number, defaults: { bill: BillFields; postcode: string }): DesignExtras {
  const r = (raw && typeof raw === "object" ? raw : {}) as { bill?: Record<string, unknown>; quotes?: unknown };
  const b = r.bill && typeof r.bill === "object" ? r.bill : {};
  const bill: BillFields = {
    interval: oneOf(b.interval, Object.keys(BILL_INTERVALS) as BillInterval[], defaults.bill.interval),
    amount: figure(b.amount, defaults.bill.amount),
    supplyPerDay: figure(b.supplyPerDay, defaults.bill.supplyPerDay),
    rate: figure(b.rate, defaults.bill.rate),
    feedIn: figure(b.feedIn, defaults.bill.feedIn),
    ...(typeof b.usage === "string" && /^\d{1,6}(\.\d{0,2})?$/.test(b.usage) && Number(b.usage) > 0 ? { usage: b.usage } : {}),
  };
  const given = Array.isArray(r.quotes) ? r.quotes : [];
  const quotes: QuoteFields[] = [];
  for (let i = 0; i < Math.min(Math.max(1, designs), MAX_DESIGNS); i++) {
    const q = (given[i] && typeof given[i] === "object" ? given[i] : {}) as {
      form?: Record<string, unknown>;
      edits?: unknown;
      shade?: unknown;
      existingOut?: unknown;
    };
    const shade = cleanDesignShade(q.shade);
    const existing = cleanExisting((q.form as Record<string, unknown> | undefined)?.existing);
    const f = q.form && typeof q.form === "object" ? q.form : {};
    const start = defaultQuote(defaults.postcode);
    const edits: Record<string, LineEdit> = {};
    for (const [key, value] of Object.entries(q.edits && typeof q.edits === "object" ? q.edits : {}).slice(0, 60)) {
      if (key.length > 160 || !value || typeof value !== "object") continue;
      const v = value as {
        amount?: unknown;
        each?: unknown;
        qty?: unknown;
        removed?: unknown;
        on?: unknown;
        label?: unknown;
        group?: unknown;
        rate?: unknown;
        own?: unknown;
        whole?: unknown;
      };
      const money = (x: unknown) =>
        typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 1_000_000 ? Math.round(x * 100) / 100 : undefined;
      if (key === MARGIN_KEY) {
        const amount = money(v.amount);
        if (amount !== undefined) edits[key] = { amount };
        continue;
      }
      if (isAddedKey(key)) {
        if (!/^added\|[a-z0-9]{1,24}$/.test(key) || Object.keys(edits).filter(isAddedKey).length >= MAX_ADDED_LINES) continue;
        const label = typeof v.label === "string" ? v.label.replace(/\s+/g, " ").trim().slice(0, MAX_ADDED_LABEL) : "";
        if (!label) continue;
        const qty = typeof v.qty === "number" && Number.isInteger(v.qty) && v.qty >= 1 && v.qty <= MAX_LINE_QTY ? v.qty : 1;
        const group = (COST_GROUPS as readonly string[]).includes(v.group as string) ? (v.group as CostGroup) : "Installation";
        edits[key] = { label, group, qty, amount: money(v.amount) ?? 0 };
        continue;
      }
      if (v.removed === true) {
        edits[key] = { removed: true, ...(v.own === true ? { own: true } : {}) };
        continue;
      }
      const on = v.on === true;
      const amount =
        typeof v.amount === "number" && Number.isFinite(v.amount) && v.amount >= 0 && v.amount <= 1_000_000
          ? Math.round(v.amount * 100) / 100
          : undefined;
      const qty = typeof v.qty === "number" && Number.isInteger(v.qty) && v.qty >= 0 && v.qty <= MAX_LINE_QTY ? v.qty : undefined;
      const rate =
        typeof v.rate === "number" && Number.isFinite(v.rate) && v.rate >= 0 && v.rate <= MAX_RATE_PER_WATT
          ? Math.round(v.rate * 10_000) / 10_000
          : undefined;
      const each = money(v.each);
      if (amount !== undefined || each !== undefined || qty !== undefined || rate !== undefined || on)
        edits[key] = {
          ...(amount !== undefined ? { amount } : {}),
          ...(each !== undefined ? { each } : {}),
          ...(qty !== undefined ? { qty } : {}),
          ...(rate !== undefined ? { rate } : {}),
          ...(on ? { on: true } : {}),
          ...(on && v.own === true ? { own: true } : {}),
          ...(amount !== undefined && v.whole === true ? { whole: true } : {}),
        };
    }
    quotes.push({
      form: {
        phase: oneOf(f.phase, ["single", "three"] as const, start.form.phase),
        roof: oneOf(f.roof, ["tile", "tin", "flat"] as const, start.form.roof),
        storeys: oneOf(f.storeys, ["single", "double"] as const, start.form.storeys),
        // The postcode is the address's own whenever the address has one; only an address without one leaves what was typed.
        postcode: start.form.postcode || (typeof f.postcode === "string" && /^\d{0,4}$/.test(f.postcode) ? f.postcode : ""),
        // The loan goes with the rebate, never without it.
        ...(f.solarVicRebate === true ? { solarVicRebate: true, ...(f.solarVicLoan === true ? { solarVicLoan: true } : {}) } : {}),
        ...(typeof f.pitch === "number" && Number.isFinite(f.pitch) && f.pitch >= 0 && f.pitch <= 70 ? { pitch: Math.round(f.pitch) } : {}),
        ...(f.pitchSet === true ? { pitchSet: true } : {}),
        ...(Array.isArray(f.pitches) && f.pitches.length
          ? {
              pitches: f.pitches
                .filter((x): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 70)
                .slice(0, MAX_ROOFS - 1)
                .map((x) => Math.round(x)),
            }
          : {}),
        ...(existing ? { existing } : {}),
      },
      edits,
      ...(shade ? { shade } : {}),
      ...(existing && q.existingOut === true ? { existingOut: true } : {}),
    });
  }
  return { bill, quotes };
}
