import { refusalWords, siteCallMobile, SITE_CALL_WORDS } from "@/lib/domain/design/site-call";
import { allow } from "@/lib/server/rate-limit";
import { siteAgent, siteCallsOn, startSiteCall } from "@/lib/server/site-call";

/** GET: whether the business page offers the call, and the agent's name. */
export async function GET() {
  if (!siteCallsOn()) return Response.json({ on: false });
  const agent = await siteAgent().catch(() => null);
  return Response.json({ on: true, agent: agent?.name ?? "Charlie" });
}

/**
 * POST { mobile, agree: true }: RENUABL's voice agent rings that mobile once (domain/design/site-call.ts). Anyone may
 * ask, so it's guarded: the visitor's own tick, three asks an hour a visitor, and the server's own rules (Australian
 * mobiles only, Melbourne daytime, one call a number a day, a cap a day).
 */
export async function POST(request: Request) {
  if (!allow(request, "site-call", 3)) return Response.json({ ok: false, message: "Please try again later." }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (body.agree !== true) return Response.json({ ok: false, message: "Tick the box to say you'd like the call." }, { status: 422 });
  const mobile = siteCallMobile(body.mobile);
  if (!mobile) return Response.json({ ok: false, message: SITE_CALL_WORDS.badMobile }, { status: 422 });
  const r = await startSiteCall(mobile).catch(() => ({ ok: false as const, why: "failed" as const }));
  if (!r.ok) {
    const agent = await siteAgent().catch(() => ({ name: "Charlie" }));
    return Response.json({ ok: false, why: r.why, message: refusalWords(r.why, agent.name) }, { status: r.why === "failed" ? 502 : 409 });
  }
  return Response.json({ ok: true, message: SITE_CALL_WORDS.calling(r.agent) });
}
