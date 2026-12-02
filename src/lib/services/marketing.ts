/** The staff marketing pages' calls to the server (contacts, lists, imports). */
import type { ColumnMap, ConsentKind, MarketingContact, MarketingList } from "@/lib/domain/marketing/contacts";
import type { EdmBrand, EdmContent, EdmSender } from "@/lib/domain/marketing/edm";
import type { CampaignState, SendCounts, SequenceDraft, StopReason } from "@/lib/domain/marketing/sequences";

export interface ContactCounts {
  total: number;
  emailable: number;
  unknown: number;
  unsubscribed: number;
  bounced: number;
}

export interface ContactsView {
  contacts: MarketingContact[];
  total: number;
  counts: ContactCounts;
  lists: MarketingList[];
  imports: ImportedFile[];
}

/** A sheet the business imported: its name (renamable), when, and how many of its contacts are still held. */
export interface ImportedFile {
  id: string;
  fileName: string;
  source: string;
  consent: ConsentKind;
  added: number;
  updated: number;
  skipped: number;
  by: string;
  at: string;
  contacts: number;
  withMobile: number;
}

export interface CheckedSheet {
  header: string[];
  map: ColumnMap;
  sample: string[][];
  rows: number;
  contacts: number;
  skipped: number;
}

type Result<T> = ({ ok: true } & T) | { ok: false; message: string };

async function send<T>(url: string, init: RequestInit): Promise<Result<T>> {
  try {
    const res = await fetch(url, init);
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) return { ok: false, message: body.message ?? "That didn't work. Please try again." };
    return body as { ok: true } & T;
  } catch {
    return { ok: false, message: "We couldn't reach the server. Check your connection and try again." };
  }
}

export function loadContacts(opts: {
  q: string;
  list: string | null;
  file?: string | null;
  offset: number;
}): Promise<Result<ContactsView>> {
  const p = new URLSearchParams({ q: opts.q, offset: String(opts.offset) });
  if (opts.list) p.set("list", opts.list);
  if (opts.file) p.set("import", opts.file);
  return send<ContactsView>(`/api/design/marketing/contacts?${p}`, { cache: "no-store" });
}

export function changeContacts(
  body: Record<string, unknown>,
): Promise<Result<{ changed?: number; id?: string; added?: number; already?: number; bad?: string[] }>> {
  return send(`/api/design/marketing/contacts`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function checkSheet(file: File): Promise<Result<CheckedSheet>> {
  const form = new FormData();
  form.set("file", file);
  form.set("step", "check");
  return send<CheckedSheet>(`/api/design/marketing/import`, { method: "POST", body: form });
}

export function importSheet(
  file: File,
  opts: { map: ColumnMap; source: string; consent: ConsentKind; consentNote: string; list: string },
): Promise<Result<{ added: number; updated: number; skipped: number }>> {
  const form = new FormData();
  form.set("file", file);
  form.set("step", "import");
  form.set("map", JSON.stringify(opts.map));
  form.set("source", opts.source);
  form.set("consent", opts.consent);
  form.set("consentNote", opts.consentNote);
  form.set("list", opts.list);
  return send(`/api/design/marketing/import`, { method: "POST", body: form });
}

// ---- Campaigns, sequences, settings, pictures ----

export interface CampaignLine {
  id: string;
  name: string;
  subject: string;
  status: CampaignState;
  listId: string | null;
  listName: string | null;
  sendAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  updatedAt: string;
  counts: SendCounts;
}

export interface Campaign extends CampaignLine {
  content: EdmContent;
  sentBy: string | null;
}

export interface Recipient {
  email: string;
  name: string;
  company: string | null;
  sentAt: string | null;
  openedAt: string | null;
  clickedAt: string | null;
  status: string;
}

export interface CampaignView {
  campaign: Campaign;
  reach: { members: number; emailable: number } | null;
  recipients: Recipient[];
}

export interface SequenceLine {
  id: string;
  name: string;
  status: "on" | "off";
  onAt: string | null;
  updatedAt: string;
  active: number;
  finished: number;
  stopped: number;
  counts: SendCounts;
}

export interface Sequence extends SequenceLine {
  draft: SequenceDraft;
  stops: Partial<Record<StopReason, number>>;
}

export interface MarketingSettingsView {
  settings: { brand: EdmBrand; dailyCap: number; paused: boolean };
  /** Who the emails are from: the business's brand kit. */
  sender: EdmSender;
  /** RENUABL's own business (its contacts signing up to RENUABL Business count as becoming customers). */
  renuabl: boolean;
  ready: { sender: boolean; email: boolean; siteUrl: boolean; cron: boolean; bounces: boolean };
}

export const NO_SENDER: EdmSender = { name: "", abn: null, email: null, phone: null, address: null };

export const loadCrmCount = () =>
  send<{ withEmail: number; unsubscribed: number }>(`/api/design/marketing/customers`, { cache: "no-store" });
export const importCrm = (body: { consent: ConsentKind; note: string; list: string }) =>
  send<{ added: number; updated: number }>(`/api/design/marketing/customers`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

export const loadCampaigns = () => send<{ campaigns: CampaignLine[] }>(`/api/design/marketing/campaigns`, { cache: "no-store" });
export const newCampaign = (name?: string) => send<{ id: string }>(`/api/design/marketing/campaigns`, json("POST", { name }));
export const loadCampaign = (id: string) => send<CampaignView>(`/api/design/marketing/campaigns/${id}`, { cache: "no-store" });
export const saveCampaignDraft = (id: string, body: { name: string; content: EdmContent; listId: string | null }) =>
  send(`/api/design/marketing/campaigns/${id}`, json("PUT", body));
export const campaignAction = (id: string, body: Record<string, unknown>) =>
  send<{ to?: string; at?: string; id?: string; state?: CampaignState }>(`/api/design/marketing/campaigns/${id}`, json("POST", body));
export const deleteCampaign = (id: string) => send(`/api/design/marketing/campaigns/${id}`, { method: "DELETE" });

export const loadSequences = () => send<{ sequences: SequenceLine[] }>(`/api/design/marketing/sequences`, { cache: "no-store" });
export const newSequence = (name?: string) => send<{ id: string }>(`/api/design/marketing/sequences`, json("POST", { name }));
export const loadSequence = (id: string) => send<{ sequence: Sequence }>(`/api/design/marketing/sequences/${id}`, { cache: "no-store" });
export const saveSequenceDraft = (id: string, draft: SequenceDraft) =>
  send(`/api/design/marketing/sequences/${id}`, json("PUT", { draft }));
export const switchSequence = (id: string, on: boolean) =>
  send(`/api/design/marketing/sequences/${id}`, json("POST", { do: on ? "on" : "off" }));
export const deleteSequence = (id: string) => send(`/api/design/marketing/sequences/${id}`, { method: "DELETE" });

export const loadMarketingSettings = () => send<MarketingSettingsView>(`/api/design/marketing/settings`, { cache: "no-store" });
/** Sets or clears the logo at the top of every email (anyone who builds emails). */
/** The kept logos: the one in use drawn larger or not, one forgotten, or RENUABL's own added (its own business only). */
export const changeMarketingLogos = (change: { logoLarge: boolean } | { forgetLogo: string } | { siteLogos: true }) =>
  send<{ settings: MarketingSettingsView["settings"] }>(`/api/design/marketing/settings`, json("PUT", change));
export const saveMarketingLogo = (logoId: string | null) =>
  send<{ settings: MarketingSettingsView["settings"] }>(`/api/design/marketing/settings`, json("PUT", { logoId }));

export const saveMarketingSettings = (s: MarketingSettingsView["settings"]) =>
  send<{ settings: MarketingSettingsView["settings"] }>(`/api/design/marketing/settings`, json("PUT", s));

/** RENUABL's own go-to-market drafts: whether they're offered and made, and adding them (drafts only). */
export const loadGtmDrafts = () => send<{ offer: boolean; made?: boolean }>(`/api/design/marketing/gtm`, { cache: "no-store" });
export const addGtmDrafts = () => send<{ campaign: string; sequence: string }>(`/api/design/marketing/gtm`, { method: "POST" });

/** RENUABL's weekly product updates email ("Launch Day"): what the week has, this week's draft if made, and making it. */
export const loadUpdatesEmail = () =>
  send<{ offer: boolean; count?: number; from?: string; to?: string; id?: string | null }>(`/api/design/marketing/updates`, {
    cache: "no-store",
  });
export const draftUpdatesEmail = () =>
  send<{ id: string; added: boolean; bySol: boolean }>(`/api/design/marketing/updates`, { method: "POST" });

/** Sol writes a marketing email's part, or all four from a brief; nothing is kept or sent. */
export const writeWithSol = (body: {
  part: "all" | "subject" | "preview" | "heading" | "text";
  brief: string;
  draft: { subject: string; preview: string; heading: string; text: string };
  goal?: string | null;
  /** A layout of 3, 4 or 5 sections: Sol answers with `sections` and `button` in place of heading and text. */
  sections?: number;
  /** What the member wants changed about the one part asked for. */
  note?: string;
  /** A choice of a one-line part: Sol answers with `options`. */
  options?: boolean;
  /** Options already passed over. */
  avoid?: string[];
}) =>
  send<{
    options?: string[];
    subject?: string;
    preview?: string;
    heading?: string;
    text?: string;
    sections?: { heading: string; text: string }[];
    button?: string;
  }>(`/api/design/marketing/write`, json("POST", body));

export function uploadMarketingImage(file: File, kind: "photo" | "logo" = "photo") {
  const form = new FormData();
  form.set("file", file);
  if (kind === "logo") form.set("kind", "logo");
  return send<{ id: string }>(`/api/design/marketing/images`, { method: "POST", body: form });
}

// ---- Reports ----

export function loadMarketingReport(
  days: number,
): Promise<Result<{ report: import("@/lib/domain/marketing/analytics").MarketingOverview }>> {
  return send(`/api/design/marketing/reports?days=${days}`, { cache: "no-store" });
}

export function loadCampaignReport(id: string): Promise<Result<{ report: import("@/lib/domain/marketing/analytics").CampaignAnalytics }>> {
  return send(`/api/design/marketing/campaigns/${id}/report`, { cache: "no-store" });
}

/** Where the campaign's recipients download as a spreadsheet. */
export const campaignCsvUrl = (id: string) => `/api/design/marketing/campaigns/${id}/report?csv=1`;
