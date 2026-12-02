/**
 * Proposals, as the screens ask for them: a business's branding and
 * pictures, working a job's proposal out and sending it, and what a customer
 * does from their private link. Everything is worked out and kept on the
 * server (`/api/design/brand`, `/api/design/jobs/<id>/proposal`,
 * `/api/proposal/<token>`); the screens only ever hold the customer's copy
 * of a proposal, never a cost. Each call answers with what was asked for, or
 * a plain message to show.
 */
import type { ProductSheetStanding } from "@/lib/domain/design/proposal-datasheets";
import type { AskDay } from "@/lib/domain/voice-agent";
import type { PublicPayments } from "@/lib/domain/design/proposal-payments";
import type { BrandImage, BrandKit, ImageKind } from "@/lib/domain/design/brand";
import type { Job } from "@/lib/domain/design/crm";
import type { PaidWay, PublicDeposit } from "@/lib/domain/design/deposit";
import type { ProposalChoice, ProposalState, ProposalStatus, ProposalView } from "@/lib/domain/design/proposal";
import type { ProposalInsights } from "@/lib/domain/design/proposal-insights";

export type Answer<T> = ({ ok: true } & T) | { ok: false; message: string; problems?: string[]; signedOut?: boolean };

const UNREACHABLE = "We couldn't reach the server just now. Try again in a moment.";

async function ask<T>(path: string, init?: { method: string; body?: unknown; form?: FormData }): Promise<Answer<T>> {
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      ...(init?.form ? { body: init.form } : {}),
      ...(init?.body !== undefined ? { headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) } : {}),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as
      (Record<string, unknown> & { ok?: boolean; message?: string; problems?: string[] }) | null;
    if (res.ok && json?.ok) return json as { ok: true } & T;
    // A reply that isn't the route's own (the server ran out of time, as Primero found publishing several options)
    // says so, rather than that the server couldn't be reached.
    const timedOut = !json && res.status >= 500 ? `That took too long (${res.status}). Try again in a moment.` : null;
    return {
      ok: false,
      message: json?.message ?? timedOut ?? UNREACHABLE,
      ...(json?.problems ? { problems: json.problems } : {}),
      ...(res.status === 401 ? { signedOut: true } : {}),
    };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

// ---------------------------------------------------------------------------
// Branding
// ---------------------------------------------------------------------------

/** `emailReady`: whether the server can email at all (it can't on a developer's own computer), for the page that lists who is told. */
export const loadBrand = () => ask<{ brand: BrandKit; images: BrandImage[]; emailReady?: boolean }>("/api/design/brand");
export const saveBrand = (patch: Partial<BrandKit>) => ask<{ brand: BrandKit }>("/api/design/brand", { method: "PUT", body: patch });

/** Sends a picture for the brand kit. The server checks it, makes it smaller and keeps only the picture itself. */
export function addBrandImage(kind: ImageKind, file: File) {
  const form = new FormData();
  form.set("kind", kind);
  form.set("file", file);
  return ask<{ image: BrandImage; images: BrandImage[] }>("/api/design/brand/files", { method: "POST", form });
}
export const removeBrandImage = (id: string) =>
  ask<{ images: BrandImage[] }>(`/api/design/brand/files/${encodeURIComponent(id)}`, { method: "DELETE" });

/** Where one of the business's own pictures is, for its own screens (the brand page, the preview). */
export const brandImageUrl = (id: string) => `/api/design/brand/files/${encodeURIComponent(id)}`;

/** Sends the business's own terms and conditions (a PDF). The server checks it is one, keeps it, and chooses it for its proposals. */
export function uploadTerms(file: File) {
  const form = new FormData();
  form.set("file", file);
  return ask<{ brand: BrandKit }>("/api/design/brand/terms", { method: "POST", form });
}
/** Takes the business's own terms out: its proposals go back to our standard terms if they were using them. */
export const removeTerms = () => ask<{ brand: BrandKit }>("/api/design/brand/terms", { method: "DELETE" });
/** Where the business's own terms are, for its own screens. */
export const BRAND_TERMS_URL = "/api/design/brand/terms";

// ---------------------------------------------------------------------------
// A job's proposal
// ---------------------------------------------------------------------------

const jobProposal = (jobId: string) => `/api/design/jobs/${encodeURIComponent(jobId)}/proposal`;

/** Every version sent for a job, newest first. Empty when none has been. */
export const loadProposal = (jobId: string) => ask<{ versions: ProposalStatus[] }>(jobProposal(jobId));

/**
 * The proposal as it would go out now. `view` is null when something stops
 * it being sent, and `problems` says what. `projectVersion` goes back with
 * `publishProposal`, so exactly what was previewed is what is published.
 */
export const previewProposal = (jobId: string, choice: Partial<ProposalChoice>) =>
  ask<{
    view: ProposalView | null;
    problems: string[];
    choice: ProposalChoice | null;
    projectVersion: number | null;
    assistant?: boolean;
    customAllowed?: boolean;
    /** For a member who sees costs: the margin as a share of the price ex GST, and the business's margin floor. */
    pricing?: { marginShare: number; floor: number } | null;
    /** What the configurator couldn't offer the customer, and why. */
    configuratorSkipped?: string[];
    /** Each quoted product and whether its datasheet goes with the proposal. */
    datasheets?: ProductSheetStanding[];
  }>(`${jobProposal(jobId)}/preview`, { method: "POST", body: choice });

export const publishProposal = (jobId: string, choice: Partial<ProposalChoice> & { projectVersion: number }) =>
  ask<{ proposal: ProposalStatus; versions: ProposalStatus[]; job: Job }>(jobProposal(jobId), { method: "POST", body: choice });

export const withdrawProposal = (jobId: string) => ask<{ versions: ProposalStatus[] }>(jobProposal(jobId), { method: "DELETE" });

/** Marks a job's deposit received, or not received (which makes it due again). The business's own record: no payment is taken here. */
export const markDeposit = (jobId: string, received: boolean) =>
  ask<{ versions: ProposalStatus[] }>(`/api/design/jobs/${encodeURIComponent(jobId)}/deposit`, { method: "PUT", body: { received } });

/** Where the business previews and sends a job's proposal. */
export const proposalScreen = (jobId: string) => `/design/deals/${encodeURIComponent(jobId)}/proposal`;

/** A private link in full, for copying: the site's own address in front of the path. */
export const fullLink = (path: string) => (typeof window === "undefined" ? path : `${window.location.origin}${path}`);

/**
 * "Publish design" in the design tool, once the design has saved: works the
 * job's proposal out again from the saved design and publishes it with the
 * business's usual template and validity, so the proposal always matches
 * the design last published. Nothing is sent to anyone: the customer sees it
 * only when the business gives them the link. Null when done; otherwise
 * what to tell the person (the design itself is already saved either way).
 *
 * A proposal the customer has accepted is left as it is: changing what
 * someone agreed to is done on purpose, from the deal's proposal screen.
 */
export async function publishFromDesigner(jobId: string): Promise<string | null> {
  const sent = await loadProposal(jobId);
  if (!sent.ok) return `The design is saved. The proposal wasn't updated: ${sent.message}`;
  if (sent.versions[0]?.state === "accepted")
    return "The design is saved. The customer has already accepted the proposal, so it was left as they accepted it. To send a changed one, open View proposal.";
  const preview = await previewProposal(jobId, {});
  if (!preview.ok) return `The design is saved. The proposal wasn't updated: ${preview.message}`;
  if (!preview.view || preview.projectVersion === null)
    return `The design is saved. The proposal can't be published yet: ${preview.problems[0] ?? "something is missing."}`;
  const published = await publishProposal(jobId, { projectVersion: preview.projectVersion });
  return published.ok ? null : `The design is saved. The proposal wasn't updated: ${published.message}`;
}

/** What Publish says for a roof opened without a deal: a proposal is for a customer, and this roof has none yet. */
export const NO_DEAL =
  "The design is saved. A proposal is for a customer: open this roof from a deal (Sales, then the deal) to publish one.";
/** What Publish says when nobody is signed in. */
export const NEEDS_ACCOUNT = "The design is saved on this device. Sign in to your business to send proposals.";

// ---------------------------------------------------------------------------
// The customer's side
// ---------------------------------------------------------------------------

/** What a private link opens: where the proposal stands, the customer's copy (null once withdrawn), and who to contact. */
export type { PublicPayments };

export interface OpenedProposal {
  state: ProposalState;
  view: ProposalView | null;
  business: Pick<ProposalView["business"], "name" | "phone" | "email" | "website">;
  accepted: { name: string; at: string } | null;
  /** The deposit, once the proposal is accepted and asks for one. */
  deposit: PublicDeposit | null;
  /** What is due and paid once accepted, and whether it can be paid by card here. */
  payments: PublicPayments | null;
}

const link = (token: string) => `/api/proposal/${encodeURIComponent(token)}`;

/** The proposal as its customer sees it at their link: its state, and once ordered, the deposit and what is due. */
export const openProposal = (token: string) => ask<OpenedProposal>(link(token));

/** Says the customer has opened their proposal. Never shown, never waited for. */
export const tellOpened = (token: string) => void ask<object>(link(token), { method: "POST", body: { action: "opened" } });
/** Going ahead, on the system chosen when the proposal offers a choice (the recommended one otherwise). */
export const acceptProposal = (token: string, name: string, agree: boolean, option: string | null = null) =>
  ask<OpenedProposal>(link(token), { method: "POST", body: { action: "accept", name, agree, option } });

/** The order from the configurator: the mix and week chosen (and on a final proposal, the name and tick of going ahead). */
export const orderFromConfigurator = (token: string, o: { option: string; week: string; name?: string; agree?: boolean }) =>
  ask<{ kind: "ordered" | "requested"; week: { monday: string; label: string } | null }>(`${link(token)}/configure`, {
    method: "POST",
    body: { action: "order", ...o },
  });

/** The customer saying they have paid the deposit, and how. Kept as what they said: it is not a payment. */
/** "Call me": the business's assistant rings the number on the customer's record. `when` is "now", "today at 1pm", … */
export const askForCall = (token: string, at?: string) =>
  ask<{ when: string; already?: boolean }>(`${link(token)}/call`, { method: "POST", body: at ? { at } : {} });
/** Whether a call they asked for is still waiting, and when it comes (null with none). */
export const askedCall = (token: string) => ask<{ when: string | null; times: AskDay[]; nowOpen: boolean }>(`${link(token)}/call`);
/** Cancel the call they asked for, or have it ring now. */
export const cancelCall = (token: string) => ask<object>(`${link(token)}/call`, { method: "DELETE" });
export const callMeNow = (token: string) => ask<object>(`${link(token)}/call`, { method: "PUT" });

export const sayPaid = (token: string, way: PaidWay) => ask<OpenedProposal>(link(token), { method: "POST", body: { action: "paid", way } });

/** Likes or unlikes one of the systems offered (26 Nov 2026); answers the options liked now. */
export const likeOption = (token: string, option: string, liked: boolean) =>
  ask<{ likes: string[] }>(link(token), { method: "POST", body: { action: "like", option, liked } });

/** Where a proposal's pictures, its roof from above, its PDF and the business's own terms are, by its private link. */
export const proposalUrls = (token: string) => ({
  image: (id: string) => `${link(token)}/file/${encodeURIComponent(id)}`,
  roof: `${link(token)}/roof`,
  pdf: `${link(token)}/pdf`,
  terms: `${link(token)}/terms`,
  datasheet: (id: string) => `${link(token)}/datasheet/${encodeURIComponent(id)}`,
});

/** What the customer did on this deal's proposal, configurator and order page (30 Nov 2026), read by rule. */
export const loadProposalInsights = (jobId: string) =>
  ask<{ insights: ProposalInsights }>(`/api/design/jobs/${encodeURIComponent(jobId)}/insights`);
