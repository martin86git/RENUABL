/**
 * What a business has told the designer about its own costs: the supplier
 * price lists it has uploaded, the parts every job needs (rails, roof kits,
 * meter, isolator), its installation rates, and its margin and commission.
 * Together these are a `Workspace`: one business's settings. Nothing here
 * belongs to RENUABL or to any one supplier; the starting figures are only
 * somewhere to begin and every one can be changed. Pure, tested.
 *
 * A price list is rows of cell text (code | description | price), as a
 * wholesaler's spreadsheet has them. Every priced row is kept by its code, so
 * any part can be looked up, and the panels, inverters and batteries on it are
 * read out for the designer's lists.
 */
import { INVERTER_ELECTRICAL, PANEL_ELECTRICAL } from "./electrical";
import type { CatalogueBattery, CatalogueCharger, CatalogueInverter, CataloguePanel } from "./catalogue";
import { PANEL } from "./roof-design";

export const GST = 0.1;

// ---------------------------------------------------------------------------
// Supplier price lists
// ---------------------------------------------------------------------------

export interface ListItem {
  sku: string;
  name: string;
  /** Ex GST. */
  cost: number;
}
export interface PanelProduct extends ListItem {
  watts: number;
}
export interface InverterProduct extends ListItem {
  kw: number;
}
export interface BatteryProduct extends ListItem {
  kwh: number;
}
/** An EV charger on a list, with its rating in kilowatts. */
export interface ChargerProduct extends ListItem {
  kw: number;
}

/** One supplier price list as it was read. Uploading a file of the same name again replaces it. */
export interface SupplierList {
  name: string;
  uploadedAt: string;
  /** Every priced row, by its code. */
  items: ListItem[];
  panels: PanelProduct[];
  inverters: InverterProduct[];
  batteries: BatteryProduct[];
  /** Its EV chargers (5 Nov 2026). A list kept before then reads them from its rows (`parseItemChargers`). */
  chargers?: ChargerProduct[];
}

export const MAX_SUPPLIER_LISTS = 6;
const MAX_ITEMS = 4000;
const MAX_PANELS = 80;

/**
 * A supplier price cell: "870", "1755.55", "24.0c/w ($114.00)",
 * "Under 1 Pallet - 39.0c/w ($171.60)". The dollar figure in brackets wins.
 */
export function parsePriceCell(cell: string | undefined): number | null {
  if (!cell) return null;
  const bracket = cell.match(/\(\$\s*([\d,]+(?:\.\d+)?)\)/);
  const plain = cell.trim().match(/^\$?\s*([\d,]+(?:\.\d+)?)$/);
  const raw = bracket?.[1] ?? plain?.[1];
  if (!raw) return null;
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 && n < 100_000 ? Math.round(n * 100) / 100 : null;
}

const described = (r: string[]) => r[1]?.replace(/\s+/g, " ").trim() ?? "";

/** Every row with a code, a description and a price. Where a row has two prices, the first is taken. */
export function parseListItems(rows: string[][]): ListItem[] {
  const items: ListItem[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    const sku = r[0]?.trim();
    const name = described(r);
    const cost = parsePriceCell(r[2]) ?? parsePriceCell(r[3]);
    if (!sku || sku.length > 60 || !name || cost === null || seen.has(sku)) continue;
    seen.add(sku);
    items.push({ sku, name: name.slice(0, 100), cost });
    if (items.length >= MAX_ITEMS) break;
  }
  return items;
}

/**
 * The panels on a list: the rows priced per watt ("24.0c/w ($114.00)") whose description gives an output
 * ("Jinko 475W ..."). Where a row has a price for part pallets and one for full pallets, the first (the dearer) is taken.
 */
export function parseSupplierPanels(rows: string[][]): PanelProduct[] {
  const panels: PanelProduct[] = [];
  for (const r of rows) {
    const sku = r[0]?.trim();
    const name = described(r);
    const priced = [r[2], r[3]].find((cell) => cell && /c\/w/i.test(cell));
    const watts = name.match(/\b(\d{3})\s?w\b/i);
    const cost = parsePriceCell(priced?.match(/\(\$\s*[\d,]+(?:\.\d+)?\)/)?.[0]);
    if (!sku || !name || !watts || cost === null || panels.some((p) => p.sku === sku)) continue;
    panels.push({ sku, name: name.slice(0, 100), watts: Number(watts[1]), cost });
    if (panels.length >= MAX_PANELS) break;
  }
  return panels;
}

/**
 * The panels among a list's priced rows (22 Nov 2026, Martin: a list priced per panel, not per watt, showed none, so
 * the designer offered only RENUABL's one panel): a row whose description reads as a solar panel and gives an output
 * of 250 to 800 W ("Trina Vertex S+ 440W N-Type Dual Glass"), priced as one panel would be. Racking, inverters,
 * batteries, optimisers, cables and the like are left out.
 */
export function parseItemPanels(items: readonly ListItem[]): PanelProduct[] {
  const out: PanelProduct[] = [];
  for (const item of items) {
    const watts = Number(item.name.match(/\b(\d{3})\s?wp?\b/i)?.[1]);
    if (!(watts >= 250 && watts <= 800)) continue;
    if (!/panel|module|mono|n-?type|p-?type|bifacial|glass|half[ -]?cut|topcon|perc|hjt|black|solar/i.test(item.name)) continue;
    if (
      /inverter|micro|optimi[sz]er|batter|charger|rail|clamp|kit|bracket|cable|isolator|mount|tilt|label|connector|mc4|hook|splice|feet|foot|tray|cover|monitor|meter|switch/i.test(
        item.name,
      )
    )
      continue;
    if (item.cost < 40 || item.cost > 1500 || out.some((p) => p.sku === item.sku)) continue;
    out.push({ sku: item.sku, name: item.name, watts, cost: item.cost });
    if (out.length >= MAX_PANELS) break;
  }
  return out;
}

/** A list's panels: those priced per watt first, then those priced per panel, each once. */
export function panelsOfList(rows: string[][] | null, items: readonly ListItem[], kept: readonly PanelProduct[] = []): PanelProduct[] {
  const out = [...(rows ? parseSupplierPanels(rows) : kept)];
  for (const p of parseItemPanels(items)) {
    if (out.length >= MAX_PANELS) break;
    if (!out.some((q) => q.sku === p.sku)) out.push(p);
  }
  return out;
}

/** The inverters on a list: rows described as an inverter with a rating in kilowatts and a price. Microinverters are left out. */
export function parseSupplierInverters(rows: string[][]): InverterProduct[] {
  const inverters: InverterProduct[] = [];
  for (const r of rows) {
    const sku = r[0]?.trim();
    const name = described(r);
    const kw = name.match(/([\d.]+)\s?kw\b/i);
    const cost = parsePriceCell(r[2]) ?? parsePriceCell(r[3]);
    if (!sku || !name || !kw || cost === null || !/inverter|controller/i.test(name) || /micro/i.test(name)) continue;
    if (inverters.some((p) => p.sku === sku)) continue;
    inverters.push({ sku, name: name.slice(0, 100), kw: Number(kw[1]), cost });
    if (inverters.length >= 150) break;
  }
  return inverters;
}

/**
 * The batteries on a list: priced rows under a heading with "battery" in it (lists are set out in sections, each
 * under a heading row, with makers' names as headings of their own beneath), whose description says battery and
 * gives a size. Some lists write a battery's size as "kW": for a battery that figure is its kWh. Cables, stands,
 * covers, controllers and the like are left out. VERIFY sizes read this way against the datasheets.
 */
export function parseSupplierBatteries(rows: string[][]): BatteryProduct[] {
  const batteries: BatteryProduct[] = [];
  let underBatteries = false;
  for (const r of rows) {
    const sku = r[0]?.trim();
    const name = described(r);
    const cost = parsePriceCell(r[2]) ?? parsePriceCell(r[3]);
    if (sku && !name && cost === null) {
      if (/batter/i.test(sku)) underBatteries = true;
      else if (/panel|inverter|rack|mount|cable|optimi[sz]er|charger|meter/i.test(sku)) underBatteries = false;
      continue;
    }
    const size = name.match(/([\d.]+)\s?kwh?\b/i);
    if (!sku || cost === null || !size || !underBatteries || !/batter/i.test(name)) continue;
    if (/cable|handle|cover|stand|control|combiner|gateway|interface|accessor|inverter/i.test(name)) continue;
    if (batteries.some((b) => b.sku === sku)) continue;
    batteries.push({ sku, name: name.slice(0, 100), kwh: Number(size[1]), cost });
    if (batteries.length >= 60) break;
  }
  return batteries;
}

/**
 * Whether a row's description is an EV charger itself (5 Nov 2026, as Primero's): it names an EV or electric vehicle
 * charger, AC or DC ("Goodwe 7kW Single Phase AC EV Charger", "SolarEdge One Electric Vehicle Charger 22kW"). An inverter
 * that is only "EV charger ready", cables, RFID cards and the like are not.
 */
export function isEvCharger(name: string): boolean {
  return (
    /\b(ev|electric vehicle)\b.*\bcharg(er|ing)\b/i.test(name) &&
    !/\binverter\b|\bready\b|\brfid\b|\bcards?\b|\bcable\b|\bcover\b|\bbracket\b|\bpedestal\b|\bstand\b/i.test(name)
  );
}

/** The EV chargers among a list's priced rows: each an EV charger (`isEvCharger`) with its kW in its description. */
export function parseItemChargers(items: readonly ListItem[]): ChargerProduct[] {
  const out: ChargerProduct[] = [];
  for (const item of items) {
    if (!isEvCharger(item.name) || out.some((c) => c.sku === item.sku)) continue;
    const kw = Number(item.name.match(/([\d.]+)\s?kw\b/i)?.[1]);
    if (!(kw > 0 && kw <= 400)) continue;
    out.push({ ...item, kw });
    if (out.length >= 40) break;
  }
  return out;
}

export function readSupplierList(name: string, rows: string[][], uploadedAt: string): SupplierList {
  const items = parseListItems(rows);
  return {
    name: name.slice(0, 120),
    uploadedAt,
    items,
    panels: panelsOfList(rows, items),
    inverters: parseSupplierInverters(rows),
    batteries: parseSupplierBatteries(rows),
    chargers: parseItemChargers(items),
  };
}

/** The lists with one added: newest first, a list of the same name replaced, the oldest dropped past the limit. */
export function withSupplierList(lists: readonly SupplierList[], added: SupplierList): SupplierList[] {
  return [added, ...lists.filter((l) => l.name !== added.name)].slice(0, MAX_SUPPLIER_LISTS);
}

// ---------------------------------------------------------------------------
// The parts every job needs, and what installing costs
// ---------------------------------------------------------------------------

/**
 * Parts the quote adds by rule. Each has a product code to look up on the uploaded lists, and may have a cost
 * typed in instead (which wins). A business starts with no codes (22 Nov 2026, Martin: "a new user may not use Antai
 * … we should not assume it before any pricing or products are uploaded"); `example` is a common wholesaler code,
 * offered to use only once it is found on the business's own lists.
 */
export const COMPONENTS = [
  { key: "rail", label: "Rail, 4.8 m length", example: "ANTRAIL4800/B" },
  { key: "splice", label: "Rail splice", example: "ANTSPLICE" },
  { key: "tileKit", label: "Tile roof kit (per 2 kW)", example: "ANTTILE20" },
  { key: "tinKit", label: "Tin roof kit (per 2 kW)", example: "ANTTIN20" },
  { key: "kliplok", label: "Kliplok interface (flat roofs)", example: "CLNER-I-34" },
  { key: "tiltLow", label: "Tilt kit, 10 to 15 degrees (per 2 kW)", example: "ANTTILT10/15" },
  { key: "tiltHigh", label: "Tilt kit, 15 to 30 degrees (per 2 kW)", example: "ANTTILT15/30" },
  { key: "meter1ph", label: "Smart meter, single phase", example: "SGWS100" },
  { key: "meter3ph", label: "Smart meter, three phase", example: "SGWDTSU666-20" },
  { key: "mc4", label: "MC4 connectors (pack)", example: "MC4GENPR20" },
  { key: "isolator1ph", label: "AC isolator, single phase", example: "NHPNL140L" },
  { key: "isolator3ph", label: "AC isolator, three phase", example: "NHPNL340L" },
] as const;
export type ComponentKey = (typeof COMPONENTS)[number]["key"];

export interface ComponentChoice {
  sku: string;
  /** A cost typed in, ex GST: used in place of the price list's. */
  cost: number | null;
}

/** Installation, all ex GST. */
export const INSTALL_RATES = [
  { key: "pvPerWatt", label: "Solar installation", unit: "$ per watt", step: 0.01, max: 2 },
  { key: "doubleStorey", label: "Double storey", unit: "$", step: 10, max: 5000 },
  { key: "extraArray", label: "Each array beyond two", unit: "$", step: 10, max: 5000 },
  { key: "tiltPerPanel", label: "Tilt frames", unit: "$ per panel", step: 1, max: 500 },
  { key: "threePhase", label: "Three-phase installation", unit: "$", step: 10, max: 5000 },
  { key: "extraInverter", label: "Each additional inverter", unit: "$", step: 10, max: 10000 },
  { key: "battery", label: "Battery installation", unit: "$", step: 10, max: 20000 },
  { key: "backup", label: "Backup circuits for blackouts", unit: "$", step: 10, max: 10000 },
  { key: "evCharger", label: "EV charger installation", unit: "$", step: 10, max: 10000 },
  { key: "inspection", label: "Electrical inspection", unit: "$", step: 10, max: 5000 },
  { key: "smartMeter", label: "Smart meter installation", unit: "$", step: 10, max: 5000 },
  { key: "fallProtection", label: "Fall protection", unit: "$", step: 10, max: 5000 },
  // Costs that sometimes apply (as Primero's): each is decided on each job in the quote, outside the price until included.
  { key: "switchboardUpgrade", label: "Switchboard upgrade (decided on each job)", unit: "$", step: 10, max: 10000 },
  { key: "rcbo", label: "RCBO (decided on each job)", unit: "$", step: 5, max: 2000 },
  { key: "bollard", label: "Protective bollard for a battery (decided on each job)", unit: "$", step: 5, max: 2000 },
  { key: "fireSheeting", label: "Fire sheeting for a battery (decided on each job)", unit: "$", step: 5, max: 2000 },
  { key: "sunshade", label: "Shade awning for a battery (decided on each job)", unit: "$", step: 5, max: 2000 },
] as const;
export type InstallKey = (typeof INSTALL_RATES)[number]["key"];
export type InstallRates = Record<InstallKey, number>;

export interface QuoteSettings {
  margin: {
    /** Base margin for systems with a battery, $ ex GST. */
    base: number;
    /** Base margin for solar-only systems. */
    solarOnlyBase: number;
    /** Solar beyond this size adds `perKwAbove` a kW. */
    baseKw: number;
    perKwAbove: number;
    perBatteryKwh: number;
    /** The least margin, as a share of the price ex GST, before Sol warns on a quote (0 to 1; 0 is none set). Never enforced. */
    floor: number;
  };
  /** Sales commission (`commissionOf`): how it is worked out, with an optional hurdle and cap. */
  commission: CommissionRule;
  /** $ per STC credited to customers (a market price; the clearing house caps it at $40). */
  stcPrice: number;
  /**
   * The first install day new quotes are priced for (domain/design/stc-change.ts): STCs go by the day a system is
   * installed and step down over time. Null, or a day that has passed, is the day the quote is made, as it always was.
   */
  stcFrom: string | null;
  /** Cable, conduit, labels and sundries not itemised, $ per job. */
  sundries: number;
  /**
   * The share of each card payment's fee recovered through the system price (24 Nov 2026, Martin, as Pylon's "fee
   * absorption"): 0 absorbs it all, `PLATFORM_FEE` (0.025) passes it all on. The quote adds it as a line of its own.
   */
  cardRecover: number;
  bill: {
    /** Share of solar a home uses as it's made, without a battery (0 to 1). */
    selfUseShare: number;
    /** What a new job's bill starts with, until the customer's own figures are typed in. */
    rate: number;
    feedIn: number;
    supplyPerDay: number;
  };
}

/**
 * How a sale's commission is worked out (5 Dec 2026, Martin: per kW and kWh as before, a set amount a sale, or a share
 * of the margin, each with a hurdle and a cap if wanted).
 * - `size`: dollars a kW of solar and a kWh of battery, a cost counted before margin (added to the price).
 * - `fixed`: one set amount a sale, a cost counted before margin (added to the price).
 * - `margin`: a share of the margin left after hardware and installation, paid out of it (the price doesn't move: the
 *   margin is split between the salesperson and the business).
 * `hurdle` and `cap` (0 for none) are read by `hurdleBy` and `capBy` (5 Dec 2026, Martin: a hurdle "can be a $ figure…
 * or it might be a count of the deals/sales - within a certain time period. caps the same at the higher end"):
 * - hurdle by `deal`: dollars of margin on the deal. For `margin`, the share is of the margin above it; for the others,
 *   nothing is paid on a deal whose margin is under it. Worked out in the quote.
 * - hurdle by `sales`: dollars of sales (deal values) a salesperson makes in the `period` before any commission is paid;
 *   by `count`: so many sales in the period. Once reached, every sale in that period pays.
 * - cap by `deal`: the most one sale pays (in the quote); by `commission`: the most a salesperson is paid in the period;
 *   by `count`: commission on the first so many sales in the period, none after.
 * The period ones are a salesperson's sales together, so they are worked out across them (commission-statement.ts),
 * never in one deal's quote: the quote carries the deal's commission as if earned.
 */
export const COMMISSION_MODES = ["size", "fixed", "margin"] as const;
export type CommissionMode = (typeof COMMISSION_MODES)[number];
export const HURDLE_KINDS = ["deal", "sales", "count"] as const;
export type HurdleKind = (typeof HURDLE_KINDS)[number];
export const CAP_KINDS = ["deal", "commission", "count"] as const;
export type CapKind = (typeof CAP_KINDS)[number];
export const COMMISSION_PERIODS = ["week", "month", "quarter", "year"] as const;
export type CommissionPeriod = (typeof COMMISSION_PERIODS)[number];
export const UNLOCK_PAYS = ["all", "after"] as const;
export type UnlockPays = (typeof UNLOCK_PAYS)[number];
export interface CommissionRule {
  mode: CommissionMode;
  perPvKw: number;
  perBatteryKwh: number;
  /** A set amount a sale (`fixed`). */
  fixed: number;
  /** The salesperson's share of the margin (`margin`), 0 to 0.95. */
  share: number;
  hurdle: number;
  hurdleBy: HurdleKind;
  cap: number;
  capBy: CapKind;
  /** What the hurdle and cap by sales, count or commission are counted over: a week, month, quarter or financial year. */
  period: CommissionPeriod;
  /**
   * Once a period hurdle is reached (5 Dec 2026, Martin: "Pay on earlier sales - make it an option"): `all`, every sale
   * in the period pays, those before it too; `after`, only the sale that reaches it and those after.
   */
  unlockPays: UnlockPays;
}

/** The rule as one deal's quote applies it: only the hurdle and cap that go by the deal itself. */
export function perDealRule(c: CommissionRule): CommissionRule {
  return { ...c, hurdle: c.hurdleBy === "deal" ? c.hurdle : 0, cap: c.capBy === "deal" ? c.cap : 0 };
}

export interface SettingField {
  path: string;
  label: string;
  help?: string;
  unit: "$" | "kW" | "%" | "$/kWh" | "$/day";
  min: number;
  max: number;
  step: number;
}

/** The settings form, and the bounds every saved value is held to. Shares (0 to 1) are edited as percentages. */
export const SETTING_GROUPS: { title: string; intro: string; fields: SettingField[] }[] = [
  {
    title: "Margin",
    intro: "Your margin on each job, after hardware, installation and commission. It grows with system size, not with supplier prices.",
    fields: [
      { path: "margin.base", label: "Base margin, with a battery", unit: "$", min: 0, max: 50000, step: 50 },
      { path: "margin.solarOnlyBase", label: "Base margin, solar only", unit: "$", min: 0, max: 50000, step: 50 },
      { path: "margin.baseKw", label: "Solar size the base covers", unit: "kW", min: 0, max: 100, step: 0.1 },
      { path: "margin.perKwAbove", label: "Added per kW above that", unit: "$", min: 0, max: 5000, step: 10 },
      { path: "margin.perBatteryKwh", label: "Added per kWh of battery", unit: "$", min: 0, max: 2000, step: 5 },
      {
        path: "margin.floor",
        label: "Margin floor",
        unit: "%",
        min: 0,
        max: 0.6,
        step: 0.01,
        help: "Sol warns on a quote below it, before it is published. 0 for none.",
      },
    ],
  },
  {
    title: "Fixed costs",
    intro: "Costs counted on every job before margin.",
    fields: [
      { path: "sundries", label: "Sundries allowance per job", unit: "$", min: 0, max: 5000, step: 10, help: "Cable, conduit, labels." },
      { path: "commission.perPvKw", label: "Sales commission per kW of solar", unit: "$", min: 0, max: 2000, step: 5 },
      { path: "commission.perBatteryKwh", label: "Sales commission per kWh of battery", unit: "$", min: 0, max: 2000, step: 5 },
      { path: "commission.fixed", label: "Sales commission a sale", unit: "$", min: 0, max: 50000, step: 10 },
      { path: "commission.share", label: "Salesperson's share of the margin", unit: "%", min: 0, max: 0.95, step: 0.01 },
      { path: "commission.hurdle", label: "Hurdle", unit: "$", min: 0, max: 10_000_000, step: 50 },
      { path: "commission.cap", label: "Cap", unit: "$", min: 0, max: 10_000_000, step: 50 },
      {
        path: "stcPrice",
        label: "STC price credited to customers",
        unit: "$",
        min: 1,
        max: 40,
        step: 0.5,
        help: "The clearing house caps this at $40.",
      },
    ],
  },
  {
    title: "Card payment fees",
    intro: "How much of each card payment's fee is recovered through the system price. Set on the Payment gateway page.",
    fields: [{ path: "cardRecover", label: "Recovered through the price", unit: "%", min: 0, max: 0.025, step: 0.0025 }],
  },
  {
    title: "Electricity bill",
    intro: "What a new job's bill starts with, until you type in the customer's own figures, and how a home is taken to use its solar.",
    fields: [
      { path: "bill.rate", label: "Price per kWh", unit: "$/kWh", min: 0.05, max: 1.5, step: 0.01 },
      { path: "bill.feedIn", label: "Feed-in tariff", unit: "$/kWh", min: 0, max: 0.5, step: 0.005 },
      { path: "bill.supplyPerDay", label: "Daily supply charge", unit: "$/day", min: 0, max: 5, step: 0.01 },
      { path: "bill.selfUseShare", label: "Solar used as it's made (no battery)", unit: "%", min: 0.1, max: 0.8, step: 0.01 },
    ],
  },
];

/** One business's settings. */
export interface Workspace {
  /** Newest first. */
  lists: SupplierList[];
  components: Record<ComponentKey, ComponentChoice>;
  install: InstallRates;
  settings: QuoteSettings;
}

/** Somewhere to begin. The installation figures are placeholders: a business replaces them with its own. */
export const DEFAULT_WORKSPACE: Workspace = {
  lists: [],
  components: Object.fromEntries(COMPONENTS.map((c) => [c.key, { sku: "", cost: null }])) as Record<ComponentKey, ComponentChoice>,
  install: {
    pvPerWatt: 0.3,
    doubleStorey: 400,
    extraArray: 150,
    tiltPerPanel: 15,
    threePhase: 150,
    extraInverter: 0,
    battery: 1800,
    backup: 1000,
    // A placeholder (5 Nov 2026, as Primero's: $1,000 ex GST); the business sets its own in its installation rates.
    evCharger: 1000,
    inspection: 0,
    smartMeter: 0,
    fallProtection: 0,
    switchboardUpgrade: 1000,
    rcbo: 100,
    bollard: 220,
    fireSheeting: 200,
    sunshade: 220,
  },
  settings: {
    margin: { base: 2000, solarOnlyBase: 1000, baseKw: 6.6, perKwAbove: 100, perBatteryKwh: 60, floor: 0 },
    commission: {
      mode: "size",
      perPvKw: 0,
      perBatteryKwh: 0,
      fixed: 0,
      share: 0,
      hurdle: 0,
      hurdleBy: "deal",
      cap: 0,
      capBy: "deal",
      period: "month",
      unlockPays: "all",
    },
    stcPrice: 38,
    stcFrom: null,
    sundries: 120,
    cardRecover: 0,
    bill: { selfUseShare: 0.35, rate: 0.3, feedIn: 0.04, supplyPerDay: 1 },
  },
};

type Bag = Record<string, unknown>;
const bag = (v: unknown): Bag => (v && typeof v === "object" ? (v as Bag) : {});
const read = (obj: unknown, path: string) => path.split(".").reduce<unknown>((o, k) => bag(o)[k], obj);
function write(obj: Bag, path: string, value: number) {
  const keys = path.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) o = (o[k] ??= {}) as Bag;
  o[keys[keys.length - 1]] = value;
}
const numberIn = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function getSetting(settings: QuoteSettings, path: string): number {
  return read(settings, path) as number;
}

export function withSetting(settings: QuoteSettings, path: string, value: number): QuoteSettings {
  const next = structuredClone(settings) as unknown as Bag;
  write(next, path, value);
  return cleanSettings(next);
}

/** The installation period setting as kept: a real day, or null for "the day the quote is made". */
export function cleanStcFrom(v: unknown): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < "2020-01-01" || v > "2040-12-31") return null;
  const ms = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === v ? v : null;
}

/** Saved settings read back: every field a number within its bounds, anything missing or wrong replaced by the starting figure. */
export function cleanSettings(raw: unknown): QuoteSettings {
  const out = structuredClone(DEFAULT_WORKSPACE.settings) as unknown as Bag;
  for (const f of SETTING_GROUPS.flatMap((g) => g.fields)) {
    const n = numberIn(read(raw, f.path), f.min, f.max);
    if (n !== null) write(out, f.path, n);
  }
  out.stcFrom = cleanStcFrom(bag(raw).stcFrom);
  const pick = (key: string, from: readonly string[]) => {
    const v = read(raw, `commission.${key}`);
    bag(out.commission)[key] = from.includes(v as string) ? v : from[0];
  };
  pick("mode", COMMISSION_MODES);
  pick("hurdleBy", HURDLE_KINDS);
  pick("capBy", CAP_KINDS);
  pick("period", ["month", "week", "quarter", "year"]);
  pick("unlockPays", UNLOCK_PAYS);
  // A count is whole sales.
  const c = out.commission as unknown as CommissionRule;
  if (c.hurdleBy === "count") c.hurdle = Math.min(1000, Math.round(c.hurdle));
  if (c.capBy === "count") c.cap = Math.min(1000, Math.round(c.cap));
  return out as unknown as QuoteSettings;
}

/** The settings with one of commission's choices changed; its figures are kept, so going back finds them as they were. */
export function withCommissionChoice(
  settings: QuoteSettings,
  choice: Partial<Pick<CommissionRule, "mode" | "hurdleBy" | "capBy" | "period" | "unlockPays">>,
): QuoteSettings {
  return cleanSettings({ ...settings, commission: { ...settings.commission, ...choice } });
}

/** The settings with commission worked out another way. */
export function withCommissionMode(settings: QuoteSettings, mode: CommissionMode): QuoteSettings {
  return withCommissionChoice(settings, { mode });
}

function cleanItems<T extends ListItem>(raw: unknown, max: number, extra: (r: Bag) => Partial<T> | null): T[] {
  const out: T[] = [];
  for (const entry of Array.isArray(raw) ? raw.slice(0, max) : []) {
    const r = bag(entry);
    const sku = text(r.sku, 60);
    const cost = numberIn(r.cost, 0, 100_000);
    const more = extra(r);
    if (!sku || cost === null || cost <= 0 || !more) continue;
    out.push({ sku, name: text(r.name, 100) || sku, cost, ...more } as T);
  }
  return out;
}

const sized = (key: string, max: number) => (r: Bag) => {
  const n = numberIn(r[key], 0, max);
  return n !== null && n > 0 ? { [key]: n } : null;
};

/** A workspace from outside (this device's storage, or a server): checked and trimmed, never trusted as it arrived. */
export function cleanWorkspace(raw: unknown): Workspace {
  const r = bag(raw);
  const lists: SupplierList[] = [];
  for (const entry of Array.isArray(r.lists) ? r.lists.slice(0, MAX_SUPPLIER_LISTS) : []) {
    const l = bag(entry);
    const name = text(l.name, 120);
    if (!name) continue;
    const items = cleanItems<ListItem>(l.items, MAX_ITEMS, () => ({}));
    lists.push({
      name,
      uploadedAt: text(l.uploadedAt, 30),
      items,
      // A list kept before panels priced per panel were read has them only in its rows (22 Nov 2026).
      panels: panelsOfList(null, items, cleanItems<PanelProduct>(l.panels, MAX_PANELS, sized("watts", 1000))),
      inverters: cleanItems<InverterProduct>(l.inverters, 150, sized("kw", 500)),
      batteries: cleanItems<BatteryProduct>(l.batteries, 60, sized("kwh", 500)),
      // A list kept before chargers were read has them only in its rows.
      chargers: Array.isArray(l.chargers) ? cleanItems<ChargerProduct>(l.chargers, 40, sized("kw", 400)) : parseItemChargers(items),
    });
  }
  const components = structuredClone(DEFAULT_WORKSPACE.components);
  for (const c of COMPONENTS) {
    const given = bag(bag(r.components)[c.key]);
    const cost = numberIn(given.cost, 0, 100_000);
    components[c.key] = { sku: typeof given.sku === "string" ? text(given.sku, 60) : "", cost: given.cost === null ? null : cost };
  }
  const install = { ...DEFAULT_WORKSPACE.install };
  for (const rate of INSTALL_RATES) {
    const n = numberIn(bag(r.install)[rate.key], 0, rate.max);
    if (n !== null) install[rate.key] = n;
  }
  return { lists, components, install, settings: cleanSettings(r.settings) };
}

// ---------------------------------------------------------------------------
// Looking things up
// ---------------------------------------------------------------------------

/** A product code as compared loosely: letters and digits only, any case ("ANTTILE2.0" and "ANTTILE20" alike). */
export const looseCode = (sku: string) => sku.toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * A product's row on the uploaded lists, the newest list that has it. The code exactly, else the same code written
 * differently (8 Nov 2026, Martin: the roof kits weren't found; AWM's newer list writes "ANTTILE2.0" where ours said
 * "ANTTILE20"), but only when one product on the lists matches it that way, so two products are never mixed up.
 */
export function listed(workspace: Pick<Workspace, "lists">, sku: string): ListItem | null {
  if (!sku) return null;
  for (const list of workspace.lists) {
    const hit = list.items.find((i) => i.sku === sku);
    if (hit) return hit;
  }
  const key = looseCode(sku);
  if (!key) return null;
  const loose = workspace.lists.flatMap((l) => l.items.filter((i) => looseCode(i.sku) === key));
  return new Set(loose.map((i) => i.sku)).size === 1 ? loose[0] : null;
}

/** What a part costs: the figure typed in, else the price list's. Null when neither is there. */
export function componentCost(workspace: Workspace, key: ComponentKey): number | null {
  const choice = workspace.components[key];
  return choice.cost ?? listed(workspace, choice.sku)?.cost ?? null;
}

const once = <T extends { sku: string }>(all: T[]) => all.filter((p, i) => all.findIndex((x) => x.sku === p.sku) === i);

/**
 * Panel sizes in metres, long side then short, by product code. A price list doesn't give a panel's size, so
 * these are from the makers' datasheets: VERIFY each. A panel that isn't here is drawn at the usual size and
 * the designer says so.
 */
const PANEL_SIZES: Record<string, [number, number]> = {
  "JKM475N-48QL6-DV": [PANEL.long, PANEL.short],
  "JKM475N-48QL6-DB": [PANEL.long, PANEL.short],
  "JKM595N-72HL4-BDV": [2.278, 1.134],
};

/** The designer's lists, from the uploaded price lists: null for a kind the lists don't carry. Never a cost. */
export function workspaceCatalogue(workspace: Pick<Workspace, "lists">): {
  panels: CataloguePanel[] | null;
  inverters: CatalogueInverter[] | null;
  batteries: CatalogueBattery[] | null;
} {
  const panels = once(workspace.lists.flatMap((l) => l.panels));
  const inverters = once(workspace.lists.flatMap((l) => l.inverters));
  const batteries = once(workspace.lists.flatMap((l) => l.batteries));
  return {
    panels: panels.length
      ? panels.map((p) => {
          const size = PANEL_SIZES[p.sku];
          return {
            sku: p.sku,
            name: p.name,
            watts: p.watts,
            long: size?.[0] ?? PANEL.long,
            short: size?.[1] ?? PANEL.short,
            sizeKnown: Boolean(size),
            ...(PANEL_ELECTRICAL[p.sku] ? { electrical: PANEL_ELECTRICAL[p.sku] } : {}),
          };
        })
      : null,
    inverters: inverters.length
      ? inverters.map((i) => ({
          sku: i.sku,
          name: i.name,
          kw: i.kw,
          ...(INVERTER_ELECTRICAL[i.sku] ? { electrical: INVERTER_ELECTRICAL[i.sku] } : {}),
        }))
      : null,
    batteries: batteries.length ? batteries.map((b) => ({ sku: b.sku, name: b.name, kwh: b.kwh })) : null,
  };
}

/** The EV chargers on the business's price lists, newest list first, each once (5 Nov 2026). None without a list. */
export function chargersOf(workspace: Pick<Workspace, "lists">): ChargerProduct[] {
  return once(workspace.lists.flatMap((l) => l.chargers ?? []));
}

/** The EV chargers the designer offers: only those on the business's own lists. Never a cost. */
export function chargerCatalogue(workspace: Pick<Workspace, "lists">): CatalogueCharger[] {
  return chargersOf(workspace).map((c) => ({ sku: c.sku, name: c.name, kw: c.kw }));
}

/** What one EV charger costs, ex GST, from the lists: as a charger, else any priced row with its code. Null when neither. */
export function chargerCost(workspace: Pick<Workspace, "lists">, sku: string): number | null {
  return chargersOf(workspace).find((c) => c.sku === sku)?.cost ?? listed(workspace, sku)?.cost ?? null;
}

/** Margin: a base (lower for solar only) that grows with system size, never with supplier prices. */
export function marginFor(pvKw: number, batteryKwh: number, m: QuoteSettings["margin"]): number {
  const base = batteryKwh > 0 ? m.base : m.solarOnlyBase;
  return Math.round(base + Math.max(0, pvKw - m.baseKw) * m.perKwAbove + batteryKwh * m.perBatteryKwh);
}

/** Commission by size alone, before any hurdle or cap. */
export function commissionFor(pvKw: number, batteryKwh: number, c: Pick<CommissionRule, "perPvKw" | "perBatteryKwh">): number {
  return Math.round(pvKw * c.perPvKw + batteryKwh * c.perBatteryKwh);
}

/** Whether the rule pays anything at all: a rate, an amount or a share set. */
export function commissionSet(c: CommissionRule): boolean {
  if (c.mode === "fixed") return c.fixed > 0;
  if (c.mode === "margin") return c.share > 0;
  return c.perPvKw > 0 || c.perBatteryKwh > 0;
}

/**
 * What one sale pays, dollars ex GST, for a system of this size whose margin is `margin` (for `margin`, the margin
 * left after hardware and installation, before the split; for the others, the business's margin).
 */
export function commissionOf(rule: CommissionRule, pvKw: number, batteryKwh: number, margin: number): number {
  const c = perDealRule(rule);
  let pay: number;
  if (c.mode === "margin") pay = Math.max(0, margin - c.hurdle) * Math.min(0.95, Math.max(0, c.share));
  else {
    if (c.hurdle > 0 && margin < c.hurdle) return 0;
    pay = c.mode === "fixed" ? c.fixed : pvKw * c.perPvKw + batteryKwh * c.perBatteryKwh;
  }
  if (c.cap > 0) pay = Math.min(pay, c.cap);
  return Math.round(Math.max(0, pay));
}

/**
 * For a `margin` rule, the margin before the split that leaves the business `net` (a margin typed over in a quote is
 * the business's own): the inverse of margin − `commissionOf`. For the other rules nothing is split, so `net`.
 */
export function marginBeforeSplit(rule: CommissionRule, net: number): number {
  const c = perDealRule(rule);
  if (c.mode !== "margin" || !(c.share > 0) || net <= c.hurdle) return net;
  const s = Math.min(0.95, c.share);
  const gross = (net - s * c.hurdle) / (1 - s);
  if (c.cap > 0 && s * (gross - c.hurdle) > c.cap) return net + c.cap;
  return Math.round(gross);
}

/** The commission line's name in a quote. The same whatever the margin, so a change typed over the line stays with it. */
export function commissionLabel(rule: CommissionRule): string {
  const c = perDealRule(rule);
  const dollars = (n: number) => `$${n.toLocaleString("en-AU")}`;
  const how =
    c.mode === "fixed"
      ? `${dollars(c.fixed)} a sale`
      : c.mode === "margin"
        ? `${Math.round(c.share * 100)}% of the margin${c.hurdle > 0 ? ` above ${dollars(c.hurdle)}` : ""}`
        : `${dollars(c.perPvKw)}/kW + ${dollars(c.perBatteryKwh)}/kWh`;
  const hurdle = c.mode !== "margin" && c.hurdle > 0 ? `, on a margin of ${dollars(c.hurdle)} or more` : "";
  const cap = c.cap > 0 ? `, capped at ${dollars(c.cap)}` : "";
  return `Commission (${how}${hurdle}${cap})`;
}
