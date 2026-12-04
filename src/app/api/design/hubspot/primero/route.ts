import { COPY_WORDS, primeroExport } from "@/lib/domain/design/primero-proposals";
import { answer, readBody, requireMember } from "@/lib/server/design-context";
import { copyCounts, copyNext, isPrimero, retryFailed } from "@/lib/server/primero-proposals";
import { allow } from "@/lib/server/rate-limit";

export const maxDuration = 120;

/**
 * Primero's proposals copied onto the deals brought in from HubSpot (domain/design/primero-proposals.ts), for a member
 * who may change settings in Primero's own business. GET → { on, primero, counts }. POST { do: "next" } asks Primero for
 * the next few deals and keeps each PDF in the deal's Attachments; { do: "retry" } lets the ones that failed be asked
 * again.
 */
export async function GET() {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    const primero = await isPrimero(who.member.businessId);
    return Response.json({
      ok: true,
      on: Boolean(primeroExport(process.env)),
      primero,
      counts: primero ? await copyCounts(who.member.businessId) : null,
    });
  });
}

export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    if (who.member.viewedBy)
      return Response.json({ ok: false, message: "You're viewing as someone else: nothing is changed." }, { status: 403 });
    if (!(await isPrimero(who.member.businessId))) return Response.json({ ok: false, message: COPY_WORDS.notPrimero }, { status: 403 });
    if (!primeroExport(process.env)) return Response.json({ ok: false, message: COPY_WORDS.off }, { status: 409 });
    if (!allow(request, "design-primero-copy", 2000))
      return Response.json({ ok: false, message: "Too many at once for now. Try again in an hour." }, { status: 429 });
    const read = await readBody(request, 1_000);
    if ("refuse" in read) return read.refuse;
    if (read.body.do === "retry") {
      await retryFailed(who.member.businessId);
      return Response.json({ ok: true, counts: await copyCounts(who.member.businessId) });
    }
    if (read.body.do !== "next") return Response.json({ ok: false, message: "Say what to do." }, { status: 400 });
    return Response.json({ ok: true, ...(await copyNext(who.member.businessId, who.member.email)) });
  });
}
