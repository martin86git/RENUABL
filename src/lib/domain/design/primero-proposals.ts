/**
 * Copying Primero's proposals into the deals brought in from HubSpot (4 Dec 2026, Martin: "copy over the proposals into
 * the attachments from the primero-solar that align with the contacts we moved over from hubspot"; every deal with a
 * proposal). The Primero app keeps each proposal against its HubSpot deal id, which is the id each deal brought in from
 * HubSpot is noted by here (`design_imports`, source `hubspot`), so the match is exact. Primero makes the PDF (the copy
 * signed where they signed, else the one out) at a private address of its own, opened by a secret both apps hold. Pure,
 * tested.
 */

/** What became of one deal. "failed" is tried again only when asked. */
export type CopyOutcome = "kept" | "none" | "mismatch" | "failed" | "full";

/** How many deals a request asks Primero for at once (each PDF takes a few seconds to make). */
export const PRIMERO_BATCH = 4;
export const PRIMERO_SECRET_MIN = 32;

/** Primero's address and the shared secret, or null while either isn't set (the card says so). */
export function primeroExport(env: Record<string, string | undefined>): { url: string; secret: string } | null {
  const site = env.PRIMERO_SITE_URL?.trim().replace(/\/+$/, "") ?? "";
  const secret = env.RENUABL_EXPORT_SECRET?.trim() ?? "";
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(site) && !/^http:\/\/localhost(:\d+)?$/i.test(site)) return null;
  if (secret.length < PRIMERO_SECRET_MIN) return null;
  return { url: `${site}/api/export/proposal`, secret };
}

/** What Primero's answer means for the deal. */
export function outcomeOf(status: number, isPdf: boolean): CopyOutcome {
  if (status === 200) return isPdf ? "kept" : "failed";
  if (status === 404) return "none";
  if (status === 409) return "mismatch";
  return "failed";
}

/** A PDF by its own bytes. */
export const looksLikePdf = (bytes: Uint8Array) =>
  bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;

/** The file's name as kept on the deal, from Primero's own (Primero-proposal-<street>[-signed].pdf). */
export function keptName(disposition: string | null, dealRef: string): string {
  const m = /filename="?([^";]+)"?/i.exec(disposition ?? "");
  const name = (m?.[1] ?? "").replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 120);
  return name.toLowerCase().endsWith(".pdf") ? name : `Primero-proposal-${dealRef}.pdf`;
}

export interface CopyCounts {
  /** Deals brought in from HubSpot. */
  total: number;
  kept: number;
  none: number;
  mismatch: number;
  failed: number;
  full: number;
  /** Not yet asked. */
  left: number;
}

export const COPY_WORDS = {
  off: "Copying from Primero isn't switched on yet: PRIMERO_SITE_URL and RENUABL_EXPORT_SECRET need setting on the site.",
  notPrimero: "This only works for Primero's own business on RENUABL.",
};

/** The count in words for the card. */
export function countsWords(c: CopyCounts): string {
  const n = (x: number) => x.toLocaleString("en-AU");
  const bits = [
    `${n(c.kept)} proposal${c.kept === 1 ? "" : "s"} copied`,
    c.none ? `${n(c.none)} with no proposal in Primero` : "",
    c.mismatch ? `${n(c.mismatch)} passed over (the email in Primero is another customer's)` : "",
    c.full ? `${n(c.full)} passed over (the deal already has 100 files)` : "",
    c.failed ? `${n(c.failed)} couldn't be made` : "",
  ].filter(Boolean);
  return `${bits.join(", ")}. ${n(c.left)} of ${n(c.total)} deals still to look at.`;
}
