import { cleanBatch } from "@/lib/domain/site-analytics";
import { dbConfigured } from "@/lib/server/db";
import { allow } from "@/lib/server/rate-limit";
import { keepEvents } from "@/lib/server/site-analytics-repo";

/** Our own hosts: a click to them is a path, a referrer from them is not a source. */
const OWN = ["renuabl.com.au", "localhost"];

/**
 * POST a batch of events from a public page (RENUABL's own website analytics, domain/site-analytics.ts). Answers 204
 * whatever happens, so a visitor never sees an error; nothing is kept for robots, private pages or a malformed batch.
 */
export async function POST(request: Request) {
  const none = new Response(null, { status: 204 });
  if (!dbConfigured() || !allow(request, "site-events", 600)) return none;
  let body: unknown;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return none;
  }
  const host = (process.env.SITE_URL ?? "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  const batch = cleanBatch(body, request.headers.get("user-agent") ?? "", host ? [...OWN, host] : OWN);
  if (!batch) return none;
  const country = request.headers.get("x-vercel-ip-country");
  const region = request.headers.get("x-vercel-ip-country-region");
  try {
    await keepEvents(batch, {
      country: country && /^[A-Z]{2}$/.test(country) ? country : null,
      region: region && /^[A-Z0-9]{1,3}$/.test(region) ? region : null,
    });
  } catch (e) {
    console.error("site events not kept", e instanceof Error ? e.message : e);
  }
  return none;
}
