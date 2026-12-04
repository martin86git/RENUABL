import { placeUnplacedDeals } from "@/lib/server/design-auto-place";
import { after } from "next/server";
import {
  HUBSPOT_BATCH,
  HUBSPOT_CHECK_BATCH,
  HUBSPOT_WORDS,
  cleanHubSpotId,
  cleanHubSpotKey,
  cleanHubSpotMap,
  cleanOldMonths,
  fieldTargets,
} from "@/lib/domain/design/hubspot-import";
import { answer, readBody, requireMember } from "@/lib/server/design-context";
import { loadPrefs } from "@/lib/server/design-after-sale-repo";
import { listOwnStages } from "@/lib/server/design-crm-repo";
import {
  HubSpotProblem,
  bringInHubSpotDeals,
  checkHubSpotDeals,
  lookAtHubSpot,
  loseOldHubSpotDeals,
  oldOpenHubSpotDeals,
} from "@/lib/server/hubspot-import";
import { allow } from "@/lib/server/rate-limit";

export const maxDuration = 120;

/**
 * Bringing deals across from HubSpot (Settings → CRM → Bring in from HubSpot), for a member who may change settings.
 * POST { do: "look", key }: the token checked; the pipelines, deal properties, our fields, our guesses and every deal listed.
 * POST { do: "bring", key, ids, map }: up to a few deals brought in by the business's match of stages and fields.
 * POST { do: "check", key, ids, map }: what bringing those deals in would do (join a deal here, a second deal, a new
 * customer), with nothing written.
 * POST { do: "old", months }: how many open deals already brought in are older than that with nothing on them since
 * (the oldest few listed); { do: "old-lost", months } moves them to Lost. Neither needs the token.
 * The token comes with each call and is never kept.
 */
export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    if (!allow(request, "design-hubspot", 900))
      return Response.json({ ok: false, message: "Too many calls for now. Try again in an hour." }, { status: 429 });
    const read = await readBody(request, 200_000);
    if ("refuse" in read) return read.refuse;
    if (read.body.do === "old" || read.body.do === "old-lost") {
      const months = cleanOldMonths(read.body.months);
      if (!months) return Response.json({ ok: false, message: "Choose how old." }, { status: 400 });
      if (read.body.do === "old") return Response.json({ ok: true, months, ...(await oldOpenHubSpotDeals(who.member.businessId, months)) });
      if (who.member.viewedBy)
        return Response.json({ ok: false, message: "You're viewing as someone else: nothing is changed." }, { status: 403 });
      const moved = await loseOldHubSpotDeals(who.member.businessId, months, who.member.email);
      return Response.json({ ok: true, months, moved });
    }
    const key = cleanHubSpotKey(read.body.key);
    if (!key) return Response.json({ ok: false, message: HUBSPOT_WORDS.badKey }, { status: 400 });
    const { businessId, email } = who.member;
    try {
      if (read.body.do === "look") return Response.json({ ok: true, ...(await lookAtHubSpot(businessId, key)) });
      if (read.body.do === "check") {
        const ids = (Array.isArray(read.body.ids) ? read.body.ids : [])
          .map(cleanHubSpotId)
          .filter((id): id is string => Boolean(id))
          .slice(0, HUBSPOT_CHECK_BATCH);
        if (!ids.length) return Response.json({ ok: false, message: "Nothing to check." }, { status: 400 });
        const map = cleanHubSpotMap(read.body.map, fieldTargets((await loadPrefs(businessId)).dealFields), await listOwnStages(businessId));
        return Response.json({ ok: true, checks: await checkHubSpotDeals(businessId, key, ids, map) });
      }
      if (read.body.do === "bring") {
        const ids = (Array.isArray(read.body.ids) ? read.body.ids : [])
          .map(cleanHubSpotId)
          .filter((id): id is string => Boolean(id))
          .slice(0, HUBSPOT_BATCH);
        if (!ids.length) return Response.json({ ok: false, message: "Nothing to bring in." }, { status: 400 });
        const map = cleanHubSpotMap(read.body.map, fieldTargets((await loadPrefs(businessId)).dealFields), await listOwnStages(businessId));
        const done = await bringInHubSpotDeals(businessId, key, ids, map, email);
        // HubSpot gives an address, not a place: the new deals are found on the map after the answer, so their roofs show.
        after(() => placeUnplacedDeals(businessId, { max: 40 }));
        return Response.json({ ok: true, ...done });
      }
      return Response.json({ ok: false, message: "Say what to do." }, { status: 400 });
    } catch (e) {
      if (e instanceof HubSpotProblem) return Response.json({ ok: false, message: e.message }, { status: 502 });
      throw e;
    }
  });
}
