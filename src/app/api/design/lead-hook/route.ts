import { TEST_LEAD, cleanLeadHookInput, hookUrl } from "@/lib/domain/design/lead-hook";
import { answer, readBody, requireMember } from "@/lib/server/design-context";
import { leadInboxPeople } from "@/lib/server/design-lead-inbox";
import { leadHookOf, recentHookPosts, renewLeadHook, saveLeadHook, takeHookPost } from "@/lib/server/design-lead-hook";
import { allow } from "@/lib/server/rate-limit";

/**
 * The lead webhook (Settings → CRM → Zapier, domain/design/lead-hook.ts), for a member who may change settings.
 * GET: { settings, url (the address to give Zapier, made on first read), lastAt, recent, people }.
 * POST { do: "save", on, source, giveTo }; { do: "renew" } (a new address, the old one stops); { do: "test" } (a test
 * lead through the address, as Zapier would send it). Never from a demo (demo.ts) or while viewing as someone.
 */
export async function GET(request: Request) {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    const { businessId, email } = who.member;
    const [state, recent, people] = await Promise.all([
      leadHookOf(businessId, email),
      recentHookPosts(businessId),
      leadInboxPeople(businessId),
    ]);
    return Response.json({
      ok: true,
      settings: state.settings,
      url: hookUrl(siteOf(request), state.token),
      lastAt: state.lastAt,
      recent,
      people,
    });
  });
}

export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    const { businessId, email } = who.member;
    if (who.member.viewedBy)
      return Response.json({ ok: false, message: "You're viewing as someone else: nothing is changed." }, { status: 403 });
    if (!allow(request, "design-lead-hook", 120))
      return Response.json({ ok: false, message: "Try again in a little while." }, { status: 429 });
    const read = await readBody(request, 4_000);
    if ("refuse" in read) return read.refuse;
    if (read.body.do === "save") {
      const saved = await saveLeadHook(businessId, cleanLeadHookInput(read.body), email);
      if (!saved.ok) return Response.json(saved, { status: 422 });
    } else if (read.body.do === "renew") {
      await renewLeadHook(businessId, email);
    } else if (read.body.do === "test") {
      const state = await leadHookOf(businessId, email);
      if (!state.settings.on) return Response.json({ ok: false, message: "Switch the webhook on first." }, { status: 409 });
      const sent = await takeHookPost(state.token, { ...TEST_LEAD, source: "Test" });
      if (!sent.body.ok) return Response.json({ ok: false, message: sent.body.message }, { status: sent.status });
    } else return Response.json({ ok: false, message: "Say what to do." }, { status: 400 });
    const state = await leadHookOf(businessId, email);
    return Response.json({
      ok: true,
      settings: state.settings,
      url: hookUrl(siteOf(request), state.token),
      lastAt: state.lastAt,
      recent: await recentHookPosts(businessId),
    });
  });
}

/** The site's address: SITE_URL as set, else the one this request came to (a developer's own computer). */
function siteOf(request: Request): string {
  const set = process.env.SITE_URL?.trim();
  return set || new URL(request.url).origin;
}
